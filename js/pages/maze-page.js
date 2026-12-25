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

// Inspection Dialog Elements & Logic
const inspectModal = document.getElementById('inspect-modal');
const inspectIconEl = document.getElementById('inspect-icon');
const inspectTitleEl = document.getElementById('inspect-title');
const inspectMetaEl = document.getElementById('inspect-meta');
const inspectTextEl = document.getElementById('inspect-text');
const inspectResponseEl = document.getElementById('inspect-response');
const btnCloseInspect = document.getElementById('btn-close-inspect');

function openInspectModal(data) {
  if (!inspectModal) return;
  const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩' };
  if (inspectIconEl) inspectIconEl.textContent = iconMap[data.decorType] || '🖼️';
  if (inspectTitleEl) inspectTitleEl.textContent = data.title || 'Wall Observation';
  if (inspectMetaEl) inspectMetaEl.textContent = `Facing ${data.facing || 'wall'} • ${data.author || 'Artisan'}`;
  if (inspectTextEl) inspectTextEl.textContent = data.text || '';
  if (inspectResponseEl) inspectResponseEl.textContent = data.response ? `"${data.response}"` : '';
  inspectModal.classList.add('active');
  setViewObscured(true, 'inspect_modal');
}

function closeInspectModal() {
  if (inspectModal) {
    inspectModal.classList.remove('active');
    setViewObscured(false, 'inspect_modal');
  }
}

if (btnCloseInspect) btnCloseInspect.addEventListener('click', closeInspectModal);

// Lore / Note Inspection Side Card Logic (BL-42)
const hudLoreCard = document.getElementById('hud-lore-card');
const hudLoreIcon = document.getElementById('hud-lore-icon');
const hudLoreTitle = document.getElementById('hud-lore-title');
const hudLoreAuthor = document.getElementById('hud-lore-author');
const hudLoreBody = document.getElementById('hud-lore-body');
const hudLoreResponse = document.getElementById('hud-lore-response');
const btnCloseLore = document.getElementById('hud-lore-close');
let loreCardOpenedAtSteps = -1;

function openLoreCard(data) {
  if (!hudLoreCard) return;
  const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩', signpost: '📜' };
  if (hudLoreIcon) hudLoreIcon.textContent = iconMap[data.decorType] || '📜';
  if (hudLoreTitle) hudLoreTitle.textContent = data.title || 'Observation';
  if (hudLoreAuthor) {
    if (data.author) {
      hudLoreAuthor.textContent = `— ${data.author}${data.facing ? ' (Facing ' + data.facing + ')' : ''}`;
      hudLoreAuthor.style.display = 'block';
    } else if (data.facing) {
      hudLoreAuthor.textContent = `Facing ${data.facing}`;
      hudLoreAuthor.style.display = 'block';
    } else {
      hudLoreAuthor.style.display = 'none';
    }
  }
  if (hudLoreBody) hudLoreBody.textContent = data.text || data.message || '';
  if (hudLoreResponse) {
    if (data.response) {
      hudLoreResponse.textContent = `"${data.response}"`;
      hudLoreResponse.style.display = 'block';
    } else {
      hudLoreResponse.style.display = 'none';
    }
  }
  loreCardOpenedAtSteps = window.gameLoop ? (window.gameLoop.steps ?? window.gameLoop.player?.stepsTaken ?? 0) : 0;
  hudLoreCard.classList.remove('hidden');
}

function closeLoreCard() {
  if (hudLoreCard) {
    hudLoreCard.classList.add('hidden');
  }
}

if (btnCloseLore) btnCloseLore.addEventListener('click', closeLoreCard);

// Level Lore Journal & Inventory Modal Controller (BL-81, BL-188)
const hudJournalBtn = document.getElementById('hud-journal-btn');
const hudJournalCount = document.getElementById('hud-journal-count');
const journalModal = document.getElementById('journal-modal');
const journalEntriesList = document.getElementById('journal-entries-list');
const journalTotalCount = document.getElementById('journal-total-count');
const journalNavCount = document.getElementById('journal-nav-count');
const journalReaderEmpty = document.getElementById('journal-reader-empty');
const journalReaderContent = document.getElementById('journal-reader-content');
const journalReaderIcon = document.getElementById('journal-reader-icon');
const journalReaderTitle = document.getElementById('journal-reader-title');
const journalReaderAuthor = document.getElementById('journal-reader-author');
const journalReaderBody = document.getElementById('journal-reader-body');
const journalReaderResponse = document.getElementById('journal-reader-response');
const journalReaderDiscoveredMeta = document.getElementById('journal-reader-discovered-meta');
const btnCloseJournal = document.getElementById('btn-close-journal');
const btnDoneJournal = document.getElementById('btn-done-journal');
let selectedJournalIndex = -1;
let activeInventoryModalTab = 'journal';

function updateJournalBadge() {
  const entries = window.gameLoop ? window.gameLoop.getJournalEntries() : [];
  if (hudJournalCount) hudJournalCount.textContent = entries.length;
  if (journalTotalCount) journalTotalCount.textContent = entries.length;
  if (journalNavCount) journalNavCount.textContent = entries.length;
}

function switchInventoryModalTab(tabName) {
  activeInventoryModalTab = tabName;
  const tabBtns = document.querySelectorAll('.journal-tab-btn');
  tabBtns.forEach(btn => {
    const isCurrent = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isCurrent);
    if (isCurrent) {
      btn.style.background = 'rgba(56, 189, 248, 0.2)';
      btn.style.color = '#38bdf8';
      btn.style.borderColor = 'rgba(56, 189, 248, 0.4)';
    } else {
      btn.style.background = 'rgba(255, 255, 255, 0.06)';
      btn.style.color = 'var(--text, #f8fafc)';
      btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
    }
  });

  const paneInv = document.getElementById('journal-tab-pane-inventory');
  const paneJrn = document.getElementById('journal-tab-pane-journal');
  const paneRel = document.getElementById('journal-tab-pane-relics');
  const modalIcon = document.getElementById('journal-modal-main-icon');
  const modalTitle = document.getElementById('journal-modal-title');
  const modalSubtitle = document.getElementById('journal-modal-subtitle');

  if (paneInv) paneInv.style.display = tabName === 'inventory' ? 'flex' : 'none';
  if (paneJrn) paneJrn.style.display = tabName === 'journal' ? 'grid' : 'none';
  if (paneRel) paneRel.style.display = tabName === 'relics' ? 'flex' : 'none';

  if (tabName === 'inventory') {
    if (modalIcon) modalIcon.textContent = '🎒';
    if (modalTitle) modalTitle.textContent = 'Explorer Inventory';
    if (modalSubtitle) modalSubtitle.textContent = 'Active Keys & Carried Gear';
    renderInventoryModalPane();
  } else if (tabName === 'journal') {
    if (modalIcon) modalIcon.textContent = '📖';
    if (modalTitle) modalTitle.textContent = "Architect's Journal";
    if (modalSubtitle) modalSubtitle.textContent = 'Notes & Inscriptions Collected';
    renderJournalModal();
  } else if (tabName === 'relics') {
    if (modalIcon) modalIcon.textContent = '👑';
    if (modalTitle) modalTitle.textContent = 'Relics & Story Codex';
    if (modalSubtitle) modalSubtitle.textContent = 'Ancient Relics & Chapter Trophies';
    renderRelicsModalPane();
  }
}

