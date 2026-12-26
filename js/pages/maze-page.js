/**
 * Active Labyrinth Gameplay Page Controller
 * Extracted from maze.html (BL-192, ADR-0007).
 */

import { LevelLoader } from '../levels/level-loader.js';
import { CAMPAIGN_LEVELS } from '../levels/default-levels.js';
import { GameLoop } from '../engine/game-loop.js';
import { globalEvents } from '../core/events.js';
import { StorageManager } from '../core/storage.js';
import { getStoryline, getNextStoryChapter } from '../stories/storylines.js';
import { audioFX } from '../ui/audio-fx.js';
import { GameMenu } from '../ui/game-menu.js';
import { getKeyColorblindShape } from '../core/constants.js';
import { getSettingsModal, getProfileModal, getFeedbackModal, getArchitectCodexModal } from '../ui/app-header.js';
import { overlayManager, OVERLAY_CATEGORIES, OVERLAY_PRIORITIES } from '../ui/overlay-manager.js';
import { DynamicMenuController } from '../ui/dynamic-menu-controller.js';
import { DragScroller } from '../ui/drag-scroll.js';
import { createMazeModalsController } from './maze/maze-modals.js';
import { createMazeHudAndFeedController } from './maze/maze-hud-and-feed.js';
import { initMazeControls } from './maze/maze-controls.js';

// Migrate storage schema on startup (BL-36)
StorageManager.migrateSaveData();
if (StorageManager.getSetting('high_contrast', false)) {
  document.body.classList.add('high-contrast-mode');
}

// Global Runtime Error Capture & Telemetry Routing
window.addEventListener('error', (event) => {
  console.error('[MazeGame:GlobalError]', event.error || event.message, {
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
  });
  if (window.gameLoop?.logger) {
    window.gameLoop.logger.logError({
      message: event.message || 'Uncaught runtime error',
      stack: event.error?.stack,
      source: `${event.filename}:${event.lineno}:${event.colno}`,
      elapsedMs: window.gameLoop?.elapsedTime || 0,
    });
  }
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[MazeGame:UnhandledPromiseRejection]', event.reason);
  if (window.gameLoop?.logger) {
    window.gameLoop.logger.logError({
      message: event.reason?.message || String(event.reason),
      stack: event.reason?.stack,
      source: 'unhandled_promise_rejection',
      elapsedMs: window.gameLoop?.elapsedTime || 0,
    });
  }
});

// Canvas elements
const mainCanvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');

// UI elements
const levelTitleEl = document.getElementById('hud-level-title');
const elevationEl = document.getElementById('hud-elevation');
const tutorialBadgeEl = document.getElementById('hud-tutorial-badge');
const timerEl = document.getElementById('hud-timer');
const stepsEl = document.getElementById('hud-steps');
const inventoryCardEl = document.getElementById('hud-inventory-card');
const keysListEl = document.getElementById('hud-keys-list');
const freepanBanner = document.getElementById('freepan-banner');
const btnFreePan = document.getElementById('btn-freepan');
const btnRestart = document.getElementById('btn-restart');
const victoryModal = document.getElementById('victory-modal');
const btnReplay = document.getElementById('btn-replay');
const btnNextLevel = document.getElementById('btn-next-level');
const btnDownloadLog = document.getElementById('btn-download-log');
const btnHint = document.getElementById('btn-hint');
const tutorialHintCard = document.getElementById('tutorial-hint-card');
const hintTitleText = document.getElementById('hint-title-text');
const hintBodyText = document.getElementById('hint-body-text');
const btnToggleHint = document.getElementById('btn-toggle-hint');

let lastRenderedKeyIds = '';

