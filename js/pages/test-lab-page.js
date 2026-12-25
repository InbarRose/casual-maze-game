/**
 * Diagnostics Lab, Replay Theater & In-Browser Test Runner Controller
 * Extracted from test.html (BL-192, ADR-0007).
 */

import { ALL_LEVELS } from '../levels/default-levels.js';
import { solveLevel, generateWalkthroughReplay } from '../engine/solver.js';
import { ReplayPlayer, REPLAY_STATES } from '../engine/replay-player.js';
import { assetLoader } from '../core/asset-loader.js';
import { audioFX } from '../ui/audio-fx.js';
import { StorageManager } from '../core/storage.js';
import { ENGINE_VERSION } from '../core/version.js';
import { initAppHeader } from '../ui/app-header.js';
import { globalEvents } from '../core/events.js';
import { getKeyColorblindShape } from '../core/constants.js';

// Mount Universal App Header & Footer
initAppHeader({ activeTab: 'test' });

// Preload Vector Asset Manifest for full in-game graphics (BL-96)
if (typeof fetch === 'function' && typeof window !== 'undefined') {
  assetLoader.loadManifest('assets/manifest.json').catch(() => {});
}


// Set badge version
const badgeVersion = document.getElementById('badge-version');
if (badgeVersion) badgeVersion.textContent = `v${ENGINE_VERSION}`;

// Toast helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Tab navigation
const labTabs = document.querySelectorAll('.lab-tab');
const tabPanels = document.querySelectorAll('.tab-content-panel');

labTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    audioFX.playClick();
    labTabs.forEach(t => t.classList.remove('active'));
    tabPanels.forEach(p => p.classList.remove('active'));

    tab.classList.add('active');
    const panelId = `panel-${tab.dataset.tab}`;
    const panel = document.getElementById(panelId);
    if (panel) panel.classList.add('active');
  });
});

// -------------------------------------------------------------
// 1. REPLAY THEATER CONTROLLER (BL-112, ADR-0021)
// -------------------------------------------------------------
const replayViewport = document.getElementById('replay-viewport');
const replayCanvas = document.getElementById('replay-canvas');
const replayMinimapCanvas = document.getElementById('replay-minimap-canvas');
const replayMinimapContainer = document.getElementById('replay-minimap-container');
const btnMinimapMin = document.getElementById('btn-replay-minimap-min');
const btnMinimapToggle = document.getElementById('btn-replay-minimap-toggle');
const btnMinimap = document.getElementById('btn-replay-minimap') || btnMinimapToggle;
const btnFullscreen = document.getElementById('btn-replay-fullscreen');

const replayHudTitle = document.getElementById('replay-hud-title');
const replayHudChapter = document.getElementById('replay-hud-chapter');
const replayHudElevation = document.getElementById('replay-hud-elevation');
const replayInventoryCard = document.getElementById('replay-inventory-card');
const replayInventoryCount = document.getElementById('replay-inventory-count');
const replayKeysList = document.getElementById('replay-keys-list');
const replayHudTimer = document.getElementById('replay-hud-timer');
const replayHudSteps = document.getElementById('replay-hud-steps');
const replayBadgeState = document.getElementById('replay-badge-state');
const btnPerspective = document.getElementById('btn-replay-perspective');
const btnRotateLeft = document.getElementById('btn-replay-rotate-left');
const compassBadge = document.getElementById('replay-compass-badge');
const btnReplayZoomIn = document.getElementById('btn-replay-zoom-in');
const btnReplayZoomOut = document.getElementById('btn-replay-zoom-out');
const replayZoomBadge = document.getElementById('replay-zoom-badge');

const replayActivityFeed = document.getElementById('replay-activity-feed');
const replayActivityFeedItems = document.getElementById('replay-activity-feed-items');
const btnFeedToggle = document.getElementById('btn-replay-feed-toggle');
const feedPills = document.querySelectorAll('#replay-activity-feed .feed-pill');

const scrubber = document.getElementById('replay-scrubber');
const mediaTimeCurrent = document.getElementById('media-time-current');
const mediaTimeTotal = document.getElementById('media-time-total');
const mediaStepPill = document.getElementById('media-step-pill');
const mediaActionPill = document.getElementById('media-action-pill');

const selectLevel = document.getElementById('select-replay-level');
const btnPlay = document.getElementById('btn-replay-play');
const btnReset = document.getElementById('btn-replay-reset');
const btnPrev = document.getElementById('btn-replay-prev');
const btnNext = document.getElementById('btn-replay-next');
const btnEnd = document.getElementById('btn-replay-end');
const btnSound = document.getElementById('btn-replay-sound');
const btnLoop = document.getElementById('btn-replay-loop');
const speedPills = document.querySelectorAll('.speed-pill');