function renderInventoryModalPane() {
  const activeKeysContainer = document.getElementById('inventory-modal-active-keys');
  const carriedContainer = document.getElementById('inventory-modal-carried-items');
  const archivedContainer = document.getElementById('inventory-modal-archived-items');
  const archiveSection = document.getElementById('inventory-modal-archive-section');
  if (!activeKeysContainer) return;

  const player = window.gameLoop?.player;
  const allInv = player?.inventory || [];
  const carried = player?.carriedItems || [];
  const riddleItem = player?.carriedRiddleItem;
  const levelEntities = currentLevel?.entities || [];

  // Active keys matching current level
  const activeKeys = allInv
    .filter(id => levelEntities.some(e => e.id === id && e.type === 'key'))
    .map(id => levelEntities.find(e => e.id === id) || { id, name: 'Key', color: '#fbbf24' });

  // Inactive keys from other levels/chapters
  const archivedKeyIds = allInv.filter(id => !levelEntities.some(e => e.id === id && e.type === 'key'));

  activeKeysContainer.innerHTML = '';
  if (activeKeys.length > 0) {
    activeKeys.forEach(key => {
      const shapeInfo = getKeyColorblindShape(key.color || key.name || key.id);
      const badge = document.createElement('div');
      badge.style.display = 'flex';
      badge.style.alignItems = 'center';
      badge.style.gap = '0.5rem';
      badge.style.background = 'rgba(255, 255, 255, 0.05)';
      badge.style.border = `1px solid ${key.color || '#fbbf24'}`;
      badge.style.borderRadius = '6px';
      badge.style.padding = '0.5rem 0.8rem';
      badge.innerHTML = `
        <span style="font-size: 1.25rem;">🔑</span>
        <div>
          <div style="font-weight: 700; font-size: 0.85rem; color: ${key.color || '#fbbf24'};">${key.name || 'Labyrinth Key'}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${shapeInfo.symbol} ${shapeInfo.label} Glyph • Active</div>
        </div>
      `;
      activeKeysContainer.appendChild(badge);
    });
  } else {
    activeKeysContainer.innerHTML = '<span class="journal-empty-state" style="padding: 0.4rem 0;">No active keys held for this chamber.</span>';
  }

  // Carried tools
  carriedContainer.innerHTML = '';
  const allCarried = [...carried];
  if (riddleItem) allCarried.push(riddleItem);

  if (allCarried.length > 0) {
    allCarried.forEach(item => {
      const badge = document.createElement('div');
      badge.style.display = 'flex';
      badge.style.alignItems = 'center';
      badge.style.gap = '0.5rem';
      badge.style.background = 'rgba(255, 255, 255, 0.05)';
      badge.style.border = '1px solid rgba(249, 115, 22, 0.4)';
      badge.style.borderRadius = '6px';
      badge.style.padding = '0.5rem 0.8rem';
      const icon = item.symbol || (item.itemType === 'torch' ? '🔥' : '👑');
      badge.innerHTML = `
        <span style="font-size: 1.25rem;">${icon}</span>
        <div>
          <div style="font-weight: 700; font-size: 0.85rem; color: #f97316;">${item.name || 'Utility Gear'}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">Ready to use</div>
        </div>
      `;
      carriedContainer.appendChild(badge);
    });
  } else {
    carriedContainer.innerHTML = '<span class="journal-empty-state" style="padding: 0.4rem 0;">No utility tools currently carried.</span>';
  }

  // Archived keys
  if (archivedContainer && archiveSection) {
    if (archivedKeyIds.length > 0) {
      archiveSection.style.display = 'block';
      archivedContainer.innerHTML = '';
      archivedKeyIds.forEach(id => {
        const pill = document.createElement('span');
        pill.style.background = 'rgba(255, 255, 255, 0.04)';
        pill.style.border = '1px solid rgba(255, 255, 255, 0.1)';
        pill.style.borderRadius = '4px';
        pill.style.padding = '0.2rem 0.5rem';
        pill.textContent = `🗝️ ${id} (Inactive)`;
        archivedContainer.appendChild(pill);
      });
    } else {
      archiveSection.style.display = 'none';
    }
  }
}

function renderRelicsModalPane() {
  const listEl = document.getElementById('inventory-modal-relics-list');
  if (!listEl) return;
  const player = window.gameLoop?.player;
  const carriedRiddle = player?.carriedRiddleItem;
  listEl.innerHTML = '';

  if (carriedRiddle) {
    const card = document.createElement('div');
    card.style.background = 'rgba(251, 191, 36, 0.08)';
    card.style.border = '1px solid rgba(251, 191, 36, 0.35)';
    card.style.borderRadius = '8px';
    card.style.padding = '0.85rem';
    card.style.display = 'flex';
    card.style.alignItems = 'center';
    card.style.gap = '0.75rem';
    card.innerHTML = `
      <span style="font-size: 1.8rem;">${carriedRiddle.symbol || '🦅'}</span>
      <div>
        <div style="font-weight: 700; font-size: 0.9rem; color: #fbbf24;">${carriedRiddle.name || 'Riddle Relic'}</div>
        <div style="font-size: 0.75rem; color: var(--text-muted);">Offering for Chamber Pedestal</div>
      </div>
    `;
    listEl.appendChild(card);
  } else {
    listEl.innerHTML = '<div class="journal-empty-state" style="grid-column: 1 / -1; padding: 2rem 1rem;">No ancient relics or story trophies in possession yet.</div>';
  }
}

function renderJournalModal() {
  if (!journalEntriesList) return;
  const entries = window.gameLoop ? window.gameLoop.getJournalEntries() : [];
  updateJournalBadge();
  journalEntriesList.innerHTML = '';

  if (entries.length === 0) {
    journalEntriesList.innerHTML = '<div class="journal-empty-state">No architect notes or inscriptions discovered yet in this level.</div>';
    if (journalReaderEmpty) journalReaderEmpty.style.display = 'block';
    if (journalReaderContent) journalReaderContent.classList.add('hidden');
    selectedJournalIndex = -1;
    return;
  }

  entries.forEach((entry, idx) => {
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = `journal-entry-item ${idx === selectedJournalIndex ? 'active' : ''}`;
    const icon = entry.decorType === 'note' ? '📝' : (entry.decorType === 'painting' ? '🖼️' : (entry.decorType === 'fresco' ? '🏛️' : '📜'));
    itemBtn.innerHTML = `
      <span class="journal-entry-icon">${icon}</span>
      <div class="journal-entry-info">
        <span class="journal-entry-title">${entry.title || "Architect's Note"}</span>
        <span class="journal-entry-sub">— ${entry.author || 'The Architect'}</span>
      </div>
    `;
    itemBtn.addEventListener('click', () => {
      selectedJournalIndex = idx;
      displayJournalEntry(entry);
      renderJournalModal();
      audioFX.playClick();
    });
    journalEntriesList.appendChild(itemBtn);
  });

  if (selectedJournalIndex >= 0 && entries[selectedJournalIndex]) {
    displayJournalEntry(entries[selectedJournalIndex]);
  } else if (entries.length > 0) {
    selectedJournalIndex = 0;
    displayJournalEntry(entries[0]);
    const first = journalEntriesList.querySelector('.journal-entry-item');
    if (first) first.classList.add('active');
  }
}

