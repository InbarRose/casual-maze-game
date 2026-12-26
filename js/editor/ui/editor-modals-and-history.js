/**
 * Editor Modals, Projects, Validation, Generator & Undo/Redo History (BL-58, ADR-007)
 */

import { TILES, DEFAULTS } from '../../core/constants.js';
import { StorageManager } from '../../core/storage.js';
import { LevelLoader } from '../../levels/level-loader.js';
import { CAMPAIGN_LEVELS, TUTORIAL_LEVELS } from '../../levels/default-levels.js';
import { JsonExporter } from '../json-exporter.js';
import { LevelValidator } from '../level-validator.js';
import { MazeGenerator } from '../../core/maze-generator.js';
import { MultiRoomManager, refreshRoomsBar } from './multi-room-manager.js';

export function initSettingsModal(ui) {
  const modal = document.getElementById('properties-modal') || document.getElementById('settings-modal');
  const btnOpen = document.getElementById('btn-properties') || document.getElementById('btn-settings');
  const btnSave = document.getElementById('properties-btn-save') || document.getElementById('settings-btn-save');
  const btnClose = document.getElementById('properties-btn-close') || document.getElementById('settings-btn-close');

  // Tab Navigation within Properties Modal
  document.querySelectorAll('#prop-modal-tabs .modal-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      document.querySelectorAll('#prop-modal-tabs .modal-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      modal?.querySelectorAll('.modal-tab-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === `pane-prop-${targetTab}`);
      });
    });
  });

  // Dimension Quick Preset Buttons
  modal?.querySelectorAll('.dim-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('set-width').value = btn.dataset.w;
      document.getElementById('set-height').value = btn.dataset.h;
    });
  });

  btnOpen?.addEventListener('click', () => {
    document.getElementById('set-id').value = ui.level.id || 'custom';
    document.getElementById('set-title').value = ui.level.title || '';
    document.getElementById('set-author').value = ui.level.author || '';
    document.getElementById('set-width').value = ui.level.dimensions.width;
    document.getElementById('set-height').value = ui.level.dimensions.height;
    document.getElementById('set-fog').checked = !!ui.level.config.fogOfWar;
    document.getElementById('set-map-revealed').checked = !!ui.level.config.mapRevealed;
    document.getElementById('set-radius').value = ui.level.config.viewRadius || 6;
    document.getElementById('set-theme').value = ui.level.config.theme || 'dungeon';
    document.getElementById('set-spawn-style').value = ui.level.spawn?.style || 'stairs_down';
    document.getElementById('set-exit-style').value = ui.level.exit?.style || 'portal';
    document.getElementById('set-help-title').value = ui.level.help?.title || '';
    document.getElementById('set-help-message').value = ui.level.help?.message || '';

    // Reset to first tab
    document.querySelector('#prop-modal-tabs .modal-tab-btn[data-tab="meta"]')?.click();
    modal.classList.add('active');
  });

  btnClose?.addEventListener('click', () => modal.classList.remove('active'));

  btnSave?.addEventListener('click', () => {
    const newW = Math.max(9, Math.min(150, parseInt(document.getElementById('set-width').value, 10) || 21));
    const newH = Math.max(9, Math.min(150, parseInt(document.getElementById('set-height').value, 10) || 21));

    ui.level.id = document.getElementById('set-id').value.trim() || 'custom';
    ui.level.title = document.getElementById('set-title').value.trim() || 'Custom Maze';
    ui.level.author = document.getElementById('set-author').value.trim() || 'Architect';
    ui.level.config.fogOfWar = document.getElementById('set-fog').checked;
    ui.level.config.mapRevealed = document.getElementById('set-map-revealed').checked;
    ui.level.config.viewRadius = parseInt(document.getElementById('set-radius').value, 10) || 6;
    ui.level.config.theme = document.getElementById('set-theme').value;

    if (!ui.level.spawn) ui.level.spawn = { x: 1, y: 1, elevation: 0 };
    ui.level.spawn.style = document.getElementById('set-spawn-style').value || 'stairs_down';

    if (!ui.level.exit) ui.level.exit = { x: newW - 2, y: newH - 2 };
    ui.level.exit.style = document.getElementById('set-exit-style').value || 'portal';

    const helpTitle = document.getElementById('set-help-title').value.trim();
    const helpMsg = document.getElementById('set-help-message').value.trim();
    if (helpTitle || helpMsg) {
      ui.level.help = { title: helpTitle, message: helpMsg };
    } else {
      ui.level.help = null;
    }

    // Resize dimensions if changed (supports up to 150x150)
    if (newW !== ui.level.dimensions.width || newH !== ui.level.dimensions.height) {
      ui.level.dimensions = { width: newW, height: newH };
      ui.level.layers.ground = LevelLoader.normalizeGrid(ui.level.layers.ground, newW, newH, TILES.FLOOR);
      ui.level.layers.overhead = LevelLoader.normalizeGrid(ui.level.layers.overhead, newW, newH, 0);
      ui.editorCanvas.centerInViewport();
    }

    document.getElementById('level-title-input').value = ui.level.title;
    ui.pushHistory();
    ui.autoSave();
    ui.updateValidationState();
    ui.editorCanvas.render();
    ui.updateZoomBadge();
    modal.classList.remove('active');
    ui.showToast(`Labyrinth properties saved (${newW}x${newH})!`, 'success');
  });
}