// Resize Handler
function resizeCanvas() {
  mainCanvas.width = window.innerWidth;
  mainCanvas.height = window.innerHeight;
  if (window.gameLoop) {
    window.gameLoop.camera.resize(mainCanvas.width, mainCanvas.height);
  }
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Load Level
let currentLevel;
try {
  currentLevel = await LevelLoader.loadFromParams();
  if (levelTitleEl && currentLevel.title) {
    levelTitleEl.textContent = currentLevel.title;
  }
} catch (err) {
  console.error('[Maze] Failed to load level:', err);
  alert('Failed to load level data: ' + err.message);
  window.location.href = 'index.html';
}

// Format timer
function formatTime(ms) {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

// Obscured Viewport Auto-Pause & Resume Coordinator (BL-92, ADR-0010, BL-117, ADR-0029)
function setViewObscured(obscured, modalId = 'modal') {
  if (window.gameLoop && typeof window.gameLoop.setObscured === 'function') {
    window.gameLoop.setObscured(obscured, modalId);
  }
  overlayManager.setModalActive(modalId, obscured);
}

// Check if in custom playtest mode, story mode, or campaign
const urlParams = new URLSearchParams(window.location.search);
const isCustomMode = urlParams.get('mode') === 'custom' || currentLevel.id === 'custom' || currentLevel.id.startsWith('project_');
const rawStoryParam = urlParams.get('story') ?? urlParams.get('story_id') ?? urlParams.get('saga');
const isTutorial = currentLevel.id.startsWith('tutorial_') || urlParams.get('mode') === 'tutorial' || urlParams.has('tutorial');
const tutorialMatch = currentLevel.id.match(/^tutorial_(\d+)$/i) || (urlParams.get('tutorial') ? [, urlParams.get('tutorial')] : null);
const currTutNum = tutorialMatch ? parseInt(tutorialMatch[1], 10) : null;

const isStoryMode = !isCustomMode && (!!currentLevel.storyId || !!rawStoryParam || isTutorial || currentLevel.id.startsWith('story_'));
const activeStoryId = currentLevel.storyId || rawStoryParam || (isTutorial ? 'novice_initiation' : (currentLevel.id.startsWith('story_guardians_') ? 'relics_of_the_guardians' : null));
const activeChapterNum = currentLevel.chapterNumber || currTutNum || (parseInt(urlParams.get('chapter') || urlParams.get('ch') || urlParams.get('level') || '1', 10));
const currentStory = activeStoryId ? getStoryline(activeStoryId) : null;

if (isCustomMode) {
  const hudBtnEditor = document.getElementById('hud-btn-editor');
  if (hudBtnEditor) hudBtnEditor.style.display = 'inline-flex';
  if ((currentLevel.testSpawn || (currentLevel.testInventory && currentLevel.testInventory.length > 0)) && tutorialBadgeEl) {
    tutorialBadgeEl.style.display = 'inline-block';
    tutorialBadgeEl.style.background = 'rgba(244, 63, 94, 0.2)';
    tutorialBadgeEl.style.borderColor = 'var(--rose)';
    tutorialBadgeEl.style.color = 'var(--rose)';
    const spawnLabel = currentLevel.testSpawn ? ` (${currentLevel.testSpawn.x}, ${currentLevel.testSpawn.y})` : '';
    const invLabel = currentLevel.testInventory?.length ? ` + ${currentLevel.testInventory.length} Key${currentLevel.testInventory.length > 1 ? 's' : ''}` : '';
    tutorialBadgeEl.textContent = `🧪 Test Spawn${spawnLabel}${invLabel}`;
  }
} else if (isStoryMode && tutorialBadgeEl && currentStory) {
  tutorialBadgeEl.style.display = 'inline-block';
  tutorialBadgeEl.style.background = currentStory.id === 'relics_of_the_guardians' ? 'rgba(251, 191, 36, 0.18)' : 'rgba(56, 189, 248, 0.18)';
  tutorialBadgeEl.style.borderColor = currentStory.accentColor || 'var(--accent)';
  tutorialBadgeEl.style.color = currentStory.accentColor || 'var(--accent)';
  tutorialBadgeEl.textContent = `${currentStory.icon} ${currentStory.title} • Ch. ${activeChapterNum}/${currentStory.totalChapters}`;
} else if (isTutorial && tutorialBadgeEl) {
  tutorialBadgeEl.style.display = 'inline-block';
  if (currTutNum) {
    tutorialBadgeEl.textContent = `🎓 Tutorial ${currTutNum}/6`;
  }
}

// Populate In-Game HUD Breadcrumb Hierarchy (BL-54)
const hudCrumbChapter = document.getElementById('hud-crumb-chapter');
const hudCrumbLevel = document.getElementById('hud-crumb-level');

if (isCustomMode) {
  if (hudCrumbChapter) {
    hudCrumbChapter.textContent = 'Architect Studio';
    hudCrumbChapter.href = 'editor.html';
  }
  if (hudCrumbLevel) hudCrumbLevel.textContent = currentLevel.title || 'Custom Labyrinth';
} else if (isStoryMode) {
  if (hudCrumbChapter) {
    hudCrumbChapter.textContent = currentStory ? `${currentStory.title} (Ch. ${activeChapterNum})` : `Story Ch. ${activeChapterNum}`;
    hudCrumbChapter.href = 'index.html#stories';
  }
  if (hudCrumbLevel) hudCrumbLevel.textContent = currentLevel.title;
} else if (isTutorial) {
  if (hudCrumbChapter) {
    hudCrumbChapter.textContent = `Tutorial Academy (Ch. ${currTutNum || 1})`;
    hudCrumbChapter.href = 'index.html#stories';
  }
  if (hudCrumbLevel) hudCrumbLevel.textContent = currentLevel.title;
} else {
  if (hudCrumbChapter) {
    const chNum = currentLevel.chapterNumber || Math.ceil(parseInt(currentLevel.id, 10) / 4) || 1;
    hudCrumbChapter.textContent = `Ch. ${chNum}: ${currentLevel.chapterTitle || 'Foundation'}`;
    hudCrumbChapter.href = 'index.html#campaign';
  }
  if (hudCrumbLevel) hudCrumbLevel.textContent = `Lvl ${currentLevel.id}: ${currentLevel.title}`;
}

// Initialize Story Prologue / Objective Banner if metadata exists
if (currentLevel.prologueText || (currentLevel.help && (currentLevel.help.title || currentLevel.help.message))) {
  if (btnHint) {
    btnHint.style.display = 'inline-flex';
    btnHint.innerHTML = `📜 <span class="hide-mobile">${isStoryMode ? 'Prologue' : 'Hint'}</span>`;
  }
  if (tutorialHintCard) {
    tutorialHintCard.style.display = 'block';
    const title = currentLevel.chapterTitle
      ? `${currentLevel.chapterTitle} (Ch. ${activeChapterNum})`
      : (currentLevel.help?.title || (isStoryMode ? 'Story Prologue' : 'Tutorial Objective'));
    hintTitleText.textContent = title;

    const body = currentLevel.prologueText
      ? `${currentLevel.prologueText}\n\n${currentLevel.help?.message || ''}`.trim()
      : (currentLevel.help?.message || '');
    hintBodyText.textContent = body;
  }
}


// Toggle hint card expansion/collapse
if (btnToggleHint && tutorialHintCard) {
  btnToggleHint.addEventListener('click', () => {
    const isMin = tutorialHintCard.classList.toggle('minimized');
    btnToggleHint.textContent = isMin ? '➕' : '➖';
  });
}

// Toggle hint card from HUD
if (btnHint && tutorialHintCard) {
  btnHint.addEventListener('click', () => {
    if (tutorialHintCard.style.display === 'none') {
      tutorialHintCard.style.display = 'block';
      tutorialHintCard.classList.remove('minimized');
      if (btnToggleHint) btnToggleHint.textContent = '➖';
    } else if (tutorialHintCard.classList.contains('minimized')) {
      tutorialHintCard.classList.remove('minimized');
      if (btnToggleHint) btnToggleHint.textContent = '➖';
    } else {
      tutorialHintCard.classList.add('minimized');
      if (btnToggleHint) btnToggleHint.textContent = '➕';
    }
  });
}

// Modal, Lore, Journal, Pedestal & Victory Confetti Controller (js/pages/maze/maze-modals.js)
let gameLoop = null;
let hudFeedCtrl = null;
const modalsCtrl = createMazeModalsController({
  getGameLoop: () => gameLoop,
  inventoryCardEl,
  formatTime,
  setViewObscured,
  currentLevel,
  isCustomMode,
  isTutorial,
  isStoryMode,
  getGameActivityHistory: () => (hudFeedCtrl ? hudFeedCtrl.getGameActivityHistory() : []),
  showToast: (msg, type) => hudFeedCtrl && hudFeedCtrl.showToast(msg, type),
  resetLastRenderedKeyIds: () => { lastRenderedKeyIds = ''; },
});
const {
  inspectModal,
  hudLoreCard,
  hudJournalCount,
  journalModal,
  pedestalModal,
  restartConfirmModal,
  getLoreCardOpenedAtSteps,
  openInspectModal,
  closeInspectModal,
  openLoreCard,
  closeLoreCard,
  updateJournalBadge,
  openInventoryModal,
  openJournalModal,
  closeJournalModal,
  toggleJournalModal,
  openPedestalModal,
  closePedestalModal,
  promptRestartConfirmation,
  cancelRestart,
  confirmRestart,
  reportDiagnosticIssue,
  launchVictoryConfetti,
  stopVictoryConfetti,
} = modalsCtrl;

// Initialize Game Loop
gameLoop = new GameLoop({
  mainCanvas,
  minimapCanvas,
  level: currentLevel,
  uiCallbacks: {
    onStateUpdate: (state) => {
      levelTitleEl.textContent = state.levelTitle;
      elevationEl.textContent = state.elevation;
      if (state.elevation.includes('Bridge')) {
        elevationEl.classList.add('overhead');
      } else {
        elevationEl.classList.remove('overhead');
      }

      timerEl.textContent = formatTime(state.time);
      stepsEl.textContent = state.steps;

      const hudScoreEl = document.getElementById('hud-score');
      if (hudScoreEl) {
        hudScoreEl.textContent = state.score || 0;
      }

      // BL-188: Active level items prominence.
      // Filter prominent HUD key badges so only keys matching the active level/chamber entities are displayed.
      const levelEntities = currentLevel?.entities || [];
      const activeLevelKeys = (state.keys && state.keys.length > 0)
        ? state.keys
        : (state.inventory || [])
            .filter(id => levelEntities.some(e => e.id === id && e.type === 'key'))
            .map(id => levelEntities.find(e => e.id === id) || { id, name: 'Key', color: '#fbbf24' });
      const heldKeyIds = activeLevelKeys.map(k => k.id);
      const carriedItemIds = (state.carriedItems || []).map(i => i.id);
      const folios = state.journalFolios || (window.gameLoop ? window.gameLoop.player?.getJournalFolios() : []) || [];
      const currentKeyIds = heldKeyIds.join(',') + '|' + carriedItemIds.join(',') + '|' + folios.length;

      if (currentKeyIds !== lastRenderedKeyIds) {
        lastRenderedKeyIds = currentKeyIds;
        keysListEl.innerHTML = '';
        const totalItemCount = heldKeyIds.length + carriedItemIds.length;
        const inventoryCountEl = document.getElementById('hud-inventory-count');
        if (inventoryCountEl) {
          inventoryCountEl.textContent = `${totalItemCount}`;
        }
        if (inventoryCardEl) {
          inventoryCardEl.classList.toggle('has-items', totalItemCount > 0);
        }

        // Update Journal pill on HUD
        const hudJournalPill = document.getElementById('hud-journal-pill');
        const hudJournalCount = document.getElementById('hud-journal-count');
        if (hudJournalPill && hudJournalCount) {
          if (folios.length > 0) {
            hudJournalPill.style.display = 'inline-flex';
            hudJournalCount.textContent = folios.length;
          } else {
            hudJournalPill.style.display = 'none';
          }
        }

        if (totalItemCount > 0) {
          for (const key of activeLevelKeys) {
            const shapeInfo = getKeyColorblindShape(key.color || key.name || key.id);
            const pill = document.createElement('div');
            pill.className = 'key-pill';
            pill.style.borderColor = key.color || '#fbbf24';
            pill.style.boxShadow = `0 0 10px ${key.color ? key.color + '60' : 'rgba(251,191,36,0.35)'}`;
            pill.title = `${key.name || 'Key'} (${shapeInfo.label} Glyph)`;
            pill.innerHTML = `<span class="key-shape-badge" style="color:${key.color || '#fbbf24'};">${shapeInfo.symbol}</span> <span style="color:${key.color || '#fbbf24'}; text-shadow: 0 0 8px ${key.color || '#fbbf24'};">🔑</span> <span class="key-name">${key.name || 'Key'}</span>`;
            keysListEl.appendChild(pill);
          }

          if (Array.isArray(state.carriedItems)) {
            for (const item of state.carriedItems) {
              const itemPill = document.createElement('div');
              itemPill.className = 'key-pill';
              itemPill.style.borderColor = item.color || '#f97316';
              itemPill.style.boxShadow = `0 0 10px ${item.color ? item.color + '60' : 'rgba(249,115,22,0.35)'}`;
              const icon = item.itemType === 'torch' ? '🔥' : (item.itemType === 'relic' ? '👑' : '💎');
              itemPill.innerHTML = `<span>${icon}</span> <span class="key-name">${item.name || 'Item'}</span>`;
              keysListEl.appendChild(itemPill);
            }
          }
        } else {
          const emptySpan = document.createElement('span');
          emptySpan.className = 'inventory-empty-slot';
          emptySpan.textContent = 'Empty';
          keysListEl.appendChild(emptySpan);
        }
      }

      // Render carried riddle relic badge in HUD
      const riddleCardEl = document.getElementById('hud-riddle-item-card');
      const riddleSymbolEl = document.getElementById('hud-riddle-item-symbol');
      const riddleNameEl = document.getElementById('hud-riddle-item-name');
      if (riddleCardEl) {
        if (state.carriedRiddleItem) {
          riddleCardEl.style.display = 'flex';
          if (riddleSymbolEl) riddleSymbolEl.textContent = state.carriedRiddleItem.symbol || '🦅';
          if (riddleNameEl) riddleNameEl.textContent = state.carriedRiddleItem.name || 'Riddle Relic';
        } else {
          riddleCardEl.style.display = 'none';
        }
      }

      // Render compass badge and room title in HUD
      const compassBadgeEl = document.getElementById('compass-badge');
      if (compassBadgeEl) {
        compassBadgeEl.textContent = `🧭 ${state.compassHeading || 'N'}`;
      }

      const roomBadgeEl = document.getElementById('hud-room-badge');
      if (roomBadgeEl) {
        if (state.roomTitle) {
          roomBadgeEl.style.display = 'inline-block';
          roomBadgeEl.textContent = `🏛️ ${state.roomTitle}`;
        } else {
          roomBadgeEl.style.display = 'none';
        }
      }

      // Unobtrusive side lore card auto-dismiss on player movement (BL-42)
      if (typeof closeLoreCard === 'function' && getLoreCardOpenedAtSteps() >= 0 && state.steps !== getLoreCardOpenedAtSteps()) {
        closeLoreCard();
      }
    },
    onRoomTransition: (data) => {
      audioFX.playTeleport();
      showToast(`🚪 Entered: ${data.roomTitle}`, 'info');
    },
    onWallDecorInspected: (data) => {
      const mode = StorageManager.getSetting('note_display_mode', 'modal');
      if (mode === 'modal') {
        audioFX.playModalOpen();
        openLoreCard(data);
      } else {
        audioFX.playCollect();
      }
    },
    onSignpostRead: (data) => {
      const mode = StorageManager.getSetting('note_display_mode', 'modal');
      if (mode === 'modal') {
        audioFX.playModalOpen();
        openLoreCard(data);
      } else {
        audioFX.playCollect();
      }
    },
    onPedestalInspect: (data) => {
      audioFX.playModalOpen();
      openPedestalModal(data);
    },
    onPedestalInteract: (data) => {
      audioFX.playKeyPickup();
      if (data.action === 'placed') {
        showToast(`Placed ${data.placedItem?.name || 'Relic'} onto ${data.pedestal?.name || 'Pedestal'}!`, 'success');
      } else if (data.action === 'swapped') {
        showToast(`Swapped relics on ${data.pedestal?.name || 'Pedestal'}!`, 'success');
      } else if (data.action === 'retrieved') {
        showToast(`Retrieved ${data.retrievedItem?.name || 'Relic'} from pedestal.`, 'info');
      }
    },
    onRiddleItemCollected: (item) => {
      audioFX.playKeyPickup();
      showToast(`🦅 Picked up ${item.name || 'Riddle Relic'}!`, 'success');
    },
    onRiddleSolved: (data) => {
      audioFX.playVictory();
      showToast('✨ The sanctum riddle has been solved! Gate unlocked!', 'success');
    },
    onCheckpointActivated: (cp) => {
      audioFX.playCheckpoint();
      showToast(`🚩 Checkpoint Activated: ${cp.name}`, 'info');
    },
    onCollectibleCollected: (data) => {
      audioFX.playKeyPickup();
      if (data.isCarriable) {
        showToast(`🔥 Equipped: ${data.name}!`, 'success');
      }
    },
    onFreePanChange: (mode) => {
      audioFX.playClick();
      if (mode === 'freepan') {
        freepanBanner.classList.add('active');
      } else {
        freepanBanner.classList.remove('active');
      }
    },
    onVictory: (stats) => {
      audioFX.playVictory();
      document.getElementById('vic-time').textContent = `${(stats.time / 1000).toFixed(1)}s`;
      document.getElementById('vic-steps').textContent = (stats.steps || 0).toLocaleString();

      const vicScore = document.getElementById('vic-score');
      if (vicScore) {
        vicScore.textContent = (stats.performanceScore || 0).toLocaleString();
      }

      const vicBoxSecrets = document.getElementById('vic-box-secrets');
      const vicSecrets = document.getElementById('vic-secrets');
      if (vicBoxSecrets && vicSecrets) {
        if (stats.totalSecrets > 0) {
          vicBoxSecrets.style.display = 'block';
          vicSecrets.textContent = `${stats.secretsFound || 0} / ${stats.totalSecrets}`;
        } else {
          vicBoxSecrets.style.display = 'none';
        }
      }

      const tierBadge = document.getElementById('vic-tier-badge');
      if (tierBadge) {
        tierBadge.className = 'victory-tier-badge';
        tierBadge.style.display = 'inline-flex';
        if (stats.tier === 'gold') {
          tierBadge.classList.add('tier-gold');
          tierBadge.innerHTML = '🥇 Gold Vanguard';
        } else if (stats.tier === 'silver') {
          tierBadge.classList.add('tier-silver');
          tierBadge.innerHTML = '🥈 Silver Ranger';
        } else {
          tierBadge.classList.add('tier-bronze');
          tierBadge.innerHTML = '🥉 Bronze Scout';
        }
      }

      const medalsContainer = document.getElementById('victory-medals-container');
      if (medalsContainer) {
        medalsContainer.innerHTML = '';
        
        const starPill = document.createElement('div');
        starPill.className = 'victory-medal-pill';
        starPill.style.cssText = 'background: rgba(251, 191, 36, 0.2); border: 1.5px solid #fbbf24; color: #fbbf24;';
        starPill.innerHTML = '★ <span>Cleared</span>';
        medalsContainer.appendChild(starPill);

        if (currentLevel.parSteps) {
          const stepsPill = document.createElement('div');
          const earnedSteps = stats.earnedParSteps;
          stepsPill.className = 'victory-medal-pill';
          stepsPill.style.animationDelay = '0.12s';
          stepsPill.style.cssText = earnedSteps
            ? 'background: rgba(52, 211, 153, 0.2); border: 1.5px solid #34d399; color: #34d399;'
            : 'background: rgba(100, 116, 139, 0.2); border: 1.5px solid #64748b; color: #94a3b8;';
          stepsPill.innerHTML = earnedSteps ? `👟 <span>Pathfinder (${stats.steps} / ${currentLevel.parSteps})</span>` : `👟 <span>Par: ${currentLevel.parSteps}</span>`;
          medalsContainer.appendChild(stepsPill);
        }

        if (currentLevel.parTime) {
          const timePill = document.createElement('div');
          const earnedTime = stats.earnedParTime;
          const timeSec = (stats.time / 1000).toFixed(1);
          timePill.className = 'victory-medal-pill';
          timePill.style.animationDelay = '0.24s';
          timePill.style.cssText = earnedTime
            ? 'background: rgba(56, 189, 248, 0.2); border: 1.5px solid #38bdf8; color: #38bdf8;'
            : 'background: rgba(100, 116, 139, 0.2); border: 1.5px solid #64748b; color: #94a3b8;';
          timePill.innerHTML = earnedTime ? `⏱️ <span>Speed (${timeSec}s / ${currentLevel.parTime}s)</span>` : `⏱️ <span>Par: ${currentLevel.parTime}s</span>`;
          medalsContainer.appendChild(timePill);
        }

        if (stats.totalSecrets > 0) {
          const secretsPill = document.createElement('div');
          const allFound = stats.secretSleuth || (stats.secretsFound >= stats.totalSecrets);
          secretsPill.className = 'victory-medal-pill';
          secretsPill.style.animationDelay = '0.36s';
          secretsPill.style.cssText = allFound
            ? 'background: rgba(168, 85, 247, 0.2); border: 1.5px solid #a855f7; color: #c084fc;'
            : 'background: rgba(100, 116, 139, 0.2); border: 1.5px solid #64748b; color: #94a3b8;';
          secretsPill.innerHTML = allFound
            ? `🔍 <span>Sleuth (${stats.secretsFound}/${stats.totalSecrets})</span>`
            : `🔍 <span>Secrets (${stats.secretsFound}/${stats.totalSecrets})</span>`;
          medalsContainer.appendChild(secretsPill);
        }

        if (stats.flawless) {
          const flawlessPill = document.createElement('div');
          flawlessPill.className = 'victory-medal-pill';
          flawlessPill.style.animationDelay = '0.48s';
          flawlessPill.style.cssText = 'background: rgba(16, 185, 129, 0.2); border: 1.5px solid #10b981; color: #34d399;';
          flawlessPill.innerHTML = '🛡️ <span>Flawless</span>';
          medalsContainer.appendChild(flawlessPill);
        }
      }

      const victoryMoreDrawer = document.getElementById('victory-more-drawer');
      const btnVicMore = document.getElementById('btn-vic-more');
      if (victoryMoreDrawer) {
        victoryMoreDrawer.style.display = 'none';
      }
      if (btnVicMore) {
        btnVicMore.classList.remove('active');
        btnVicMore.innerHTML = '<span>More</span> <span id="vic-more-chevron">▾</span>';
      }

      victoryModal.classList.add('active');
      setViewObscured(true, 'victory_modal');
      launchVictoryConfetti();

      const victorySubtitle = document.getElementById('victory-subtitle');

      if (stats.targetLevel) {
        // Branching Exit Pathway
        if (victorySubtitle) {
          victorySubtitle.textContent = stats.branchLabel
            ? `Route Chosen: ${stats.branchLabel}`
            : 'Branching path unlocked!';
        }
        btnNextLevel.style.display = 'inline-flex';
        btnNextLevel.textContent = stats.branchLabel ? `${stats.branchLabel} [Space / Enter] →` : 'Proceed to Branch [Space / Enter] →';
        btnNextLevel.onclick = () => {
          window.location.href = `maze.html?id=${stats.targetLevel}`;
        };
      } else if (isCustomMode) {
        btnNextLevel.style.display = 'inline-flex';
        btnNextLevel.textContent = '🛠️ Back to Editor [Space / Enter]';
        btnNextLevel.onclick = () => {
          window.location.href = 'editor.html';
        };
      } else if (isStoryMode && activeStoryId && activeChapterNum) {
        const nextInfo = getNextStoryChapter(activeStoryId, activeChapterNum);
        const storyTitle = currentStory?.title || 'Story Quest';

        if (nextInfo.hasNext) {
          if (victorySubtitle) {
            victorySubtitle.textContent = `Chapter ${activeChapterNum} conquered! Next chapter unlocked.`;
          }
          btnNextLevel.style.display = 'inline-flex';
          btnNextLevel.textContent = `Chapter ${nextInfo.nextChapterNumber} [Space / Enter] →`;
          btnNextLevel.onclick = () => {
            window.location.href = `maze.html?story=${activeStoryId}&chapter=${nextInfo.nextChapterNumber}`;
          };
        } else {
          // Completed all chapters in the story!
          if (victorySubtitle) {
            victorySubtitle.textContent = `🎉 Storyline Completed! You have conquered all chapters of "${storyTitle}"!`;
          }
          btnNextLevel.style.display = 'inline-flex';
          btnNextLevel.textContent = '📜 Return to Stories Hub [Space / Enter]';
          btnNextLevel.onclick = () => {
            window.location.href = 'index.html';
          };
        }
      } else if (isTutorial && currTutNum) {
        if (victorySubtitle) {
          victorySubtitle.textContent = `Tutorial ${currTutNum} conquered! Great job mastering this mechanic.`;
        }
        if (currTutNum < 6) {
          btnNextLevel.style.display = 'inline-flex';
          btnNextLevel.textContent = `Tutorial ${currTutNum + 1} [Space / Enter] →`;
          btnNextLevel.onclick = () => {
            window.location.href = `maze.html?tutorial=${currTutNum + 1}`;
          };
        } else {
          // Completed all tutorials!
          if (victorySubtitle) {
            victorySubtitle.textContent = `🎓 All Tutorials Completed! You are now a Master Maze Explorer.`;
          }
          btnNextLevel.style.display = 'inline-flex';
          btnNextLevel.textContent = '🌟 Start Campaign [Space / Enter] →';
          btnNextLevel.onclick = () => {
            window.location.href = `maze.html?id=1`;
          };
        }
      } else {
        // Check if there is a next campaign level dynamically (BL-145)
        const currentIdNum = parseInt(currentLevel.id, 10);
        const totalCampaignLevels = CAMPAIGN_LEVELS?.length || 40;
        const hasNextLevel = !isNaN(currentIdNum) && (currentIdNum >= 1 && currentIdNum < totalCampaignLevels);
        if (hasNextLevel) {
          btnNextLevel.style.display = 'inline-flex';
          btnNextLevel.textContent = `Level ${currentIdNum + 1} [Space / Enter] →`;
          btnNextLevel.onclick = () => {
            window.location.href = `maze.html?id=${currentIdNum + 1}`;
          };
        } else {
          btnNextLevel.style.display = 'none';
        }
      }

    },
    onRequestRestart: () => {
      promptRestartConfirmation();
    },
    onInteractionAvailable: (interaction, targetOrPlayerPos, targetScreenPos, playerScreenPos, allCandidates = [], isDisambiguating = false) => {
      const btnContextual = document.getElementById('hud-contextual-interact');
      const tileIndicator = document.getElementById('hud-tile-indicator');
      const tileCountBadge = document.getElementById('hud-tile-count');
      const disambigContainer = document.getElementById('hud-tile-indicators-container');
      const disambigDrawer = document.getElementById('hud-disambig-drawer');
      const disambigList = document.getElementById('hud-disambig-list');
      const iconEl = document.getElementById('hud-interact-icon');
      const labelEl = document.getElementById('hud-interact-label');
      const subtextEl = document.getElementById('hud-interact-subtext');
      const badgeEl = document.getElementById('hud-interact-badge');

      const candidates = (interaction && interaction.candidates && interaction.candidates.length > 0)
        ? interaction.candidates
        : allCandidates;
      const disambigActive = isDisambiguating || (interaction && interaction.isDisambiguating);

      if (interaction && candidates.length > 1) {
        // MULTI-TARGET DISAMBIGUATION (BL-85, BL-91, ADR-009)
        if (disambigActive) {
          // STAGE 2: Active Engagement - Reveal numbered pills and action drawer
          if (tileIndicator) tileIndicator.classList.add('hidden');
          if (tileCountBadge) tileCountBadge.classList.add('hidden');

          const candidatesKey = candidates.map((cand) => `${cand.index}:${cand.id || cand.entity?.id || cand.name}`).join('|');

          if (disambigContainer) {
            const existingPills = disambigContainer.querySelectorAll('.hud-disambig-pill');
            if (disambigContainer.dataset.candidatesKey === candidatesKey && existingPills.length === candidates.length) {
              // Keep DOM elements intact across animation frames to allow click/touch events, update position only
              candidates.forEach((cand, idx) => {
                const pill = existingPills[idx];
                if (pill && cand.screenPos) {
                  pill.style.left = `${cand.screenPos.x}px`;
                  pill.style.top = `${cand.screenPos.y}px`;
                }
              });
            } else {
              disambigContainer.dataset.candidatesKey = candidatesKey;
              disambigContainer.innerHTML = '';
              candidates.forEach((cand) => {
                if (cand.screenPos) {
                  const pill = document.createElement('button');
                  pill.type = 'button';
                  pill.className = 'hud-disambig-pill';
                  pill.setAttribute('aria-label', `[${cand.index}] ${cand.name || cand.label}`);
                  pill.title = `[${cand.index}] ${cand.name || cand.label}`;
                  pill.style.left = `${cand.screenPos.x}px`;
                  pill.style.top = `${cand.screenPos.y}px`;
                  pill.innerHTML = `
                    <span class="hud-disambig-pill-num">${cand.index}</span>
                    <span class="hud-disambig-pill-icon">${cand.icon || '✨'}</span>
                    <span class="hud-disambig-pill-label">${cand.name || cand.label}</span>
                  `;
                  const triggerInteract = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (window.gameLoop) {
                      window.gameLoop.handleManualInteract(cand.index);
                      audioFX.playClick();
                    }
                  };
                  pill.addEventListener('click', triggerInteract);
                  pill.addEventListener('pointerdown', (e) => e.stopPropagation());
                  disambigContainer.appendChild(pill);
                }
              });
            }
            disambigContainer.classList.remove('hidden');
          }

          if (btnContextual) {
            if (iconEl) iconEl.textContent = '🔢';
            if (labelEl) labelEl.textContent = `Choose Action (${candidates.length} nearby)`;
            if (subtextEl) subtextEl.textContent = `Press [1..${candidates.length}] or [E] for #${candidates[0].index}`;
            if (badgeEl) badgeEl.textContent = `[1-${candidates.length}]`;
            btnContextual.classList.remove('hidden');
          }

          if (disambigDrawer && disambigList) {
            if (disambigList.dataset.candidatesKey !== candidatesKey) {
              disambigList.dataset.candidatesKey = candidatesKey;
              disambigList.innerHTML = '';
              candidates.forEach((cand) => {
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'hud-disambig-row';
                row.setAttribute('aria-label', `Select [${cand.index}] ${cand.name || cand.label}`);
                row.innerHTML = `
                  <span class="hud-disambig-row-num">[${cand.index}]</span>
                  <span class="hud-disambig-row-icon">${cand.icon || '✨'}</span>
                  <span class="hud-disambig-row-text">${cand.name || cand.label}</span>
                `;
                const triggerInteract = (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (window.gameLoop) {
                    window.gameLoop.handleManualInteract(cand.index);
                    audioFX.playClick();
                  }
                };
                row.addEventListener('click', triggerInteract);
                row.addEventListener('pointerdown', (e) => e.stopPropagation());
                disambigList.appendChild(row);
              });
            }
            disambigDrawer.classList.remove('hidden');
          }
        } else {
          // STAGE 1: Passive Walkby - Show single indicator with quantity badge, hide popups
          if (disambigContainer) {
            disambigContainer.classList.add('hidden');
            disambigContainer.innerHTML = '';
            delete disambigContainer.dataset.candidatesKey;
          }
          if (disambigDrawer) {
            disambigDrawer.classList.add('hidden');
          }
          if (disambigList) {
            disambigList.innerHTML = '';
            delete disambigList.dataset.candidatesKey;
          }

          const indicatorPos = targetScreenPos || targetOrPlayerPos;
          if (tileIndicator && indicatorPos) {
            tileIndicator.style.left = `${indicatorPos.x}px`;
            tileIndicator.style.top = `${indicatorPos.y}px`;
            tileIndicator.classList.remove('hidden');
          }
          if (tileCountBadge) {
            tileCountBadge.textContent = String(candidates.length);
            tileCountBadge.classList.remove('hidden');
          }

          if (btnContextual) {
            if (iconEl) iconEl.textContent = candidates[0].icon || '✨';
            if (labelEl) labelEl.textContent = `${candidates[0].name || candidates[0].label || 'Interact'} (${candidates.length})`;
            if (subtextEl) subtextEl.textContent = 'Press [E] to choose';
            if (badgeEl) badgeEl.textContent = `[E] • ${candidates.length}`;
            btnContextual.classList.remove('hidden');
          }
        }
      } else if (interaction) {
        // SINGLE INTERACTION (BL-42)
        if (disambigContainer) {
          disambigContainer.classList.add('hidden');
          disambigContainer.innerHTML = '';
          delete disambigContainer.dataset.candidatesKey;
        }
        if (disambigDrawer) {
          disambigDrawer.classList.add('hidden');
        }
        if (disambigList) {
          disambigList.innerHTML = '';
          delete disambigList.dataset.candidatesKey;
        }
        if (tileCountBadge) {
          tileCountBadge.classList.add('hidden');
          tileCountBadge.textContent = '';
        }

        const indicatorPos = targetScreenPos || targetOrPlayerPos;
        if (tileIndicator && indicatorPos) {
          tileIndicator.style.left = `${indicatorPos.x}px`;
          tileIndicator.style.top = `${indicatorPos.y}px`;
          tileIndicator.classList.remove('hidden');
        }

        if (btnContextual) {
          if (iconEl) iconEl.textContent = interaction.icon || '✨';
          if (labelEl) labelEl.textContent = interaction.label || 'Examine';
          if (subtextEl) subtextEl.textContent = `Press [${interaction.keyHint || 'E'}]`;
          if (badgeEl) badgeEl.textContent = `[${interaction.keyHint || 'E'}]`;
          btnContextual.classList.remove('hidden');
        }
      } else {
        // NO INTERACTION AVAILABLE
        if (tileIndicator) tileIndicator.classList.add('hidden');
        if (tileCountBadge) tileCountBadge.classList.add('hidden');
        if (btnContextual) btnContextual.classList.add('hidden');
        if (disambigContainer) {
          disambigContainer.classList.add('hidden');
          disambigContainer.innerHTML = '';
          delete disambigContainer.dataset.candidatesKey;
        }
        if (disambigDrawer) {
          disambigDrawer.classList.add('hidden');
        }
        if (disambigList) {
          disambigList.innerHTML = '';
          delete disambigList.dataset.candidatesKey;
        }
      }
    },
  }
});

window.gameLoop = gameLoop;
gameLoop.start();

// Subtle In-World Tile [E] Overlay Indicator Handler (BL-42, BL-91)
const hudTileIndicator = document.getElementById('hud-tile-indicator');
if (hudTileIndicator) {
  hudTileIndicator.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.gameLoop) {
      if (typeof window.gameLoop.triggerInteract === 'function') {
        window.gameLoop.triggerInteract();
      } else {
        window.gameLoop.handleManualInteract();
      }
      audioFX.playClick();
    }
  });
  hudTileIndicator.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
}