// Backward-compatibility aliases for automated test suites
const badgeState = replayBadgeState;
const badgeStep = document.getElementById('replay-badge-step');
const actionDetail = document.getElementById('replay-action-detail');

let replayPlayer = null;
let currentReplayData = null;
let replaySoundEnabled = true;
let currentFeedCategory = 'all';
let lastRenderedKeyIds = '';
let totalEstimatedMs = 0;

// Helper: Format milliseconds into MM:SS.s
function formatReplayTime(ms) {
  const validMs = Math.max(0, Number(ms) || 0);
  const totalSec = validMs / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((validMs % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

// Dynamic Viewport Canvas Resizing
function resizeReplayCanvas() {
  if (!replayViewport || !replayCanvas) return;
  const rect = replayViewport.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(240, Math.floor(rect.height));
  if (replayPlayer) {
    replayPlayer.resize(width, height);
  } else {
    replayCanvas.width = width;
    replayCanvas.height = height;
  }
}

if (typeof ResizeObserver !== 'undefined' && replayViewport) {
  const resizeObserver = new ResizeObserver(() => {
    resizeReplayCanvas();
  });
  resizeObserver.observe(replayViewport);
}
window.addEventListener('resize', resizeReplayCanvas);

// Populate Level Selector
if (selectLevel && ALL_LEVELS) {
  ALL_LEVELS.forEach(lvl => {
    const opt = document.createElement('option');
    opt.value = String(lvl.id);
    const prefix = String(lvl.id).startsWith('tutorial') ? '📖 Tutorial' : (String(lvl.id).startsWith('story') ? '📜 Story' : `🏰 Level ${lvl.id}`);
    opt.textContent = `${prefix}: ${lvl.title || 'Untitled'}`;
    selectLevel.appendChild(opt);
  });
}

// Filter Activity Feed Cards
function setFeedFilter(filter) {
  currentFeedCategory = filter;
  feedPills.forEach(pill => {
    pill.classList.toggle('active', pill.dataset.filter === filter);
  });
  if (replayActivityFeedItems) {
    for (const child of replayActivityFeedItems.children) {
      const itemCat = child.dataset.category || 'info';
      const matches = currentFeedCategory === 'all' ||
        (currentFeedCategory === 'lore' && itemCat === 'lore') ||
        (currentFeedCategory === 'mech' && (itemCat === 'mech' || itemCat === 'lever' || itemCat === 'door')) ||
        (currentFeedCategory === 'item' && (itemCat === 'item' || itemCat === 'key'));
      child.style.display = matches ? 'flex' : 'none';
    }
  }
}

feedPills.forEach(pill => {
  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    setFeedFilter(pill.dataset.filter);
    if (replaySoundEnabled) audioFX.playClick();
  });
});

btnFeedToggle?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (replayActivityFeed) {
    const isMin = replayActivityFeed.classList.toggle('minimized');
    btnFeedToggle.textContent = isMin ? '▲' : '_';
  }
  if (replaySoundEnabled) audioFX.playClick();
});

// Append Animated Card to Action Activity Feed
function logReplayActivity(message, type = 'info', icon = '⚡', category = 'info') {
  if (!replayActivityFeedItems) return;
  if (replayPlayer?.isSeeking) return;

  const item = document.createElement('div');
  item.className = `activity-log-item ${type}`;
  item.dataset.category = category;
  item.innerHTML = `<span class="activity-log-icon">${icon}</span> <span class="activity-log-text">${message}</span>`;

  const matches = currentFeedCategory === 'all' ||
    (currentFeedCategory === 'lore' && category === 'lore') ||
    (currentFeedCategory === 'mech' && (category === 'mech' || category === 'lever' || category === 'door')) ||
    (currentFeedCategory === 'item' && (category === 'item' || category === 'key'));
  if (!matches) {
    item.style.display = 'none';
  }

  replayActivityFeedItems.appendChild(item);

  while (replayActivityFeedItems.children.length > 6) {
    replayActivityFeedItems.removeChild(replayActivityFeedItems.firstChild);
  }

  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(-8px)';
    setTimeout(() => item.remove(), 400);
  }, 4500);
}

// Connect Global Event Bus to Replay Activity Feed & Audio
globalEvents.on('key:collected', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking) audioFX.playKeyPickup();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  logReplayActivity(`Collected <strong>${data.name || 'Key'}</strong>${coords}`, 'key-event', '🗝️', 'item');
});

globalEvents.on('door:unlocked', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking) audioFX.playDoorUnlock();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  logReplayActivity(`Unlocked <strong>${data.doorName || 'Gate'}</strong>${coords}`, 'door-event', '🔓', 'mech');
});