function displayJournalEntry(entry) {
  if (!journalReaderContent) return;
  if (journalReaderEmpty) journalReaderEmpty.style.display = 'none';
  journalReaderContent.classList.remove('hidden');

  const iconMap = { note: '📝', painting: '🖼️', fresco: '🏛️', carving: '🗿', tapestry: '🚩', signpost: '📜' };
  if (journalReaderIcon) journalReaderIcon.textContent = iconMap[entry.decorType] || '📜';
  if (journalReaderTitle) journalReaderTitle.textContent = entry.title || 'Observation';
  if (journalReaderAuthor) {
    journalReaderAuthor.textContent = `— ${entry.author || 'The Architect'}${entry.facing ? ` (Facing ${entry.facing})` : ''}`;
  }
  if (journalReaderBody) journalReaderBody.textContent = entry.text || entry.message || '';
  if (journalReaderResponse) {
    if (entry.response) {
      journalReaderResponse.textContent = `"${entry.response}"`;
      journalReaderResponse.classList.remove('hidden');
    } else {
      journalReaderResponse.classList.add('hidden');
    }
  }
  if (journalReaderDiscoveredMeta) {
    journalReaderDiscoveredMeta.textContent = `Discovered at step ${entry.discoveredAtSteps ?? 0} • ${formatTime(entry.discoveredAtTime ?? 0)}`;
  }
}

function openInventoryModal(defaultTab = 'inventory') {
  if (!journalModal) return;
  audioFX.playModalOpen();
  updateJournalBadge();
  switchInventoryModalTab(defaultTab);
  journalModal.style.display = 'flex';
  journalModal.classList.add('active');
  setViewObscured(true, 'journal_modal');
}

function openJournalModal() {
  openInventoryModal('journal');
}

function closeJournalModal() {
  if (!journalModal) return;
  audioFX.playModalClose();
  journalModal.style.display = 'none';
  journalModal.classList.remove('active');
  setViewObscured(false, 'journal_modal');
}

function toggleJournalModal(defaultTab = 'journal') {
  if (journalModal && (journalModal.classList.contains('active') || journalModal.style.display === 'flex')) {
    closeJournalModal();
  } else {
    openInventoryModal(defaultTab);
  }
}

document.querySelectorAll('.journal-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    switchInventoryModalTab(tab);
    audioFX.playTabClick();
  });
});

if (inventoryCardEl) {
  inventoryCardEl.addEventListener('click', () => openInventoryModal('inventory'));
  inventoryCardEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openInventoryModal('inventory');
    }
  });
}

const hudJournalPillEl = document.getElementById('hud-journal-pill');
if (hudJournalPillEl) {
  hudJournalPillEl.addEventListener('click', (e) => {
    e.stopPropagation();
    openInventoryModal('journal');
  });
}

if (hudJournalBtn) hudJournalBtn.addEventListener('click', toggleJournalModal);
if (btnCloseJournal) btnCloseJournal.addEventListener('click', closeJournalModal);
if (btnDoneJournal) btnDoneJournal.addEventListener('click', closeJournalModal);
if (journalModal) {
  journalModal.addEventListener('click', (e) => {
    if (e.target === journalModal) closeJournalModal();
  });
}

globalEvents.on('journal:entry_added', () => {
  updateJournalBadge();
  if (journalModal && journalModal.classList.contains('active')) {
    renderJournalModal();
  }
});

// Pedestal Riddle Dialog Elements & Logic
const pedestalModal = document.getElementById('pedestal-modal');
const pedestalModalTitle = document.getElementById('pedestal-modal-title');
const pedestalModalStatus = document.getElementById('pedestal-modal-status');
const pedestalModalHint = document.getElementById('pedestal-modal-hint');
const btnClosePedestal = document.getElementById('btn-pedestal-close');

function openPedestalModal(data) {
  if (!pedestalModal) return;
  if (pedestalModalTitle) pedestalModalTitle.textContent = data.pedestalName || 'Ancient Pedestal';
  if (pedestalModalHint) pedestalModalHint.textContent = `"${data.riddleHint || 'A quiet plinth awaiting a relic.'}"`;
  if (pedestalModalStatus) {
    if (data.socketedItem) {
      pedestalModalStatus.textContent = `Holding: ${data.socketedItem.symbol || ''} ${data.socketedItem.name || 'Relic'}`;
    } else {
      pedestalModalStatus.textContent = 'Empty socket awaiting an offering';
    }
  }
  pedestalModal.classList.add('active');
  setViewObscured(true, 'pedestal_modal');
}

function closePedestalModal() {
  if (pedestalModal) {
    pedestalModal.classList.remove('active');
    setViewObscured(false, 'pedestal_modal');
  }
}

if (btnClosePedestal) btnClosePedestal.addEventListener('click', closePedestalModal);

// Restart Confirmation Dialog Elements & Logic
const restartConfirmModal = document.getElementById('restart-confirm-modal');
const btnConfirmRestart = document.getElementById('btn-confirm-restart');
const btnCancelRestart = document.getElementById('btn-cancel-restart');

function promptRestartConfirmation() {
  if (restartConfirmModal) {
    restartConfirmModal.classList.add('active');
    setViewObscured(true, 'restart_modal');
  }
}

function cancelRestart() {
  if (restartConfirmModal) {
    restartConfirmModal.classList.remove('active');
    setViewObscured(false, 'restart_modal');
  }
}

function confirmRestart() {
  cancelRestart();
  lastRenderedKeyIds = '';
  if (window.gameLoop) {
    window.gameLoop.restartLevel();
  }
  showToast('Level restarted!', 'info');
}

if (btnConfirmRestart) btnConfirmRestart.addEventListener('click', confirmRestart);
if (btnCancelRestart) btnCancelRestart.addEventListener('click', cancelRestart);