// Discreet Side Contextual Action Button Handler (Mobile & Mouse) (BL-42, BL-91)
const btnContextualInteract = document.getElementById('hud-contextual-interact');
if (btnContextualInteract) {
  btnContextualInteract.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.gameLoop) {
      if (typeof window.gameLoop.triggerInteract === 'function') {
        window.gameLoop.triggerInteract();
      } else {
        window.gameLoop.handleManualInteract();
      }
      audioFX.playClick();
    }
  });
  btnContextualInteract.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
}

// Activity Log Modal, Live Action Feed, Toasts & Perspective UI (js/pages/maze/maze-hud-and-feed.js)
hudFeedCtrl = createMazeHudAndFeedController({
  getGameLoop: () => gameLoop,
  currentLevel,
  formatTime,
  setViewObscured,
  reportDiagnosticIssue,
});
const {
  activityModal,
  btnHudFeedPill,
  btnPerspective,
  renderActivityModalList,
  openActivityLogModal,
  closeActivityLogModal,
  toggleActivityLogModal,
  addActivityLog,
  showToast,
  updatePerspectiveButton,
} = hudFeedCtrl;
// Keyboard Shortcuts (L for Log, R for Restart, Esc for close modals, Enter for confirm restart, Space/Enter for victory advance)
window.addEventListener('keydown', (e) => {
  // If lore card is active (BL-42)
  if (hudLoreCard && !hudLoreCard.classList.contains('hidden')) {
    if (e.code === 'Escape' || e.code === 'KeyE') {
      e.preventDefault();
      closeLoreCard();
      return;
    }
  }

  // If victory modal is active (BL-55 Quick Advance with Space / Enter)
  if (victoryModal && victoryModal.classList.contains('active')) {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (btnNextLevel && btnNextLevel.style.display !== 'none') {
        audioFX.playTabClick();
        btnNextLevel.click();
        return;
      }
    }
  }

  // If inspection modal is active
  if (inspectModal && inspectModal.classList.contains('active')) {
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      closeInspectModal();
      return;
    }
  }

  // If pedestal modal is active
  if (pedestalModal && pedestalModal.classList.contains('active')) {
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      closePedestalModal();
      return;
    }
  }

  // If restart confirmation modal is active
  if (restartConfirmModal && restartConfirmModal.classList.contains('active')) {
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyT') {
      e.preventDefault();
      confirmRestart();
      return;
    } else if (e.code === 'Escape') {
      e.preventDefault();
      cancelRestart();
      return;
    }
  }

  // If inventory & journal modal is active (BL-81, BL-188)
  if (journalModal && (journalModal.classList.contains('active') || journalModal.style.display === 'flex')) {
    if (e.code === 'Escape' || e.code === 'KeyJ' || e.code === 'KeyI') {
      e.preventDefault();
      closeJournalModal();
      return;
    }
  }

  const hotkeysActive = !window.gameLoop || window.gameLoop.areHotkeysEnabled();

  if (e.code === 'KeyI' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    toggleJournalModal('inventory');
  } else if (e.code === 'KeyJ' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    toggleJournalModal('journal');
  } else if (e.code === 'KeyO' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    audioFX.playModalOpen();
    getSettingsModal().open();
  } else if (e.code === 'KeyU' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    audioFX.playModalOpen();
    getProfileModal().open();
  } else if (e.code === 'KeyH' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    btnHudCollapse?.click();
  } else if (e.code === 'KeyL' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    toggleActivityLogModal();
  } else if (e.code === 'KeyT' && hotkeysActive && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    promptRestartConfirmation();
  } else if (e.code === 'Escape') {
    cancelRestart();
    closeActivityLogModal();
    closeJournalModal();
    if (victoryModal) {
      stopVictoryConfetti();
      victoryModal.classList.remove('active');
      setViewObscured(false, 'victory_modal');
    }
  }
});