/* =========================================================
 * OFFICIAL PRESET & LEVEL LOADER SYSTEM
 * ========================================================= */

export function loadPresetLevel(ui, presetId, asCopy = false) {
  const rawId = String(presetId).trim().toLowerCase();
  let found = null;
  let category = 'Campaign';

  // 1. Check Tutorial levels
  if (rawId.startsWith('tutorial_') || rawId.startsWith('tut_') || rawId.startsWith('t')) {
    const match = rawId.match(/\d+/);
    const num = match ? parseInt(match[0], 10) : 1;
    found = TUTORIAL_LEVELS[num - 1] || TUTORIAL_LEVELS.find(l => String(l.id).toLowerCase() === rawId);
    category = 'Tutorial';
  } else {
    // 2. Check Campaign levels
    const match = rawId.match(/\d+/);
    const num = match ? match[0] : rawId;
    found = CAMPAIGN_LEVELS.find(l => String(l.id).toLowerCase() === String(num) || String(l.id).toLowerCase() === `level_${num}`) ||
            TUTORIAL_LEVELS.find(l => String(l.id).toLowerCase() === rawId);
    if (found && !found.id.startsWith('tutorial')) {
      category = 'Campaign';
    }
  }

  if (!found) {
    console.warn(`[MazeGame:Editor] Preset level "${presetId}" not found in default levels.`);
    ui.showToast(`Preset level "${presetId}" not found`, 'error');
    return false;
  }

  const levelData = JSON.parse(JSON.stringify(found));
  if (asCopy) {
    levelData.id = `remix_${found.id}_${Date.now()}`;
    levelData.title = `${found.title} (Remix)`;
  }

  console.info(`[MazeGame:Editor] Loaded official game level "${found.title}" (${found.id}) [asCopy=${asCopy}]`);
  ui.loadLevel(levelData);

  const quickSelect = document.getElementById('quick-preset-select');
  if (quickSelect && !asCopy) {
    quickSelect.value = found.id;
  }

  ui.showToast(`Loaded ${category} "${found.title}" into editor!`, 'success');
  return true;
}

/* =========================================================
 * PROJECTS & TEMPLATES SYSTEM
 * ========================================================= */

export function openProjectsModal(ui) {
  ui.projectsModal.open();
}


export function renderProjectsModalContent(ui) {
  ui.projectsModal.renderProjectsModalContent();
}


export function renderOfficialPresets(ui, filterCategory = 'all', searchTerm = '') {
  ui.projectsModal.renderOfficialPresets(filterCategory, searchTerm);
}


export function renderSavedProjects(ui) {
  ui.projectsModal.renderSavedProjects();
}