// Diagnostic Bug Bundle Exporter & GitHub Routing (BL-34)
function reportDiagnosticIssue() {
  audioFX.playClick();
  const bundle = StorageManager.exportDiagnosticBugBundle({
    levelId: currentLevel?.id,
    levelTitle: currentLevel?.title,
    mode: isCustomMode ? 'custom' : (isStoryMode ? 'story' : (isTutorial ? 'tutorial' : 'campaign')),
    history: typeof gameActivityHistory !== 'undefined' ? gameActivityHistory.slice(0, 15) : [],
  });
  if (bundle && bundle.githubIssueUrl) {
    window.open(bundle.githubIssueUrl, '_blank');
    showToast('Bug diagnostics generated for GitHub report!', 'info');
  } else {
    window.open('https://github.com/InbarRose/casual-maze-game/issues/new?template=bug_report.yml', '_blank');
  }
}

// Prestige Victory Confetti Particle Cannon (BL-38)
let confettiAnimId = null;
function launchVictoryConfetti() {
  const canvas = document.getElementById('victory-confetti-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#eab308'];
  const particles = [];
  const particleCount = 70;

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: width * 0.5 + (Math.random() - 0.5) * 120,
      y: height * 0.42,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 11 - 5,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      gravity: 0.28,
      wobble: Math.random() * 10,
      wobbleSpeed: Math.random() * 0.1 + 0.05,
      opacity: 1,
    });
  }

  if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
  const startTime = performance.now();

  function updateConfetti(now) {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, width, height);

    let activeCount = 0;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.98;
      p.rotation += p.rotSpeed;
      p.wobble += p.wobbleSpeed;

      if (elapsed > 1800) {
        p.opacity = Math.max(0, p.opacity - 0.02);
      }

      if (p.opacity > 0 && p.y < height + 60) {
        activeCount++;
        ctx.save();
        ctx.translate(p.x + Math.sin(p.wobble) * 3, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    if (activeCount > 0 && elapsed < 3500) {
      confettiAnimId = requestAnimationFrame(updateConfetti);
    } else {
      ctx.clearRect(0, 0, width, height);
      confettiAnimId = null;
    }
  }

  confettiAnimId = requestAnimationFrame(updateConfetti);
}

function stopVictoryConfetti() {
  if (confettiAnimId) {
    cancelAnimationFrame(confettiAnimId);
    confettiAnimId = null;
  }
  const canvas = document.getElementById('victory-confetti-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// Initialize Game Loop
const gameLoop = new GameLoop({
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
      if (typeof closeLoreCard === 'function' && loreCardOpenedAtSteps >= 0 && state.steps !== loreCardOpenedAtSteps) {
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

// Activity Log & Telemetry Modal Elements
const activityModal = document.getElementById('activity-log-modal');
const activityModalList = document.getElementById('activity-modal-list');
const btnActivityLog = document.getElementById('btn-activity-log');
const btnQuickDownloadLog = document.getElementById('btn-quick-download-log');
const btnCloseLogModal = document.getElementById('btn-close-log-modal');
const btnModalDismissLog = document.getElementById('btn-modal-dismiss-log');
const btnModalDownloadLog = document.getElementById('btn-modal-download-log');
const btnModalCopyLog = document.getElementById('btn-modal-copy-log');
const logModalLevelName = document.getElementById('log-modal-level-name');
const logModalTime = document.getElementById('log-modal-time');
const logModalSteps = document.getElementById('log-modal-steps');
const logModalKeys = document.getElementById('log-modal-keys');
const logCountAll = document.getElementById('log-count-all');
const filterButtons = document.querySelectorAll('.activity-filter-bar .filter-btn');

let currentLogFilter = 'all';
const gameActivityHistory = [];

function renderActivityModalList() {
  if (!activityModalList) return;
  activityModalList.innerHTML = '';

  const filtered = gameActivityHistory.filter(item => {
    if (currentLogFilter === 'all') return true;
    if (currentLogFilter === 'lore') return item.category === 'lore';
    if (currentLogFilter === 'key-door') return item.category === 'key' || item.category === 'door' || item.category === 'item';
    if (currentLogFilter === 'lever') return item.category === 'lever' || item.category === 'mech';
    if (currentLogFilter === 'warning') return item.category === 'warning';
    return true;
  });

  if (filtered.length === 0) {
    activityModalList.innerHTML = '<div class="activity-empty-state">No matching events in log.</div>';
    return;
  }

  for (const entry of filtered) {
    const row = document.createElement('div');
    row.className = `log-entry-row ${entry.category || 'info'}`;
    row.innerHTML = `
      <span class="log-time">${entry.timeStr}</span>
      <span style="font-size: 1rem; line-height: 1;">${entry.icon}</span>
      <div style="flex: 1;">${entry.message}</div>
    `;
    activityModalList.appendChild(row);
  }
}

function openActivityLogModal() {
  if (!activityModal) return;
  if (logModalLevelName) logModalLevelName.textContent = currentLevel.title || 'Labyrinth';
  if (logModalTime && window.gameLoop) logModalTime.textContent = formatTime(window.gameLoop.elapsedTime);
  if (logModalSteps && window.gameLoop) logModalSteps.textContent = window.gameLoop.player.stepsTaken;
  if (logModalKeys && window.gameLoop) logModalKeys.textContent = window.gameLoop.player.inventory.length;
  if (logCountAll) logCountAll.textContent = gameActivityHistory.length;

  renderActivityModalList();
  activityModal.classList.add('active');
  setViewObscured(true, 'activity_modal');
}

function closeActivityLogModal() {
  if (activityModal) {
    activityModal.classList.remove('active');
    setViewObscured(false, 'activity_modal');
  }
}

function toggleActivityLogModal() {
  if (activityModal && activityModal.classList.contains('active')) {
    closeActivityLogModal();
  } else {
    openActivityLogModal();
  }
}

// Filter Buttons
filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentLogFilter = btn.dataset.filter || 'all';
    renderActivityModalList();
  });
});

if (btnActivityLog) btnActivityLog.addEventListener('click', toggleActivityLogModal);
if (btnCloseLogModal) btnCloseLogModal.addEventListener('click', closeActivityLogModal);
if (btnModalDismissLog) btnModalDismissLog.addEventListener('click', closeActivityLogModal);

if (btnQuickDownloadLog) {
  btnQuickDownloadLog.addEventListener('click', () => {
    const fn = gameLoop.downloadDebugLog();
    showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
  });
}

if (btnModalDownloadLog) {
  btnModalDownloadLog.addEventListener('click', () => {
    const fn = gameLoop.downloadDebugLog();
    showToast(`📥 Saved debug log ${fn || ''} to Downloads!`, 'success');
  });
}

if (btnModalCopyLog) {
  btnModalCopyLog.addEventListener('click', async () => {
    try {
      const json = gameLoop.getDebugLogJSON();
      await navigator.clipboard.writeText(json);
      showToast('Debug log JSON copied to clipboard!', 'success');
    } catch (err) {
      showToast('Failed to copy to clipboard', 'error');
    }
  });
}

document.getElementById('btn-modal-watch-replay')?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    const replay = window.gameLoop.getReplayPayload();
    sessionStorage.setItem('casual_maze_last_replay', JSON.stringify(replay));
    window.open('test.html?mode=replay&source=last_run&autoplay=1', '_blank');
  }
});