// Pause & Action Menu Controller
const pauseModalEl = document.getElementById('game-pause-modal');
const btnOpenMenu = document.getElementById('btn-open-menu');
const btnPauseClose = document.getElementById('btn-pause-close');

const gameMenu = new GameMenu({
  modalEl: pauseModalEl,
  onResume: () => {
    audioFX.playModalClose();
    setViewObscured(false, 'pause_menu');
    if (window.gameLoop && !window.gameLoop.isRunning) {
      window.gameLoop.start();
    }
  },
  onRestart: () => {
    audioFX.playClick();
    promptRestartConfirmation();
  },
  onTogglePerspective: () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.togglePerspective();
    }
  },
  onToggleFreePan: () => {
    audioFX.playClick();
    if (window.gameLoop) {
      window.gameLoop.toggleFreePan();
    }
  },
  onOpenLog: () => {
    audioFX.playModalOpen();
    openActivityLogModal();
  },
  onOpenHint: () => {
    audioFX.playModalOpen();
    if (tutorialHintCard) {
      tutorialHintCard.style.display = 'block';
      tutorialHintCard.classList.remove('minimized');
    }
  },
  onWatchWalkthrough: () => {
    audioFX.playClick();
    window.open(`test.html?mode=replay&level=${currentLevel.id}&autoplay=1`, '_blank');
  },
  onReportIssue: () => {
    audioFX.playClick();
    window.open('https://github.com/InbarRose/casual-maze-game/issues/new?template=bug_report.yml', '_blank');
  },
  onSaveProgress: () => {
    audioFX.playClick();
    handleSaveGameProgress();
  },
  onToggleSound: () => {
    const isMuted = audioFX.toggleMute();
    if (!isMuted) audioFX.playClick();
    showToast(isMuted ? 'Sound FX Muted' : 'Sound FX Enabled', 'info');
    return isMuted;
  },
  onToggleHotkeys: () => {
    if (!window.gameLoop) return true;
    const next = !window.gameLoop.areHotkeysEnabled();
    window.gameLoop.setHotkeysEnabled(next);
    audioFX.playClick();
    showToast(next ? '⌨️ Hotkeys: ON [Full]' : '⌨️ Simple Keyboard Mode [Movement & Space only]', 'info');
    return next;
  },
  onQuit: () => {
    audioFX.playClick();
    window.location.href = 'index.html';
  },
  isOtherModalOpen: () => {
    const settingsEl = document.getElementById('settings-modal');
    const profileEl = document.getElementById('profile-modal');
    const feedbackEl = document.getElementById('feedback-modal');
    const guideEl = document.getElementById('guide-modal');
    return (
      (activityModal && activityModal.classList.contains('active')) ||
      (victoryModal && victoryModal.classList.contains('active')) ||
      (restartConfirmModal && restartConfirmModal.classList.contains('active')) ||
      (inspectModal && inspectModal.classList.contains('active')) ||
      (pedestalModal && pedestalModal.classList.contains('active')) ||
      (settingsEl && settingsEl.classList.contains('active')) ||
      (profileEl && profileEl.classList.contains('active')) ||
      (feedbackEl && feedbackEl.classList.contains('active')) ||
      (guideEl && guideEl.classList.contains('active'))
    );
  },
});