export function quickSaveProject(ui) {
  ui.level.title = document.getElementById('level-title-input')?.value.trim() || ui.level.title || 'My Labyrinth';
  ui.level.id = ui.level.id || ui.currentProjectId || `project_${Date.now()}`;
  StorageManager.saveProject(ui.level);
  ui.autoSave();
  ui.showToast(`Saved "${ui.level.title}" to local browser storage!`, 'success');
}


export function createNewLevel(ui, width, height, title) {
  ui.level = LevelLoader.normalizeLevel({
    id: `project_${Date.now()}`,
    title,
    author: 'Architect',
    dimensions: { width, height },
    spawn: { x: 1, y: 1, elevation: 0 },
    exit: { x: width - 2, y: height - 2 },
    layers: {
      ground: LevelLoader.normalizeGrid([], width, height, TILES.FLOOR),
      overhead: LevelLoader.normalizeGrid([], width, height, 0),
    },
    entities: [],
  });
  ui.loadLevel(ui.level);
  ui.showToast(`Created new ${width}×${height} maze!`, 'success');
}

/* =========================================================
 * VALIDATOR MODAL & LIVE STATUS
 * ========================================================= */

export function openValidationModal(ui) {
  ui.validationModal.open();
}


export function updateValidationState(ui) {
  return ui.validationModal.updateValidationState();
}


export function renderValidationModalContent(ui) {
  ui.validationModal.renderValidationModalContent();
}

/**
 * Focus viewport on diagnostic issue coordinates with pulsing pin (BL-75)
 * @param {number} x
 * @param {number} y
 * @param {number} [z=0]
 * @param {string} [message='']
 * @param {'error'|'warning'} [type='error']
 */

export function jumpToCoordinate(ui, x, y, z = 0, message = '', type = 'error') {
  // 1. Switch active layer if necessary
  if (z === 1 && ui.currentLayer !== LAYERS.OVERHEAD) {
    ui.setLayer(LAYERS.OVERHEAD);
  } else if (z === 0 && ui.currentLayer !== LAYERS.GROUND) {
    ui.setLayer(LAYERS.GROUND);
  }

  // 2. Center viewport on tile
  ui.editorCanvas.centerOnTile(x, y);

  // 3. Set diagnostic issue pin beacon
  ui.editorCanvas.setDiagnosticPin({ x, y, z, message, type });

  // 4. Play acoustic jump pip sound if available (BL-77)
  try {
    if (typeof audioFX !== 'undefined' && audioFX.playDiagnosticJump) {
      audioFX.playDiagnosticJump();
    }
  } catch (_) {}

  // 5. Close validation modal
  ui.validationModal.close();

  // 6. Show toast notification
  const zLabel = z === 1 ? 'Overhead' : 'Ground';
  ui.showToast(`📍 Focused on issue at (${x}, ${y}) [${zLabel}]`, 'info', 3000);
}


export function runAutoFix(ui) {
  const { fixedLevel, changes, fixedCount } = LevelValidator.autoFix(ui.level);
  if (fixedCount === 0) {
    ui.showToast('No issues detected! Labyrinth is already structurally sound.', 'info');
    return;
  }

  ui.level = fixedLevel;
  ui.editorCanvas.setLevel(ui.level);
  ui.pushHistory();
  ui.autoSave();
  ui.updateValidationState();
  ui.editorCanvas.render();

  console.info(`[MazeGame:Editor] One-click auto-fix applied ${fixedCount} repair(s):\n${changes.map(c => `• ${c}`).join('\n')}`);
  ui.showToast(`🪄 Auto-fixed ${fixedCount} issue${fixedCount > 1 ? 's' : ''}!`, 'success', 3500);

  // Refresh validation modal if currently open
  if (document.getElementById('validation-modal')?.classList.contains('active')) {
    ui.renderValidationModalContent();
  }
}

/* =========================================================
 * CORE EDITOR LOGIC & HISTORY
 * ========================================================= */