document.getElementById('btn-modal-report-issue')?.addEventListener('click', reportDiagnosticIssue);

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

// Mobile Virtual Controls Binding & Auto-Repeat
function bindVirtualButton(btnId, keyCode) {
  const btn = document.getElementById(btnId);
  if (!btn) return;

  let repeatTimer = null;
  let initialTimer = null;

  const clearTimers = () => {
    if (initialTimer) { clearTimeout(initialTimer); initialTimer = null; }
    if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
  };

  const triggerDown = (e) => {
    if (e && e.cancelable) e.preventDefault();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: keyCode, bubbles: true }));

    clearTimers();

    // Directional movement auto-repeats on continuous touch/hold
    if (keyCode.startsWith('Arrow')) {
      initialTimer = setTimeout(() => {
        repeatTimer = setInterval(() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: keyCode, bubbles: true }));
        }, 115);
      }, 220);
    }
  };

  const triggerUp = (e) => {
    if (e && e.cancelable) e.preventDefault();
    clearTimers();
    window.dispatchEvent(new KeyboardEvent('keyup', { code: keyCode, bubbles: true }));
  };

  btn.addEventListener('touchstart', triggerDown, { passive: false });
  btn.addEventListener('touchend', triggerUp, { passive: false });
  btn.addEventListener('touchcancel', triggerUp, { passive: false });
  btn.addEventListener('mousedown', triggerDown);
  btn.addEventListener('mouseup', triggerUp);
  btn.addEventListener('mouseleave', triggerUp);
}

bindVirtualButton('vbtn-up', 'ArrowUp');
bindVirtualButton('vbtn-down', 'ArrowDown');
bindVirtualButton('vbtn-left', 'ArrowLeft');
bindVirtualButton('vbtn-right', 'ArrowRight');
bindVirtualButton('vbtn-act', 'KeyE');
bindVirtualButton('vbtn-rot-l', 'KeyQ');
bindVirtualButton('vbtn-rot-r', 'KeyC');

// Mobile More Controls Drawer Wiring (BL-122)
const mobileMoreDrawer = document.getElementById('mobile-more-drawer');
const btnVMore = document.getElementById('vbtn-more');
const btnCloseMobileMore = document.getElementById('btn-close-mobile-more');

function toggleMobileMore(show) {
  if (!mobileMoreDrawer) return;
  const shouldShow = typeof show === 'boolean' ? show : mobileMoreDrawer.classList.contains('hidden');
  mobileMoreDrawer.classList.toggle('hidden', !shouldShow);
}

if (btnVMore) {
  btnVMore.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    audioFX.playClick();
    toggleMobileMore();
  });
}

if (btnCloseMobileMore) {
  btnCloseMobileMore.addEventListener('click', (e) => {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    audioFX.playClick();
    toggleMobileMore(false);
  });
}

document.getElementById('mbtn-zoom-out')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  audioFX.playClick();
  gameLoop?.zoomOut();
});
document.getElementById('mbtn-zoom-reset')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  audioFX.playClick();
  gameLoop?.resetZoom();
});
document.getElementById('mbtn-zoom-in')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  audioFX.playClick();
  gameLoop?.zoomIn();
});
document.getElementById('mbtn-minimap')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('btn-topbar-minimap')?.click();
});
document.getElementById('mbtn-feed')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('btn-hud-feed-pill')?.click();
});
document.getElementById('mbtn-touch-mode')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('btn-touch-mode-toggle')?.click();
});
document.getElementById('mbtn-minimal-view')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('btn-hud-collapse')?.click();
});
document.getElementById('mbtn-journal')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('hud-journal-btn')?.click();
});
document.getElementById('mbtn-pause')?.addEventListener('click', (e) => {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  document.getElementById('btn-open-menu')?.click();
});

document.addEventListener('click', (e) => {
  if (mobileMoreDrawer && !mobileMoreDrawer.classList.contains('hidden')) {
    if (!e.target?.closest?.('#mobile-more-drawer') && !e.target?.closest?.('#vbtn-more')) {
      toggleMobileMore(false);
    }
  }
});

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