globalEvents.on('door:locked', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking) audioFX.playHazardHit();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  logReplayActivity(`<strong>${data.doorName || 'Gate'}</strong>${coords} is locked!`, 'locked-warn', '🔒', 'mech');
});

globalEvents.on('lever:toggled', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking) audioFX.playLeverToggle(data.state);
  const stateName = data.state ? 'ON' : 'OFF';
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  logReplayActivity(`<strong>${data.name || 'Switch'}</strong>${coords} toggled ${stateName}`, data.state ? 'lever-on' : 'lever-off', data.state ? '⚡' : '🔌', 'mech');
});

globalEvents.on('teleport:used', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking && audioFX.playTeleport) audioFX.playTeleport();
  logReplayActivity(`Teleported to (${data.x}, ${data.y})`, 'teleport-event', '🌀', 'mech');
});

globalEvents.on('player:elevation_changed', (data) => {
  const elName = data.elevation === 1 ? 'Bridge (Elevation 1)' : 'Ground Floor';
  logReplayActivity(`Ascended to <strong>${elName}</strong>`, 'elevation-event', '🪜', 'mech');
});

globalEvents.on('note:examined', (data) => {
  if (replaySoundEnabled && !replayPlayer?.isSeeking && audioFX.playNoteRead) audioFX.playNoteRead();
  logReplayActivity(`Inspected: <em>"${data.title || 'Ancient Inscription'}"</em>`, 'lore-event', '📜', 'lore');
});

// In-Game Floating HUD Synchronizer
function handleReplayStateUpdate(state) {
  if (!state) return;

  if (replayHudElevation && state.elevation) {
    replayHudElevation.textContent = state.elevation;
  }
  if (replayHudTimer && state.time !== undefined) {
    replayHudTimer.textContent = formatReplayTime(state.time);
  }
  if (compassBadge && state.compassHeading) {
    compassBadge.textContent = `🧭 ${state.compassHeading}`;
  }
  if (btnPerspective && state.cameraMode) {
    const isAngled = state.cameraMode === 'angled';
    btnPerspective.innerHTML = isAngled
      ? `📐 <span class="hide-mobile">2.5D View [V]</span>`
      : `🗺️ <span class="hide-mobile">Top-Down [V]</span>`;
    btnPerspective.title = isAngled
      ? 'Current: Angled 2.5D View (Press V to switch to Top-Down)'
      : 'Current: Top-Down View (Press V to switch to Angled 2.5D)';
    btnPerspective.classList.toggle('btn-primary', isAngled);
    btnPerspective.classList.toggle('btn-secondary', !isAngled);
  }

  // Sync Carried Inventory Keys with Colorblind Glyphs
  const heldKeyIds = state.inventory || [];
  const carriedItemIds = (state.carriedItems || []).map(i => i.id || i.name);
  const keyFingerprint = heldKeyIds.join(',') + '|' + carriedItemIds.join(',');

  if (keyFingerprint !== lastRenderedKeyIds && replayKeysList) {
    lastRenderedKeyIds = keyFingerprint;
    replayKeysList.innerHTML = '';
    const totalCount = heldKeyIds.length + carriedItemIds.length;
    if (replayInventoryCount) replayInventoryCount.textContent = String(totalCount);
    if (replayInventoryCard) replayInventoryCard.classList.toggle('has-items', totalCount > 0);

    if (totalCount > 0) {
      if (Array.isArray(state.keys)) {
        for (const key of state.keys) {
          const shapeInfo = getKeyColorblindShape(key.color || key.name || key.id);
          const pill = document.createElement('div');
          pill.className = 'key-pill';
          pill.style.borderColor = key.color || '#fbbf24';
          pill.style.boxShadow = `0 0 10px ${key.color ? key.color + '60' : 'rgba(251,191,36,0.35)'}`;
          pill.title = `${key.name || 'Key'} (${shapeInfo.label} Glyph)`;
          pill.innerHTML = `<span class="key-shape-badge" style="color:${key.color || '#fbbf24'};">${shapeInfo.symbol}</span> <span style="color:${key.color || '#fbbf24'}; text-shadow: 0 0 8px ${key.color || '#fbbf24'};">🔑</span> <span class="key-name">${key.name || 'Key'}</span>`;
          replayKeysList.appendChild(pill);
        }
      }
      if (Array.isArray(state.carriedItems)) {
        for (const item of state.carriedItems) {
          const itemPill = document.createElement('div');
          itemPill.className = 'key-pill';
          itemPill.style.borderColor = item.color || '#f97316';
          const icon = item.itemType === 'torch' ? '🔥' : (item.itemType === 'relic' ? '👑' : '💎');
          itemPill.innerHTML = `<span>${icon}</span> <span class="key-name">${item.name || 'Item'}</span>`;
          replayKeysList.appendChild(itemPill);
        }
      }
    } else {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'inventory-empty-slot';
      emptySpan.textContent = 'Empty';
      replayKeysList.appendChild(emptySpan);
    }
  }
}