export function loadLevel(ui, levelData) {
  ui.level = LevelLoader.normalizeLevel(levelData);
  ui.activeRoomId = MultiRoomManager.isMultiRoom(ui.level)
    ? (ui.level.initialRoom || Object.keys(ui.level.rooms)[0])
    : null;
  if (ui.activeRoomId && ui.level.rooms[ui.activeRoomId]) {
    MultiRoomManager.applyRoomToTopLevel(ui.level, ui.activeRoomId);
  }
  ui.currentProjectId = ui.level.id;
  ui.editorCanvas.setLevel(ui.level);
  ui.editorCanvas.centerInViewport();
  const titleInput = document.getElementById('level-title-input');
  if (titleInput) titleInput.value = ui.level.title;
  const quickTheme = document.getElementById('quick-theme-select');
  if (quickTheme && ui.level.config?.theme) quickTheme.value = ui.level.config.theme;
  refreshRoomsBar(ui);
  ui.pushHistory();
  ui.autoSave();
  ui.updateValidationState();
  ui.updateStatusBarTelemetry();
}

/**
 * Update live AAA telemetry indicators in bottom status bar (BL-102)
 */

export function updateStatusBarTelemetry(ui) {
  const sizeEl = document.getElementById('status-grid-size');
  if (sizeEl && ui.level?.dimensions) {
    sizeEl.textContent = `📐 ${ui.level.dimensions.width}×${ui.level.dimensions.height}`;
  }

  const entEl = document.getElementById('status-entity-count');
  if (entEl && ui.level) {
    const count = (ui.level.entities || []).length;
    entEl.textContent = `📦 ${count} Entit${count === 1 ? 'y' : 'ies'}`;
  }

  ui.updateMiniMap();
}


export function playTest(ui, customTestParams = null) {
  const report = LevelValidator.validate(ui.level);
  if (!report.valid) {
    const playtestModal = document.getElementById('modal-playtest-confirm');
    if (playtestModal) {
      ui.pendingPlayTestParams = customTestParams;
      playtestModal.style.display = 'flex';
      return;
    }
  }

  ui.executePlayTest(customTestParams);
}


export function executePlayTest(ui, customTestParams = null) {
  const payload = JSON.parse(JSON.stringify(ui.level));
  if (customTestParams) {
    if (customTestParams.testSpawn) {
      payload.testSpawn = customTestParams.testSpawn;
    }
    if (customTestParams.testInventory) {
      payload.testInventory = customTestParams.testInventory;
    }
  } else if (ui.level.testSpawn) {
    payload.testSpawn = ui.level.testSpawn;
  }

  StorageManager.saveCustomMaze(payload);
  window.location.href = 'maze.html?mode=custom';
}

/* =========================================================
 * PLAYTEST OPTIONS & INVENTORY PRELOAD MODAL
 * ========================================================= */

export function openPlaytestModal(ui) {
  ui.playtestModal.open();
}

/* =========================================================
 * ARCHITECT HANDBOOK & GUIDE MODAL
 * ========================================================= */

export function openGuideModal(ui) {
  ui.guideModal.open();
}

/* =========================================================
 * PROCEDURAL MAZE GENERATOR (BL-50)
 * ========================================================= */

export function openGeneratorModal(ui) {
  const modal = document.getElementById('modal-maze-generator');
  if (modal) {
    modal.style.display = 'flex';
  }
}


export function closeGeneratorModal(ui) {
  const modal = document.getElementById('modal-maze-generator');
  if (modal) {
    modal.style.display = 'none';
  }
}