// Movable & Dockable Mobile Virtual Controls
function initDraggableControls() {
  const controls = document.getElementById('virtual-controls');
  const handle = document.getElementById('dpad-drag-handle');
  const dockBtn = document.getElementById('btn-dock-toggle');
  const minBtn = document.getElementById('btn-dpad-minimize');
  if (!controls || !handle) return;

  const DOCKS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

  function applyDock(dock) {
    if (!controls) return;
    if (controls.style) {
      controls.style.left = '';
      controls.style.top = '';
      controls.style.right = '';
      controls.style.bottom = '';
    }
    if (!controls.dataset) controls.dataset = {};
    controls.dataset.dock = dock;
    if (typeof controls.setAttribute === 'function') {
      controls.setAttribute('data-dock', dock);
    }
  }

  function setFreePos(x, y) {
    if (!controls) return;
    if (!controls.dataset) controls.dataset = {};
    controls.dataset.dock = 'custom';
    if (typeof controls.setAttribute === 'function') {
      controls.setAttribute('data-dock', 'custom');
    }
    if (controls.style) {
      controls.style.left = `${x}px`;
      controls.style.top = `${y}px`;
      controls.style.right = 'auto';
      controls.style.bottom = 'auto';
    }
  }

  // Restore saved controls dock/position or default to top-left
  try {
    const saved = localStorage.getItem('maze_controls_position');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.dock) {
        applyDock(parsed.dock);
      } else if (parsed.left !== undefined && parsed.top !== undefined) {
        setFreePos(parsed.left, parsed.top);
      }
    } else {
      applyDock('top-left');
    }
  } catch (err) {
    applyDock('top-left');
  }

  // Repositioning drag logic
  let isDragging = false;
  let startX = 0, startY = 0;
  let initLeft = 0, initTop = 0;

  const onDragStart = (clientX, clientY) => {
    isDragging = true;
    startX = clientX;
    startY = clientY;
    const rect = controls.getBoundingClientRect ? controls.getBoundingClientRect() : { left: 16, top: 68 };
    initLeft = rect.left || 16;
    initTop = rect.top || 68;
    if (controls.classList?.add) controls.classList.add('is-dragging');
  };

  const onDragMove = (clientX, clientY) => {
    if (!isDragging) return;
    const dx = clientX - startX;
    const dy = clientY - startY;
    let newLeft = initLeft + dx;
    let newTop = initTop + dy;

    const padW = controls.offsetWidth || 160;
    const padH = controls.offsetHeight || 180;
    const maxW = (window.innerWidth || 800) - padW - 8;
    const maxH = (window.innerHeight || 600) - padH - 8;

    newLeft = Math.max(8, Math.min(maxW, newLeft));
    newTop = Math.max(8, Math.min(maxH, newTop));

    setFreePos(newLeft, newTop);
  };

  const onDragEnd = () => {
    if (!isDragging) return;
    isDragging = false;
    if (controls.classList?.remove) controls.classList.remove('is-dragging');
    const rect = controls.getBoundingClientRect ? controls.getBoundingClientRect() : { left: initLeft, top: initTop };
    try {
      localStorage.setItem('maze_controls_position', JSON.stringify({ left: Math.round(rect.left || initLeft), top: Math.round(rect.top || initTop) }));
    } catch (e) {}
    overlayManager.detectAndResolveConflicts();
  };

  handle.addEventListener('mousedown', (e) => {
    if (e.target.closest?.('.dpad-tool-btn')) return;
    e.preventDefault();
    onDragStart(e.clientX, e.clientY);
    const onMouseMove = (ev) => onDragMove(ev.clientX, ev.clientY);
    const onMouseUp = () => {
      onDragEnd();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });

  handle.addEventListener('touchstart', (e) => {
    if (e.target.closest?.('.dpad-tool-btn')) return;
    const touch = e.touches[0];
    onDragStart(touch.clientX, touch.clientY);
  }, { passive: true });

  handle.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    if (e.cancelable) e.preventDefault();
    const touch = e.touches[0];
    onDragMove(touch.clientX, touch.clientY);
  }, { passive: false });

  handle.addEventListener('touchend', onDragEnd, { passive: true });
  handle.addEventListener('touchcancel', onDragEnd, { passive: true });

  dockBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const currentDock = (controls.dataset && controls.dataset.dock) || (typeof controls.getAttribute === 'function' ? controls.getAttribute('data-dock') : null) || 'top-left';
    const nextDock = DOCKS[(DOCKS.indexOf(currentDock) + 1) % DOCKS.length];
    applyDock(nextDock);
    try {
      localStorage.setItem('maze_controls_position', JSON.stringify({ dock: nextDock }));
    } catch (e) {}
    overlayManager.detectAndResolveConflicts();
  });

  minBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    controls.classList.toggle('minimized');
    const isMin = controls.classList.contains('minimized');
    minBtn.textContent = isMin ? '▲' : '_';
  });

  // Collapsible Minimap Radar & Top Bar Integration (BL-67, BL-117)
  const minimapContainer = document.getElementById('minimap-container');
  const minMinimapBtn = document.getElementById('btn-minimap-minimize');
  const btnTopbarMinimap = document.getElementById('btn-topbar-minimap');

  if (minimapContainer) {
    if (minMinimapBtn) {
      minMinimapBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        audioFX.playClick();
        const isMin = overlayManager.toggleMinimap();
        try {
          localStorage.setItem('maze_minimap_minimized', isMin ? 'true' : 'false');
        } catch (err) {}
      });
    }

    if (btnTopbarMinimap) {
      btnTopbarMinimap.addEventListener('click', (e) => {
        e.stopPropagation();
        audioFX.playClick();
        const isMin = overlayManager.toggleMinimap();
        try {
          localStorage.setItem('maze_minimap_minimized', isMin ? 'true' : 'false');
        } catch (err) {}
      });
    }

    minimapContainer.addEventListener('click', (e) => {
      if (minimapContainer.classList.contains('is-minimized')) {
        audioFX.playClick();
        const isMin = overlayManager.toggleMinimap(false);
        try {
          localStorage.setItem('maze_minimap_minimized', 'false');
        } catch (err) {}
      }
    });

    try {
      if (localStorage.getItem('maze_minimap_minimized') === 'true') {
        overlayManager.toggleMinimap(true);
      }
    } catch (err) {}
  }
}

initDraggableControls();

// Responsive HUD Collapse Controller & Minimal Mode Exit (BL-92, BL-120, Issue #82)
const gameHudTop = document.querySelector('.game-hud-top');
const btnHudCollapse = document.getElementById('btn-hud-collapse');
const btnExitMinimal = document.getElementById('btn-exit-minimal-mode');
const hudBtnBug = document.getElementById('hud-btn-bug');

if (hudBtnBug) {
  hudBtnBug.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    const feedbackModal = getFeedbackModal();
    if (feedbackModal) feedbackModal.open();
  });
}

if (gameHudTop && btnHudCollapse) {
  function applyHudCollapsed(collapsed) {
    gameHudTop.classList.toggle('hud-collapsed', collapsed);
    btnHudCollapse.title = collapsed ? 'Expand HUD Bar [H]' : 'Collapse HUD Bar [H]';
    if (btnExitMinimal) {
      btnExitMinimal.classList.toggle('hidden', !collapsed);
    }
    try {
      localStorage.setItem('maze_hud_collapsed', collapsed ? 'true' : 'false');
    } catch (err) {}
  }

  btnHudCollapse.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    applyHudCollapsed(!gameHudTop.classList.contains('hud-collapsed'));
  });

  if (btnExitMinimal) {
    btnExitMinimal.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      applyHudCollapsed(false);
      if (window.gameLoop && window.gameLoop.mouseMoveMode === 'drag_only') {
        window.gameLoop.mouseMoveMode = 'both';
        const btnTouch = document.getElementById('btn-touch-mode-toggle');
        if (btnTouch) {
          btnTouch.innerHTML = '👆 <span class="hide-mobile" id="touch-mode-label">Tap Move</span>';
          btnTouch.classList.add('active');
        }
      }
    });
  }

  try {
    if (localStorage.getItem('maze_hud_collapsed') === 'true') {
      applyHudCollapsed(true);
    }
  } catch (err) {}
}

// Single-Button Menu Dropdowns Manager (BL-121, ADR-0031)
function initHudDropdowns() {
  const dropdownWraps = document.querySelectorAll('.hud-dropdown-wrap');
  dropdownWraps.forEach(wrap => {
    const trigger = wrap.querySelector('.hud-dropdown-trigger');
    const menu = wrap.querySelector('.hud-dropdown-menu');
    if (!trigger || !menu) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = menu.classList.contains('active');
      // Close other active dropdowns
      document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
        if (m !== menu) {
          m.classList.remove('active');
          const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
      menu.classList.toggle('active', !isOpen);
      trigger.setAttribute('aria-expanded', String(!isOpen));
      audioFX.playClick();
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hud-dropdown-wrap')) {
      document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
        m.classList.remove('active');
        const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.hud-dropdown-menu.active').forEach(m => {
        m.classList.remove('active');
        const t = m.closest('.hud-dropdown-wrap')?.querySelector('.hud-dropdown-trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    }
  });
}

initHudDropdowns();

// Check persisted controls hint visibility
try {
  if (localStorage.getItem('maze_controls_hint_hidden') === 'true') {
    const hintBar = document.querySelector('.controls-hint-bar');
    if (hintBar) hintBar.classList.add('hidden');
  }
} catch (_) {}

// Real-Time In-Game Action Activity Feed & Category Filter Controls (BL-81, BL-94)
const activityFeedEl = document.getElementById('game-activity-feed');
const activityFeedItemsEl = document.getElementById('activity-feed-items');
const btnFeedToggle = document.getElementById('btn-feed-toggle');
const btnFeedHistory = document.getElementById('btn-feed-history');
const activityFeedTitle = document.getElementById('activity-feed-title');
const feedPills = document.querySelectorAll('.activity-filter-pills .feed-pill');
let currentFeedCategory = 'all';

function setFeedFilter(filter) {
  currentFeedCategory = filter;
  feedPills.forEach(pill => {
    pill.classList.toggle('active', pill.dataset.filter === filter);
  });
  if (activityFeedItemsEl) {
    for (const child of activityFeedItemsEl.children) {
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
    audioFX.playTabClick();
  });
});

const btnHudFeedPill = document.getElementById('btn-hud-feed-pill');
if (btnHudFeedPill && activityFeedEl) {
  btnHudFeedPill.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    overlayManager.toggleActivityFeed();
  });
}