function loadReplayPayload(level, replay) {
  currentReplayData = replay;
  if (selectLevel) selectLevel.value = String(level.id);

  // Preload level theme vector SVG assets (BL-96)
  if (level?.config?.theme && typeof fetch === 'function') {
    assetLoader.preloadTheme(level.config.theme).then(() => {
      if (replayPlayer?.gameLoop) {
        replayPlayer.gameLoop.render();
      }
    }).catch(() => {});
  }

  // Update Top HUD Level Information
  if (replayHudTitle) {
    replayHudTitle.textContent = `🏰 ${level.title || ('Level ' + level.id)}`;
  }
  if (replayHudChapter) {
    const chapterNum = level.chapter || (String(level.id).startsWith('story') ? 'Story' : (String(level.id).startsWith('tutorial') ? 'Tutorial' : 'Chapter 1'));
    replayHudChapter.textContent = typeof chapterNum === 'number' ? `Chapter ${chapterNum}` : chapterNum;
  }

  const actions = replay?.actions || [];
  const totalSteps = actions.length;
  totalEstimatedMs = actions[totalSteps - 1]?.elapsedMs || (totalSteps * 280);

  if (!replayPlayer) {
    replayPlayer = new ReplayPlayer({
      canvas: replayCanvas,
      minimapCanvas: replayMinimapCanvas,
      level,
      replay,
      uiCallbacks: {
        onStateUpdate: handleReplayStateUpdate,
      },
      onStep: handlePlayerStep,
      onStateChange: handlePlayerStateChange,
    });
  } else {
    replayPlayer.load(level, replay);
  }

  if (btnPerspective && replayPlayer) {
    btnPerspective.textContent = replayPlayer.getPerspective() === 'angled' ? '📐 2.5D' : '📐 Blueprint';
  }

  scrubber.max = totalSteps;
  scrubber.value = 0;
  updateStepUI(0, totalSteps, null);
  resizeReplayCanvas();

  // Reset activity feed with welcome banner
  if (replayActivityFeedItems) {
    replayActivityFeedItems.innerHTML = '';
  }
  logReplayActivity(`Ready: Loaded <strong>${level.title || ('Level ' + level.id)}</strong> (${totalSteps} steps)`, 'info', '🎬', 'mech');
}

function parseReplayOrLog(rawJson) {
  let targetLevelId = rawJson.levelId || rawJson.level?.id;
  let level = ALL_LEVELS.find(l => String(l.id) === String(targetLevelId)) || ALL_LEVELS[0];

  let replay = rawJson.type === 'casual-maze-replay' ? rawJson : null;
  if (!replay && Array.isArray(rawJson.events)) {
    // Reconstruct replay from debug logger session
    const stepEvents = rawJson.events.filter(ev => ev.type === 'step:completed');
    replay = {
      schemaVersion: '1.0.0',
      type: 'casual-maze-replay',
      levelId: String(level.id),
      actions: stepEvents.map((st, i) => ({
        stepIndex: i + 1,
        action: 'move',
        direction: st.facing || 'none',
        from: { x: 0, y: 0, elevation: 0 },
        to: { x: st.position?.x ?? 0, y: st.position?.y ?? 0, elevation: st.position?.elevation ?? 0 },
        elapsedMs: st.elapsedMs || 0,
      })),
    };
  }

  if (!replay) {
    throw new Error('Unrecognized replay or debug log format');
  }

  return { level, replay };
}

function initReplayForLevel(levelId) {
  const level = ALL_LEVELS.find(l => String(l.id) === String(levelId));
  if (!level) return;

  const replay = generateWalkthroughReplay(level);
  if (!replay) {
    showToast('Could not compute path for this level', 'warning');
    return;
  }
  loadReplayPayload(level, replay);
}

function handlePlayerStep(data) {
  scrubber.value = data.currentStep;
  updateStepUI(data.currentStep, data.totalSteps, data.action);
}

function handlePlayerStateChange(state) {
  if (badgeState) {
    badgeState.textContent = state;
    badgeState.className = state === REPLAY_STATES.PLAYING ? 'badge badge-gold' : 'badge badge-cyan';
  }
  if (btnPlay) {
    btnPlay.textContent = state === REPLAY_STATES.PLAYING ? '⏸ Pause' : '▶ Play';
  }
}