function openPauseMenu() {
  if (window.gameLoop && window.gameLoop.isRunning) {
    window.gameLoop.stop();
  }
  if (window.gameLoop) {
    gameMenu.setGameLoop(window.gameLoop);
  }
  setViewObscured(true, 'pause_menu');
  gameMenu.pause({
    title: currentLevel.title || 'Labyrinth',
    timeStr: formatTime(window.gameLoop ? window.gameLoop.elapsedTime : 0),
    steps: window.gameLoop?.player?.stepsTaken || 0,
    keysHeld: window.gameLoop?.player?.inventory?.length || 0,
  });
  gameMenu.updateSoundButtonLabel(audioFX.isMuted());
  if (window.gameLoop?.renderer) {
    gameMenu.updatePerspectiveButtonLabel(window.gameLoop.renderer.perspective);
  }
}

function promptQuitConfirmation() {
  if (!window.gameLoop || ((window.gameLoop.player?.stepsTaken || 0) === 0 && (window.gameLoop.player?.inventory?.length || 0) === 0)) {
    window.location.href = 'index.html';
    return;
  }
  if (window.gameLoop && window.gameLoop.isRunning) {
    window.gameLoop.stop();
  }
  setViewObscured(true, 'pause_menu');
  gameMenu.promptQuit({
    title: currentLevel.title || 'Labyrinth',
    timeStr: formatTime(window.gameLoop ? window.gameLoop.elapsedTime : 0),
    steps: window.gameLoop?.player?.stepsTaken || 0,
    keysHeld: window.gameLoop?.player?.inventory?.length || 0,
  });
  gameMenu.updateSoundButtonLabel(audioFX.isMuted());
  if (window.gameLoop?.renderer) {
    gameMenu.updatePerspectiveButtonLabel(window.gameLoop.renderer.perspective);
  }
}