if (btnFeedToggle && activityFeedEl) {
  btnFeedToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    overlayManager.toggleActivityFeed();
  });
}

if (btnFeedHistory) {
  btnFeedHistory.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    openActivityLogModal();
  });
}

if (activityFeedTitle) {
  activityFeedTitle.addEventListener('click', (e) => {
    e.stopPropagation();
    audioFX.playClick();
    openActivityLogModal();
  });
}

// Draggable & Movable Activity Feed Bar (BL-116)
const feedHeader = document.getElementById('activity-feed-header');
if (activityFeedEl && feedHeader) {
  let isDraggingFeed = false;
  let feedStartX = 0, feedStartY = 0;
  let feedInitLeft = 0, feedInitTop = 0;

  const onFeedDragStart = (clientX, clientY) => {
    if (activityFeedEl.classList.contains('minimized')) return;
    isDraggingFeed = true;
    feedStartX = clientX;
    feedStartY = clientY;
    const rect = activityFeedEl.getBoundingClientRect();
    feedInitLeft = rect.left;
    feedInitTop = rect.top;
    activityFeedEl.classList.add('is-dragging');
    activityFeedEl.style.bottom = 'auto';
    activityFeedEl.style.left = `${feedInitLeft}px`;
    activityFeedEl.style.top = `${feedInitTop}px`;
  };

  const onFeedDragMove = (clientX, clientY) => {
    if (!isDraggingFeed) return;
    const dx = clientX - feedStartX;
    const dy = clientY - feedStartY;
    const maxW = window.innerWidth - (activityFeedEl.offsetWidth || 280);
    const maxH = window.innerHeight - (activityFeedEl.offsetHeight || 80);
    const newLeft = Math.max(6, Math.min(maxW - 6, feedInitLeft + dx));
    const newTop = Math.max(6, Math.min(maxH - 6, feedInitTop + dy));
    activityFeedEl.style.left = `${Math.round(newLeft)}px`;
    activityFeedEl.style.top = `${Math.round(newTop)}px`;
  };

  const onFeedDragEnd = () => {
    if (!isDraggingFeed) return;
    isDraggingFeed = false;
    activityFeedEl.classList.remove('is-dragging');
    overlayManager.detectAndResolveConflicts();
  };

  feedHeader.addEventListener('mousedown', (e) => {
    if (e.target.closest('.feed-pill') || e.target.closest('.feed-toggle-btn') || e.target.closest('.feed-history-btn')) return;
    e.preventDefault();
    onFeedDragStart(e.clientX, e.clientY);
    const onMouseMove = (ev) => onFeedDragMove(ev.clientX, ev.clientY);
    const onMouseUp = () => {
      onFeedDragEnd();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  });

  feedHeader.addEventListener('touchstart', (e) => {
    if (e.target.closest('.feed-pill') || e.target.closest('.feed-toggle-btn') || e.target.closest('.feed-history-btn')) return;
    const t = e.touches[0];
    onFeedDragStart(t.clientX, t.clientY);
  }, { passive: true });

  feedHeader.addEventListener('touchmove', (e) => {
    if (!isDraggingFeed) return;
    if (e.cancelable) e.preventDefault();
    const t = e.touches[0];
    onFeedDragMove(t.clientX, t.clientY);
  }, { passive: false });

  feedHeader.addEventListener('touchend', onFeedDragEnd, { passive: true });
  feedHeader.addEventListener('touchcancel', onFeedDragEnd, { passive: true });
}

function addActivityLog(message, type = 'info', icon = 'ℹ️', category = 'info') {
  const timeMs = window.gameLoop ? window.gameLoop.elapsedTime : 0;
  const timeStr = formatTime(timeMs);

  // Record to full activity history
  gameActivityHistory.unshift({
    time: timeMs,
    timeStr,
    message,
    type,
    icon,
    category,
  });

  if (logCountAll) logCountAll.textContent = gameActivityHistory.length;
  if (activityModal && activityModal.classList.contains('active')) {
    renderActivityModalList();
  }

  // Action Activity Feed item
  const targetContainer = activityFeedItemsEl || activityFeedEl;
  if (targetContainer) {
    const item = document.createElement('div');
    item.className = `activity-log-item ${type}`;
    item.dataset.category = category;
    item.title = 'Click to open full Activity Log History';
    item.style.cursor = 'pointer';
    item.innerHTML = `<span class="activity-log-icon">${icon}</span> <span class="activity-log-text">${message}</span>`;
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      audioFX.playClick();
      openActivityLogModal();
    });

    const matches = currentFeedCategory === 'all' ||
      (currentFeedCategory === 'lore' && category === 'lore') ||
      (currentFeedCategory === 'mech' && (category === 'mech' || category === 'lever' || category === 'door')) ||
      (currentFeedCategory === 'item' && (category === 'item' || category === 'key'));
    if (!matches) {
      item.style.display = 'none';
    }

    targetContainer.appendChild(item);
    while (targetContainer.children && targetContainer.children.length > 5) {
      if (typeof targetContainer.removeChild === 'function' && targetContainer.firstChild) {
        targetContainer.removeChild(targetContainer.firstChild);
      } else if (targetContainer.firstChild && typeof targetContainer.firstChild.remove === 'function') {
        targetContainer.firstChild.remove();
      } else {
        break;
      }
    }

    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(-8px)';
      setTimeout(() => item.remove(), 400);
    }, 5500);
  }
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

globalEvents.on('key:collected', (data) => {
  audioFX.playKeyPickup();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  showToast(`Acquired ${data.name || 'Key'}${coords}!`, 'success');
  addActivityLog(`Collected <strong>${data.name || 'Key'}</strong>${coords} (Holding: ${data.inventoryCount || 1})`, 'key-event', '🗝️', 'key');
});

globalEvents.on('door:unlocked', (data) => {
  audioFX.playDoorUnlock();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  showToast(`Gate unlocked${coords}!`, 'success');
  addActivityLog(`Unlocked <strong>${data.doorName || 'Gate'}</strong>${coords}`, 'door-event', '🔓', 'door');
});