function updateStepUI(step, total, action) {
  const timeMs = action ? action.elapsedMs : 0;
  if (mediaTimeCurrent) mediaTimeCurrent.textContent = formatReplayTime(timeMs);
  if (mediaTimeTotal) mediaTimeTotal.textContent = formatReplayTime(totalEstimatedMs);
  if (mediaStepPill) mediaStepPill.textContent = `Step ${step} / ${total}`;
  if (replayHudSteps) replayHudSteps.textContent = `${step} / ${total}`;

  if (mediaActionPill) {
    if (action) {
      mediaActionPill.textContent = `Step ${step}: ${action.action.toUpperCase()} ${action.direction || ''} ➔ (${action.to.x}, ${action.to.y}, Z=${action.to.elevation})`;
    } else {
      mediaActionPill.textContent = `Ready. Total steps: ${total}`;
    }
  }

  // Backward compatibility
  if (badgeStep) badgeStep.textContent = `Step ${step} / ${total}`;
  if (actionDetail) {
    if (action) {
      actionDetail.textContent = `Step ${step}: ${action.action.toUpperCase()} ${action.direction || ''} -> (${action.to.x}, ${action.to.y}, Z=${action.to.elevation})`;
    } else {
      actionDetail.textContent = `Ready. Total steps: ${total}`;
    }
  }
}

// Media Play Deck Transport Controls
btnPlay?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.togglePlay();
});

btnReset?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.restart();
  logReplayActivity('Reset to beginning', 'info', '⏮', 'mech');
});

btnPrev?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.stepBackward();
});

btnNext?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.stepForward();
});
btnEnd?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.jumpToEnd();
  logReplayActivity('Jumped to walkthrough end', 'info', '⏭', 'mech');
});


btnMinimap?.addEventListener('click', () => {
  audioFX.playClick();
  if (replayMinimapCanvas) {
    const isHidden = replayMinimapCanvas.style.display === 'none';
    replayMinimapCanvas.style.display = isHidden ? 'block' : 'none';
    btnMinimap.classList.toggle('active', isHidden);
  }
});

scrubber?.addEventListener('input', (e) => {
  const targetStep = Number(e.target.value);
  replayPlayer?.seekTo(targetStep);
  logReplayActivity(`Seeked to Step ${targetStep}`, 'info', '⏩', 'mech');
});

btnSound?.addEventListener('click', () => {
  audioFX.playClick();
  replaySoundEnabled = !replaySoundEnabled;
  btnSound.textContent = replaySoundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  btnSound.classList.toggle('active', replaySoundEnabled);
});

btnLoop?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  if (replayPlayer) {
    const isLoop = replayPlayer.toggleLoop();
    btnLoop.textContent = isLoop ? '🔁 Loop: ON' : '🔁 Loop: OFF';
    btnLoop.classList.toggle('active', isLoop);
  }
});

speedPills.forEach(pill => {
  pill.addEventListener('click', () => {
    if (replaySoundEnabled) audioFX.playClick();
    speedPills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    const speed = parseFloat(pill.dataset.speed);
    replayPlayer?.setSpeed(speed);
  });
});

// Camera Perspective & Rotation Dial Controls
btnPerspective?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.togglePerspective();
});

btnRotateLeft?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.rotateLeft();
});

btnRotateRight?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.rotateRight();
});

// Stepped Zoom Controls (BL-116)
function updateReplayZoomBadge() {
  if (replayZoomBadge && replayPlayer) {
    replayZoomBadge.textContent = `${Math.round(replayPlayer.zoom * 100)}%`;
  }
}

btnReplayZoomIn?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.zoomIn();
  updateReplayZoomBadge();
});

btnReplayZoomOut?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.zoomOut();
  updateReplayZoomBadge();
});

replayZoomBadge?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  replayPlayer?.resetZoom();
  updateReplayZoomBadge();
});

replayCanvas?.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.deltaY < 0) {
    replayPlayer?.zoomIn();
  } else {
    replayPlayer?.zoomOut();
  }
  updateReplayZoomBadge();
}, { passive: false });

// Tactical Radar Minimap Controls
btnMinimapToggle?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  if (replayMinimapContainer) {
    const isHidden = replayMinimapContainer.style.display === 'none';
    replayMinimapContainer.style.display = isHidden ? '' : 'none';
    btnMinimapToggle.classList.toggle('active', isHidden);
  }
});

btnMinimapMin?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  if (replayMinimapContainer) {
    const isMin = replayMinimapContainer.classList.toggle('minimized');
    btnMinimapMin.textContent = isMin ? '▲' : '_';
  }
});