const hudBtnHub = document.getElementById('hud-btn-hub');
if (hudBtnHub) {
  hudBtnHub.addEventListener('click', (e) => {
    if (window.gameLoop && ((window.gameLoop.player?.stepsTaken || 0) > 0 || (window.gameLoop.player?.inventory?.length || 0) > 0)) {
      e.preventDefault();
      audioFX.playModalOpen();
      promptQuitConfirmation();
    }
  });
}

// Direct HUD Access: Settings, Profile & Architect's Codex (BL-115, BL-176)
const hudBtnCodex = document.getElementById('hud-btn-codex');
const hudBtnSettings = document.getElementById('hud-btn-settings');
const hudBtnProfile = document.getElementById('hud-btn-profile');
const hudProfileAvatar = document.getElementById('hud-profile-avatar');
const hudProfileName = document.getElementById('hud-profile-name');

const updateHudProfile = (profile) => {
  const p = profile || StorageManager.getPlayerProfile();
  if (hudProfileAvatar) hudProfileAvatar.textContent = p.rankIcon || '🧭';
  if (hudProfileName) hudProfileName.textContent = p.name || 'Explorer';
};
updateHudProfile();

window.addEventListener('player-profile:updated', (e) => {
  updateHudProfile(e.detail);
});

if (hudBtnCodex) {
  hudBtnCodex.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'codex_modal');
    const modal = getArchitectCodexModal();
    modal.open();
  });
}