globalEvents.on('door:locked', (data) => {
  audioFX.playHazardHit();
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  addActivityLog(`<strong>${data.doorName || 'Gate'}</strong>${coords} is locked! Requires <strong>${data.requiredKeyName || 'Key'}</strong>`, 'locked-warn', '🔒', 'warning');
});

globalEvents.on('lever:toggled', (data) => {
  audioFX.playLeverToggle(data.state);
  const stateName = data.state ? 'ON' : 'OFF';
  const type = data.state ? 'lever-on' : 'lever-off';
  const icon = data.state ? '⚡' : '🔌';
  const coords = (data.x !== undefined && data.y !== undefined) ? ` at (${data.x}, ${data.y})` : '';
  let targetDesc = '';
  if (Array.isArray(data.targets) && data.targets.length > 0) {
    const t0 = data.targets[0];
    targetDesc = ` — Passage ${data.state ? 'opened' : 'closed'} at (${t0.x}, ${t0.y})`;
  }
  showToast(`${data.name || 'Switch'} toggled ${stateName}!`, data.state ? 'success' : 'info');
  addActivityLog(`<strong>${data.name || 'Switch'}</strong>${coords} toggled ${stateName}${targetDesc}`, type, icon, 'lever');
});

const btnPerspective = document.getElementById('btn-perspective');
function updatePerspectiveButton(mode) {
  if (!btnPerspective) return;
  const isAngled = mode === 'angled';
  btnPerspective.innerHTML = isAngled
    ? `📐 <span class="hide-mobile">2.5D View [V]</span>`
    : `🗺️ <span class="hide-mobile">Top-Down [V]</span>`;
  btnPerspective.title = isAngled
    ? 'Current: Angled 2.5D Perspective (Press V to switch to Top-Down)'
    : 'Current: Classic Top-Down Perspective (Press V to switch to Angled 2.5D)';
  if (isAngled) {
    btnPerspective.classList.add('btn-primary');
    btnPerspective.classList.remove('btn-secondary');
  } else {
    btnPerspective.classList.remove('btn-primary');
    btnPerspective.classList.add('btn-secondary');
  }
}

// Viewport Zoom UI Wiring (BL-87)
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const hudZoomBadge = document.getElementById('hud-zoom-badge');

function updateZoomBadge(zoom) {
  if (hudZoomBadge) {
    hudZoomBadge.textContent = `${Math.round((zoom || 1.0) * 100)}%`;
  }
}

if (window.gameLoop?.camera) {
  updateZoomBadge(window.gameLoop.camera.zoom);
}

btnZoomIn?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    window.gameLoop.zoomIn();
  }
});

btnZoomOut?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    window.gameLoop.zoomOut();
  }
});

hudZoomBadge?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    window.gameLoop.resetZoom();
  }
});

globalEvents.on('camera:zoom_changed', ({ zoom }) => {
  updateZoomBadge(zoom);
});

// Mobile Touch Navigation Mode UI Wiring (BL-116)
const btnTouchModeToggle = document.getElementById('btn-touch-mode-toggle');
function updateTouchModeUI(mode) {
  const isTap = mode !== 'drag_only';
  if (btnTouchModeToggle) {
    btnTouchModeToggle.title = isTap
      ? 'Mode: Tap to Move (Pathfinding BFS) — Click to switch to Hold & Drag Steer'
      : 'Mode: Hold & Drag Steer — Click to switch to Tap to Move (Pathfinding BFS)';
    btnTouchModeToggle.innerHTML = isTap
      ? '👆 <span class="hide-mobile" id="touch-mode-label">Tap Move</span>'
      : '🕹️ <span class="hide-mobile" id="touch-mode-label">Hold Steer</span>';
    btnTouchModeToggle.classList.toggle('active', isTap);
  }
}

if (window.gameLoop) {
  updateTouchModeUI(window.gameLoop.mouseMoveMode);
}

btnTouchModeToggle?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    const next = window.gameLoop.toggleTouchNavigationMode();
    updateTouchModeUI(next);
  }
});

globalEvents.on('settings:controls_changed', ({ mouseMoveMode }) => {
  if (mouseMoveMode) updateTouchModeUI(mouseMoveMode);
});

if (window.gameLoop?.renderer) {
  updatePerspectiveButton(window.gameLoop.renderer.perspective);
}

btnPerspective?.addEventListener('click', () => {
  audioFX.playClick();
  if (window.gameLoop) {
    window.gameLoop.togglePerspective();
  }
});

globalEvents.on('perspective:toggled', ({ mode }) => {
  updatePerspectiveButton(mode);
  const modeName = mode === 'angled' ? 'Angled 2.5D Sprite View' : 'Classic Top-Down View';
  showToast(`Perspective: ${modeName}`, 'info');
  addActivityLog(`View perspective switched to <strong>${modeName}</strong>`, 'info', '📐', 'info');
});

globalEvents.on('teleport:warped', (data) => {
  audioFX.playTeleport();
  showToast(`Dimensional warp through ${data.name || 'Teleporter'}!`, 'success');
  addActivityLog(`Warped through <strong>${data.name || 'Teleporter'}</strong> to (${data.to.x}, ${data.to.y}, ${data.to.z ?? 0})`, 'success', '🌀', 'mech');
});

globalEvents.on('player:hazard_hit', (data) => {
  audioFX.playHazardHit();
  showToast(`Struck by ${data.name || 'Hazard'}! Returning to spawn.`, 'warning');
  addActivityLog(`Struck by <strong>${data.name || 'Hazard'}</strong> at (${data.x}, ${data.y})! Respawned.`, 'warning', '⚠️', 'warning');
});

globalEvents.on('puzzle:solved', (data) => {
  audioFX.playVictory();
  showToast(`Mystic seal unlocked: ${data.name || 'Gate'}!`, 'success');
  addActivityLog(`Solved mystic seal for <strong>${data.name || 'Gate'}</strong>!`, 'success', '✨', 'mech');
});

globalEvents.on('signpost:read', (data) => {
  addActivityLog(`Read <strong>${data.title}</strong>: "${data.text}" <em>— ${data.author}</em>`, 'info', '📜', 'lore');
});

globalEvents.on('folio:collected', (data) => {
  audioFX.playVictory();
  showToast(`Collected Architect's Folio: ${data.title}!`, 'success');
  addActivityLog(`Collected <strong>${data.title}</strong> at <code>${data.coordString}</code>! Added to Codex.`, 'success', '📖', 'lore');
});

globalEvents.on('wall_decor:inspected', (data) => {
  const icon = data.decorType === 'note' ? '📝' : (data.decorType === 'painting' ? '🖼️' : (data.decorType === 'tapestry' ? '🚩' : (data.decorType === 'runic_plate' ? '🪙' : '🗿')));
  addActivityLog(`Examined <strong>${data.title}</strong>: "${data.text || data.message || ''}"`, 'info', icon, 'lore');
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