// Fullscreen Theater Mode
btnFullscreen?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  const stage = document.querySelector('.replay-stage-wrapper');
  if (!stage) return;
  const isFs = stage.classList.toggle('is-fullscreen');
  btnFullscreen.textContent = isFs ? '✕' : '⛶';
  btnFullscreen.title = isFs ? 'Exit Fullscreen [F / Esc]' : 'Toggle Fullscreen Theater [F]';
  setTimeout(resizeReplayCanvas, 50);
});

// Keyboard Shortcuts (Space, Arrows, Home, End, V, Q/R, M, F, Esc)
window.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

  const stage = document.querySelector('.replay-stage-wrapper');
  const isFs = stage?.classList.contains('is-fullscreen');

  if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault();
    replayPlayer?.togglePlay();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    replayPlayer?.stepBackward();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    replayPlayer?.stepForward();
  } else if (e.key === 'Home' || e.key === '0') {
    e.preventDefault();
    replayPlayer?.restart();
  } else if (e.key === 'End') {
    e.preventDefault();
    replayPlayer?.jumpToEnd();
  } else if (e.key === 'v' || e.key === 'V') {
    e.preventDefault();
    replayPlayer?.togglePerspective();
  } else if (e.key === '=' || e.key === '+' || e.code === 'Equal' || e.code === 'NumpadAdd') {
    e.preventDefault();
    btnReplayZoomIn?.click();
  } else if (e.key === '-' || e.key === '_' || e.code === 'Minus' || e.code === 'NumpadSubtract') {
    e.preventDefault();
    btnReplayZoomOut?.click();
  } else if (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0') {
    e.preventDefault();
    replayZoomBadge?.click();
  } else if (e.key === 'q' || e.key === 'Q') {
    e.preventDefault();
    replayPlayer?.rotateLeft();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    replayPlayer?.rotateRight();
  } else if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    btnMinimapToggle?.click();
  } else if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    btnFullscreen?.click();
  } else if (e.key === 'Escape' && isFs) {
    e.preventDefault();
    btnFullscreen?.click();
  }
});

selectLevel?.addEventListener('change', (e) => {
  if (replaySoundEnabled) audioFX.playClick();
  initReplayForLevel(e.target.value);
});

document.getElementById('btn-compute-walkthrough')?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  if (selectLevel) initReplayForLevel(selectLevel.value);
  showToast('Computed optimal solver walkthrough!', 'success');
});

document.getElementById('btn-download-walkthrough-json')?.addEventListener('click', () => {
  if (replaySoundEnabled) audioFX.playClick();
  if (!currentReplayData) return;
  const blob = new Blob([JSON.stringify(currentReplayData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const fn = `walkthrough_level_${currentReplayData.levelId}.json`;
  a.download = fn;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`📥 Saved ${fn} to Downloads folder!`, 'success');
});

// Custom Replay File Upload
const inputFile = document.getElementById('input-replay-file');
inputFile?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const json = JSON.parse(event.target.result);
      const { level, replay } = parseReplayOrLog(json);
      loadReplayPayload(level, replay);
      showToast(`Loaded replay with ${replay.actions.length} actions!`, 'success');
    } catch (err) {
      showToast('Failed to load replay: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
  inputFile.value = '';
});

// Viewport Drag-and-Drop Replay / Debug Log
const dropZones = [document.querySelector('.replay-stage-wrapper'), replayViewport].filter(Boolean);
dropZones.forEach(zone => {
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (replayViewport) replayViewport.style.borderColor = 'var(--accent, #38bdf8)';
  });
  zone.addEventListener('dragleave', () => {
    if (replayViewport) replayViewport.style.borderColor = '';
  });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    if (replayViewport) replayViewport.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const json = JSON.parse(evt.target.result);
          const { level, replay } = parseReplayOrLog(json);
          loadReplayPayload(level, replay);
          showToast(`Dropped replay loaded (${replay.actions.length} actions)!`, 'success');
        } catch (err) {
          showToast('Invalid replay file: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
    }
  });
});

// Process URL Query Parameters (mode, level, source, autoplay)
const urlParams = new URLSearchParams(window.location.search);
const initialMode = urlParams.get('mode');
const initialLevel = urlParams.get('level');
const initialSource = urlParams.get('source');
const initialAutoplay = urlParams.get('autoplay') === '1' || urlParams.get('autoplay') === 'true';

// Switch tab if requested
if (initialMode) {
  const targetTab = Array.from(labTabs).find(t => t.dataset.tab === initialMode);
  if (targetTab) {
    labTabs.forEach(t => t.classList.remove('active'));
    tabPanels.forEach(p => p.classList.remove('active'));
    targetTab.classList.add('active');
    const panel = document.getElementById(`panel-${initialMode}`);
    if (panel) panel.classList.add('active');
  }
}