export function generateProceduralMaze(ui) {
  const widthInput = document.getElementById('gen-width');
  const heightInput = document.getElementById('gen-height');
  const themeSelect = document.getElementById('gen-theme');
  const braidSlider = document.getElementById('gen-braid');
  const keysSelect = document.getElementById('gen-keys');

  const width = parseInt(widthInput?.value, 10) || 17;
  const height = parseInt(heightInput?.value, 10) || 17;
  const theme = themeSelect?.value || 'dungeon';
  const braid = (parseInt(braidSlider?.value, 10) || 25) / 100;
  const keyPairs = parseInt(keysSelect?.value, 10) || 1;

  if (ui.historyIndex > 0 && typeof confirm === 'function') {
    if (!confirm('⚠️ Generating a new labyrinth will replace your current editor changes. Continue?')) {
      return;
    }
  }

  try {
    const generated = MazeGenerator.generate({
      width,
      height,
      theme,
      braid,
      keyPairs,
    });

    ui.loadLevel(generated);
    ui.pushHistory();
    ui.autoSave();
    ui.closeGeneratorModal();

    ui.showToast(`⚡ Generated ${generated.dimensions.width}×${generated.dimensions.height} solvable ${generated.config.theme} labyrinth!`, 'success');
    console.info(`[MazeGame:Editor] Generated procedural level "${generated.title}" (${generated.dimensions.width}x${generated.dimensions.height})`);
  } catch (err) {
    console.error('[MazeGame:Editor] Procedural generation error:', err);
    ui.showToast('Failed to generate maze: ' + (err.message || err), 'error');
  }
}


export function pushHistory(ui) {
  const snapshot = JSON.stringify(ui.level);

  if (ui.historyIndex >= 0 && ui.history[ui.historyIndex] === snapshot) {
    return;
  }

  // Cut future if branched
  ui.history = ui.history.slice(0, ui.historyIndex + 1);
  ui.history.push(snapshot);

  if (ui.history.length > ui.maxHistory) {
    ui.history.shift();
  } else {
    ui.historyIndex++;
  }

  ui.updateUndoRedoButtons();
}


export function canUndo(ui) {
  return ui.historyIndex > 0;
}


export function canRedo(ui) {
  return ui.historyIndex < ui.history.length - 1;
}


export function getHistoryState(ui) {
  return {
    index: ui.historyIndex,
    count: ui.history.length,
    canUndo: ui.canUndo(),
    canRedo: ui.canRedo(),
  };
}


export function clearHistory(ui) {
  ui.history = [];
  ui.historyIndex = -1;
  ui.pushHistory();
}


export function undo(ui) {
  if (ui.canUndo()) {
    ui.historyIndex--;
    ui.applyHistorySnapshot(ui.history[ui.historyIndex]);
    ui.showToast('Undo', 'info');
  }
}


export function redo(ui) {
  if (ui.canRedo()) {
    ui.historyIndex++;
    ui.applyHistorySnapshot(ui.history[ui.historyIndex]);
    ui.showToast('Redo', 'info');
  }
}


export function applyHistorySnapshot(ui, snapshotJson) {
  ui.level = JSON.parse(snapshotJson);
  ui.editorCanvas.setLevel(ui.level);
  ui.editorCanvas.centerInViewport();

  // Synchronize UI inputs and selects with restored level state
  const titleInput = document.getElementById('level-title-input');
  if (titleInput) titleInput.value = ui.level.title || 'Untitled Labyrinth';

  const quickTheme = document.getElementById('quick-theme-select');
  if (quickTheme && ui.level.config?.theme) {
    quickTheme.value = ui.level.config.theme;
  }
  const setTheme = document.getElementById('set-theme');
  if (setTheme && ui.level.config?.theme) {
    setTheme.value = ui.level.config.theme;
  }

  const setW = document.getElementById('set-width');
  if (setW && ui.level.dimensions?.width) {
    setW.value = ui.level.dimensions.width;
  }
  const setH = document.getElementById('set-height');
  if (setH && ui.level.dimensions?.height) {
    setH.value = ui.level.dimensions.height;
  }

  ui.autoSave();
  ui.updateValidationState();
  ui.updateUndoRedoButtons();
  ui.updateZoomBadge();
}


export function updateUndoRedoButtons(ui) {
  const btnUndo = document.getElementById('btn-undo');
  const btnRedo = document.getElementById('btn-redo');
  if (btnUndo) {
    btnUndo.disabled = !ui.canUndo();
    btnUndo.setAttribute('aria-disabled', String(!ui.canUndo()));
  }
  if (btnRedo) {
    btnRedo.disabled = !ui.canRedo();
    btnRedo.setAttribute('aria-disabled', String(!ui.canRedo()));
  }
}