if (hudBtnSettings) {
  hudBtnSettings.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'settings_modal');
    const modal = getSettingsModal();
    modal.open();
  });
}

if (hudBtnProfile) {
  hudBtnProfile.addEventListener('click', () => {
    audioFX.playModalOpen();
    setViewObscured(true, 'profile_modal');
    const modal = getProfileModal();
    modal.open();
  });
}

if (btnOpenMenu) {
  btnOpenMenu.addEventListener('click', () => {
    audioFX.playModalOpen();
    openPauseMenu();
  });
}

if (btnPauseClose) {
  btnPauseClose.addEventListener('click', () => {
    gameMenu.resume();
  });
}

// Button event listeners
const btnRotateLeft = document.getElementById('btn-rotate-left');
const btnRotateRight = document.getElementById('btn-rotate-right');
if (btnRotateLeft) btnRotateLeft.addEventListener('click', () => {
  audioFX.playClick();
  gameLoop.rotateLeft();
});
if (btnRotateRight) btnRotateRight.addEventListener('click', () => {
  audioFX.playClick();
  gameLoop.rotateRight();
});

btnFreePan?.addEventListener('click', () => {
  audioFX.playClick();
  gameLoop.toggleFreePan();
});
btnRestart?.addEventListener('click', () => {
  audioFX.playClick();
  promptRestartConfirmation();
});
btnReplay.addEventListener('click', () => {
  audioFX.playClick();
  stopVictoryConfetti();
  lastRenderedKeyIds = '';
  const vDrawer = document.getElementById('victory-more-drawer');
  const vMore = document.getElementById('btn-vic-more');
  if (vDrawer) vDrawer.style.display = 'none';
  if (vMore) {
    vMore.classList.remove('active');
    vMore.innerHTML = '<span>More</span> <span id="vic-more-chevron">▾</span>';
  }
  victoryModal.classList.remove('active');
  setViewObscured(false, 'victory_modal');
  gameLoop.restartLevel();
});
btnDownloadLog.addEventListener('click', () => {
  const fn = gameLoop.downloadDebugLog();
  showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
});
document.getElementById('btn-vic-watch-replay')?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    const replay = window.gameLoop.getReplayPayload();
    sessionStorage.setItem('casual_maze_last_replay', JSON.stringify(replay));
    window.open('test.html?mode=replay&source=last_run&autoplay=1', '_blank');
  }
});
document.getElementById('btn-vic-report-issue')?.addEventListener('click', reportDiagnosticIssue);