// Load initial replay from session or level
if (initialSource === 'last_run' || initialSource === 'session') {
  const stored = sessionStorage.getItem('casual_maze_last_replay');
  if (stored) {
    try {
      const raw = JSON.parse(stored);
      const { level, replay } = parseReplayOrLog(raw);
      loadReplayPayload(level, replay);
      showToast(`Loaded recent playthrough replay (${replay.actions.length} actions)!`, 'success');
      if (initialAutoplay && replayPlayer) {
        setTimeout(() => replayPlayer.play(), 300);
      }
    } catch (e) {
      console.error('Failed to load session replay:', e);
      if (ALL_LEVELS && ALL_LEVELS.length > 0) initReplayForLevel(ALL_LEVELS[0].id);
    }
  } else if (ALL_LEVELS && ALL_LEVELS.length > 0) {
    initReplayForLevel(ALL_LEVELS[0].id);
  }
} else if (initialLevel) {
  if (selectLevel) selectLevel.value = String(initialLevel);
  initReplayForLevel(initialLevel);
  if (initialAutoplay && replayPlayer) {
    setTimeout(() => replayPlayer.play(), 300);
  }
} else if (ALL_LEVELS && ALL_LEVELS.length > 0) {
  initReplayForLevel(ALL_LEVELS[0].id);
}

// -------------------------------------------------------------
// 2. IN-BROWSER TEST RUNNER CONTROLLER
// -------------------------------------------------------------
const btnRunTests = document.getElementById('btn-run-all-tests');
const metricSuites = document.getElementById('metric-suites');
const metricPassed = document.getElementById('metric-passed');
const metricFailed = document.getElementById('metric-failed');
const metricAssertions = document.getElementById('metric-assertions');
const metricDuration = document.getElementById('metric-duration');
const progressFill = document.getElementById('test-progress-fill');
const outputStream = document.getElementById('test-output-stream');

btnRunTests?.addEventListener('click', async () => {
  audioFX.playClick();
  btnRunTests.disabled = true;
  btnRunTests.textContent = '⏳ Running Test Suites...';

  if (outputStream) outputStream.innerHTML = '';
  if (progressFill) progressFill.style.width = '10%';

  let suitesMap = new Map();

  try {
    const { executeBrowserTests } = await import('./tests/browser-test-runner.js');
    const failuresList = [];

    const results = await executeBrowserTests((event) => {
      if (event.type === 'suite:start') {
        if (!suitesMap.has(event.suite)) {
          const suiteBlock = document.createElement('div');
          suiteBlock.className = 'test-suite-block';
          suiteBlock.innerHTML = `
            <div class="suite-header">
              <span>${event.suite || 'Core Test Suite'}</span>
              <span class="suite-count badge badge-cyan">running...</span>
            </div>
            <div class="suite-tests"></div>
          `;
          outputStream.appendChild(suiteBlock);
          suitesMap.set(event.suite, { el: suiteBlock, hasFailure: false });
        }
      } else if (event.type === 'test:pass') {
        const suiteData = suitesMap.get(event.suite);
        if (suiteData) {
          const row = document.createElement('div');
          row.className = 'test-case-row pass';
          row.innerHTML = `<span>✓ ${event.test}</span><span>${event.durationMs}ms</span>`;
          suiteData.el.querySelector('.suite-tests')?.appendChild(row);
        }
      } else if (event.type === 'test:fail') {
        const suiteData = suitesMap.get(event.suite);
        failuresList.push({
          suite: event.suite,
          test: event.test,
          durationMs: event.durationMs,
          error: event.error,
        });
        if (suiteData) {
          suiteData.hasFailure = true;
          const header = suiteData.el.querySelector('.suite-header');
          if (header) header.classList.add('has-failures');
          const badge = suiteData.el.querySelector('.suite-count');
          if (badge) {
            badge.textContent = 'has failures';
            badge.className = 'suite-count badge badge-rose';
          }

          const row = document.createElement('div');
          row.className = 'test-case-row fail';
          const errorText = event.error ? (event.error.message || String(event.error)) : 'Assertion error';
          const stackText = event.error?.stack ? event.error.stack : '';
          row.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
              <span style="font-weight: 700;">✗ ${event.test}</span>
              <span class="badge badge-rose">FAIL (${event.durationMs}ms)</span>
            </div>
            <div class="test-error-box">${errorText}${stackText ? '\n' + stackText : ''}</div>
          `;
          suiteData.el.querySelector('.suite-tests')?.appendChild(row);
        }
      }
    });

    // Update Final Metrics
    if (metricSuites) metricSuites.textContent = results.suitesCount;
    if (metricPassed) metricPassed.textContent = results.passed;
    if (metricFailed) metricFailed.textContent = results.failed;
    if (metricAssertions) metricAssertions.textContent = results.totalAssertions;
    if (metricDuration) metricDuration.textContent = `${results.duration || 0}ms`;
    if (progressFill) progressFill.style.width = '100%';

    // Mark passing badges completed
    suitesMap.forEach(suiteData => {
      if (!suiteData.hasFailure) {
        const badge = suiteData.el.querySelector('.suite-count');
        if (badge) {
          badge.textContent = 'passed';
          badge.className = 'suite-count badge badge-emerald';
        }
      }
    });

    // Prepend Master Summary Banner at top of outputStream
    const summaryBanner = document.createElement('div');
    if (results.failed === 0) {
      summaryBanner.className = 'test-summary-banner success';
      summaryBanner.innerHTML = `
        <span style="font-size: 1.6rem;">✨</span>
        <div>
          <div style="font-size: 1.1rem; font-weight: 800;">ALL ${results.passed} TESTS PASSED (0 FAILED)</div>
          <div style="font-size: 0.84rem; opacity: 0.9;">
            Zero regressions across ${results.suitesCount} suites with ${results.totalAssertions} assertions in ${results.duration || 0}ms.
          </div>
        </div>
      `;
      audioFX.playVictory();
      showToast(`All ${results.passed} tests passed!`, 'success');
    } else {
      summaryBanner.className = 'test-summary-banner failure';
      summaryBanner.innerHTML = `
        <span style="font-size: 1.6rem;">⚠️</span>
        <div>
          <div style="font-size: 1.1rem; font-weight: 800;">TEST SUITE FAILED: ${results.failed} Failure(s) Detected</div>
          <div style="font-size: 0.84rem; opacity: 0.9;">
            ${results.passed} passed, ${results.failed} failed out of ${results.passed + results.failed} tests.
          </div>
        </div>
      `;
      if (audioFX.playDamage) audioFX.playDamage();
      showToast(`${results.failed} test(s) failed!`, 'error');
    }
    outputStream.insertBefore(summaryBanner, outputStream.firstChild);

  } catch (err) {
    console.error(err);
    showToast('Error during test execution: ' + err.message, 'error');
  } finally {
    btnRunTests.disabled = false;
    btnRunTests.textContent = '▶ Run All Tests in Browser';
  }
});

// -------------------------------------------------------------
// 3. DIAGNOSTICS & BUG REPORTING BUNDLE
// -------------------------------------------------------------
const boxDiagnostics = document.getElementById('box-diagnostics');
const btnCopyDiagnostics = document.getElementById('btn-copy-diagnostics');

function gatherDiagnostics() {
  const audioCtxSupported = typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);
  const canvasSupported = Boolean(document.createElement('canvas').getContext('2d'));
  const ls = typeof localStorage !== 'undefined';

  const bundle = {
    engineVersion: ENGINE_VERSION,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    userAgent: navigator.userAgent,
    screen: {
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio || 1,
    },
    capabilities: {
      canvas2d: canvasSupported,
      webAudio: audioCtxSupported,
      soundMuted: audioFX.isMuted(),
      localStorage: ls,
    },
    storage: {
      campaignLevelsCompleted: Object.keys(JSON.parse(localStorage.getItem('casual_maze_campaign_progress') || '{}')).length,
      hasCustomLevel: Boolean(localStorage.getItem('casual_maze_custom_maze')),
    },
  };

  return bundle;
}

const currentDiagBundle = gatherDiagnostics();
if (boxDiagnostics) {
  boxDiagnostics.textContent = JSON.stringify(currentDiagBundle, null, 2);
}

btnCopyDiagnostics?.addEventListener('click', async () => {
  audioFX.playClick();
  try {
    await navigator.clipboard.writeText(JSON.stringify(currentDiagBundle, null, 2));
    showToast('Diagnostics bundle copied to clipboard!', 'success');
  } catch {
    showToast('Could not access clipboard.', 'warning');
  }
});

document.getElementById('btn-copy-save-state')?.addEventListener('click', async () => {
  audioFX.playClick();
  try {
    await StorageManager.copySaveProfileToClipboard();
    showToast('Save state JSON copied to clipboard! Ready to paste into GitHub.', 'success');
  } catch (err) {
    showToast('Failed to copy save state: ' + err.message, 'error');
  }
});

document.getElementById('btn-download-save-state')?.addEventListener('click', () => {
  audioFX.playClick();
  const filename = StorageManager.downloadSaveFile();
  showToast(`Save file downloaded: ${filename}`, 'success');
});

// Attach audio hover/click listeners
audioFX.attachToInteractiveElements(document);