// Streamlined Victory Screen "More" Drawer & Quick Action Icons (BL-109, ADR-0021)
const btnVicMore = document.getElementById('btn-vic-more');
const victoryMoreDrawer = document.getElementById('victory-more-drawer');

btnVicMore?.addEventListener('click', () => {
  audioFX.playClick();
  if (!victoryMoreDrawer) return;
  const isHidden = victoryMoreDrawer.style.display === 'none';
  victoryMoreDrawer.style.display = isHidden ? 'block' : 'none';
  btnVicMore.classList.toggle('active', isHidden);
  btnVicMore.innerHTML = isHidden
    ? '<span>Less</span> <span id="vic-more-chevron">▴</span>'
    : '<span>More</span> <span id="vic-more-chevron">▾</span>';
});

document.getElementById('btn-vic-quick-retry')?.addEventListener('click', () => {
  btnReplay?.click();
});

document.getElementById('btn-vic-quick-watch')?.addEventListener('click', () => {
  document.getElementById('btn-vic-watch-replay')?.click();
});

document.getElementById('btn-vic-quick-report')?.addEventListener('click', () => {
  document.getElementById('btn-vic-report-issue')?.click();
});

const handleSaveGameProgress = () => {
  const filename = StorageManager.downloadSaveFile();
  showToast(`📥 Saved backup ${filename} to Downloads folder!`, 'success');
};

document.getElementById('btn-hud-save-progress')?.addEventListener('click', handleSaveGameProgress);
document.getElementById('btn-save-progress')?.addEventListener('click', handleSaveGameProgress);

// Register UI Overlays with OverlayManager (BL-117, ADR-0029)
const firmTopBarEl = document.getElementById('firm-top-bar');
const minimapContainerEl = document.getElementById('minimap-container');
const activityFeedElement = document.getElementById('game-activity-feed');
const virtualControlsElement = document.getElementById('virtual-controls');
const tutorialHintCardEl = document.getElementById('tutorial-hint-card');

if (firmTopBarEl) overlayManager.register('topBar', firmTopBarEl, { category: OVERLAY_CATEGORIES.BAR, priority: OVERLAY_PRIORITIES.TOP_BAR });
if (minimapContainerEl) overlayManager.register('minimap', minimapContainerEl, { category: OVERLAY_CATEGORIES.FLOATING, priority: OVERLAY_PRIORITIES.MINIMAP });
if (activityFeedElement) overlayManager.register('activityFeed', activityFeedElement, { category: OVERLAY_CATEGORIES.FLOATING, priority: OVERLAY_PRIORITIES.ACTIVITY_FEED });
if (virtualControlsElement) overlayManager.register('virtualControls', virtualControlsElement, { category: OVERLAY_CATEGORIES.FLOATING, priority: OVERLAY_PRIORITIES.VIRTUAL_CONTROLS });
if (tutorialHintCardEl) overlayManager.register('tutorialHint', tutorialHintCardEl, { category: OVERLAY_CATEGORIES.FLOATING, priority: OVERLAY_PRIORITIES.TUTORIAL_HINT });

// Dynamic Size Detection & Drag-to-Scroll on Top Bar and Pause Menu (BL-123, ADR-0033)
if (firmTopBarEl) {
  new DynamicMenuController(firmTopBarEl, {
    axis: 'x',
    enablePaging: true,
    enableDragScroll: true,
  });
}

const pauseModalBodyEl = document.querySelector('#game-pause-modal .modal-body');
if (pauseModalBodyEl) {
  new DynamicMenuController(pauseModalBodyEl, {
    axis: 'y',
    enablePaging: false,
    enableDragScroll: true,
  });
}

const mobileMoreActionsEl = document.querySelector('.mobile-more-actions');
if (mobileMoreActionsEl) {
  new DragScroller(mobileMoreActionsEl, {
    axis: 'y',
    dragThreshold: 6,
  });
}

// Virtual Controls, Draggables, HUD Collapse, Dropdowns, Zoom & Touch Mode (js/pages/maze/maze-controls.js)
const { btnHudCollapse } = initMazeControls({
  getGameLoop: () => gameLoop,
  addActivityLog,
  showToast,
  updatePerspectiveButton,
  btnPerspective,
});
// Global Hotkeys for HUD, Minimap, Activity Feed & Architect Codex (BL-92, BL-97, BL-117, BL-176)
window.addEventListener('keydown', (e) => {
  // Don't intercept when focusing input fields
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
  if (e.key === 'j' || e.key === 'J') {
    const btnCodex = document.getElementById('hud-btn-codex');
    if (btnCodex) {
      e.preventDefault();
      btnCodex.click();
    }
  } else if (e.key === 'h' || e.key === 'H') {
    if (btnHudCollapse) {
      e.preventDefault();
      btnHudCollapse.click();
    }
  } else if (e.key === 'f' || e.key === 'F') {
    if (btnHudFeedPill) {
      e.preventDefault();
      btnHudFeedPill.click();
    }
  } else if (e.key === 'm' || e.key === 'M') {
    const btnTopbarMinimap = document.getElementById('btn-topbar-minimap');
    if (btnTopbarMinimap) {
      e.preventDefault();
      btnTopbarMinimap.click();
    }
  }
});

// Viewport Resize Conflict Detection (BL-117, ADR-0029)
window.addEventListener('resize', () => {
  overlayManager.detectAndResolveConflicts();
});

// Attach audio FX listeners to all interactive buttons and links
audioFX.attachToInteractiveElements(document);
