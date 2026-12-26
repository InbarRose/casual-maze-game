/**
 * Level Editor Main Controller & UI Bindings
 */

import { TILES, LAYERS, DEFAULTS } from '../core/constants.js';
import { StorageManager } from '../core/storage.js';
import { LevelLoader } from '../levels/level-loader.js';
import { CAMPAIGN_LEVELS, TUTORIAL_LEVELS } from '../levels/default-levels.js';
import { JsonExporter } from './json-exporter.js';
import { EntityInspector } from './entity-inspector.js';
import { EditorCanvas } from './editor-canvas.js';
import { LevelValidator } from './level-validator.js';
import { ProjectsModal } from './modals/projects-modal.js';
import { ValidationModal } from './modals/validation-modal.js';
import { PlaytestModal } from './modals/playtest-modal.js';
import { GuideModal } from './modals/guide-modal.js';
import { MazeGenerator } from '../core/maze-generator.js';
import { getCustomPrefabs, deleteCustomPrefab, captureLevelRegionAsPrefab } from './prefabs.js';
import {
  initUI as _initUI,
  initMiniMap as _initMiniMap,
  updateMiniMap as _updateMiniMap,
  initPerspectiveControls as _initPerspectiveControls,
  togglePerspective as _togglePerspective,
  updatePerspectiveUI as _updatePerspectiveUI,
  initSidebarCategoryAndSearch as _initSidebarCategoryAndSearch,
  initKeyboardShortcuts as _initKeyboardShortcuts,
  renderCustomPrefabs as _renderCustomPrefabs,
  openSavePrefabModal as _openSavePrefabModal,
  closeSavePrefabModal as _closeSavePrefabModal,
  saveCustomPrefabFromModal as _saveCustomPrefabFromModal,
} from './ui/editor-toolbar-and-sidebar.js';
import {
  initSettingsModal as _initSettingsModal,
  loadPresetLevel as _loadPresetLevel,
  openProjectsModal as _openProjectsModal,
  renderProjectsModalContent as _renderProjectsModalContent,
  renderOfficialPresets as _renderOfficialPresets,
  renderSavedProjects as _renderSavedProjects,
  quickSaveProject as _quickSaveProject,
  createNewLevel as _createNewLevel,
  openValidationModal as _openValidationModal,
  updateValidationState as _updateValidationState,
  renderValidationModalContent as _renderValidationModalContent,
  jumpToCoordinate as _jumpToCoordinate,
  runAutoFix as _runAutoFix,
  loadLevel as _loadLevel,
  updateStatusBarTelemetry as _updateStatusBarTelemetry,
  playTest as _playTest,
  executePlayTest as _executePlayTest,
  openPlaytestModal as _openPlaytestModal,
  openGuideModal as _openGuideModal,
  openGeneratorModal as _openGeneratorModal,
  closeGeneratorModal as _closeGeneratorModal,
  generateProceduralMaze as _generateProceduralMaze,
  pushHistory as _pushHistory,
  canUndo as _canUndo,
  canRedo as _canRedo,
  getHistoryState as _getHistoryState,
  clearHistory as _clearHistory,
  undo as _undo,
  redo as _redo,
  applyHistorySnapshot as _applyHistorySnapshot,
  updateUndoRedoButtons as _updateUndoRedoButtons,
} from './ui/editor-modals-and-history.js';

export class EditorUI {
  constructor() {
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 50;

    // Load initial draft or default template
    this.level = StorageManager.loadEditorDraft() || LevelLoader.normalizeLevel({
      id: 'custom_labyrinth',
      title: 'My Custom Labyrinth',
      author: 'Architect',
      dimensions: { width: 21, height: 21 },
    });

    this.currentProjectId = this.level.id || 'custom_labyrinth';
    console.info(
      `[MazeGame:Editor] Initialized Maze Architect with project "${this.level.title}" (${this.level.id}) | Size: ${this.level.dimensions.width}x${this.level.dimensions.height}`
    );

    this.initCanvas();
    this.initInspector();
    this.initUI();
    this.initKeyboardShortcuts();
    this.projectsModal = new ProjectsModal(this);
    this.validationModal = new ValidationModal(this);
    this.playtestModal = new PlaytestModal(this);
    this.guideModal = new GuideModal(this);
    this.pushHistory();
    this.updateValidationState();
    this.updateStatusBarTelemetry();

    // Check URL parameters for preset levels (?level=X, ?tutorial=X, ?preset=X, ?id=X)
    if (typeof window !== 'undefined' && window.location?.search) {
      const urlParams = new URLSearchParams(window.location.search);
      const presetParam = urlParams.get('preset') || urlParams.get('level') || urlParams.get('tutorial') || urlParams.get('tut') || urlParams.get('id');
      if (presetParam) {
        console.info(`[MazeGame:Editor] Detected URL preset request for "${presetParam}"`);
        this.loadPresetLevel(presetParam, false);
      }
    }
  }

  initCanvas() {
    const canvasEl = document.getElementById('editor-canvas');

    const resize = () => {
      const parent = canvasEl.parentElement;
      canvasEl.width = parent.clientWidth;
      canvasEl.height = parent.clientHeight;
      if (this.editorCanvas) {
        this.editorCanvas.render();
      }
    };

    window.addEventListener('resize', resize);
    resize();

    this.editorCanvas = new EditorCanvas({
      canvas: canvasEl,
      level: this.level,
      onTilePaint: () => {
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.updateStatusBarTelemetry();
      },
      onEntityClick: (entity) => {
        this.inspector.open(entity, this.level);
      },
      onArchitectureSuggested: ({ suggestion }) => {
        if (suggestion?.reason) {
          this.showToast(suggestion.reason, suggestion.hasClash ? 'warning' : 'info');
        }
      },
      onObjectMoved: (type, ref, fromX, fromY, toX, toY, targetZ) => {
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.updateStatusBarTelemetry();
        const z = targetZ ?? (this.editorCanvas.activeLayer === 'overhead' ? 1 : 0);
        const objName = ref?.name || (type === 'spawn' ? 'Spawn Point' : (type === 'test_spawn' ? 'Test Spawn' : (type === 'exit' ? 'Exit Portal' : 'Object')));
        this.showToast(`Relocated ${objName} to (${toX}, ${toY}, ${z})!`, 'success');
      },
      onTargetTilePicked: (lever, targetX, targetY, layer) => {
        lever.targets = lever.targets || [];
        lever.targets.push({
          action: 'toggle_tile',
          layer: layer || 'ground',
          x: targetX,
          y: targetY,
          stateA: 0,
          stateB: 1,
        });
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.inspector.open(lever, this.level);
        this.showToast(`Linked lever to (${targetX}, ${targetY}, ${layer === 'overhead' ? 1 : 0}) on ${layer}!`, 'success');
      },
      onHoverCoord: (gx, gy, gz) => {
        const coordEl = document.getElementById('status-coord');
        if (coordEl) {
          const { width, height } = this.level.dimensions;
          const z = gz ?? (this.editorCanvas.activeLayer === 'overhead' ? 1 : 0);
          if (gx >= 0 && gx < width && gy >= 0 && gy < height) {
            const tile = this.level.layers[this.editorCanvas.activeLayer]?.[gy]?.[gx];
            const elevLabel = z === 1 ? 'Overhead' : (z === -1 ? 'Basement' : 'Ground');
            coordEl.textContent = `(X: ${gx}, Y: ${gy}, Z: ${z}) [${elevLabel}] • Tile: ${tile ?? 'Empty'}`;
          } else {
            coordEl.textContent = `(X: --, Y: --, Z: ${z})`;
          }
        }
      },
    });
  }

  initInspector() {
    const modalEl = document.getElementById('entity-inspector-modal');
    this.inspector = new EntityInspector({
      modalContainer: modalEl,
      onUpdate: (entity) => {
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.editorCanvas.render();
      },
      onDelete: (entity) => {
        this.level.entities = (this.level.entities || []).filter(e => e.id !== entity.id);
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.updateStatusBarTelemetry();
        this.editorCanvas.render();
        this.showToast(`Deleted ${entity.type} "${entity.id}"`, 'info');
      },
      onStartPickTarget: (lever) => {
        this.editorCanvas.startTargetPickMode(lever);
        this.showToast('Click any tile on canvas to link to this lever!', 'info');
      },
      onTestToggle: (lever) => {
        lever.state = !lever.state;
        for (const target of (lever.targets || [])) {
          if (target.action === 'toggle_tile' || !target.action) {
            const layerName = target.layer === 'overhead' ? 'overhead' : 'ground';
            const layer = this.level.layers[layerName];
            if (layer && layer[target.y] && layer[target.y][target.x] !== undefined) {
              layer[target.y][target.x] = lever.state ? (target.stateA ?? 0) : (target.stateB ?? 1);
            }
          }
        }
        this.pushHistory();
        this.autoSave();
        this.updateValidationState();
        this.editorCanvas.render();
        this.showToast(`Mechanism "${lever.name || lever.id}" toggled to ${lever.state ? 'ACTIVE' : 'INACTIVE'}!`, 'info');
      },
    });
  }

  initUI() { return _initUI(this); }
  initMiniMap() { return _initMiniMap(this); }
  updateMiniMap() { return _updateMiniMap(this); }
  initPerspectiveControls() { return _initPerspectiveControls(this); }
  togglePerspective() { return _togglePerspective(this); }
  updatePerspectiveUI(mode) { return _updatePerspectiveUI(this, mode); }
  initSidebarCategoryAndSearch() { return _initSidebarCategoryAndSearch(this); }
  setBrushSize(size) {
    const s = Math.max(1, Math.min(5, parseInt(size, 10) || 1));
    document.querySelectorAll('.brush-size-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === s);
    });
    const label = document.getElementById('brush-size-label');
    if (label) label.textContent = `${s}x${s}`;
    this.editorCanvas?.setBrushSize(s);
    this.showToast(`Brush size: ${s}x${s}`, 'info', 1000);
  }

  updateZoomBadge() {
    const badge = document.getElementById('zoom-badge');
    if (badge && this.editorCanvas) {
      badge.textContent = `${Math.round(this.editorCanvas.zoom * 100)}%`;
    }
  }

  initKeyboardShortcuts() { return _initKeyboardShortcuts(this); }
  selectToolBtn(toolName) {
    const btn = document.querySelector(`.palette-btn[data-tool="${toolName}"]`);
    if (btn) btn.click();
  }

  initSettingsModal() { return _initSettingsModal(this); }
  loadPresetLevel(presetId, asCopy = false) { return _loadPresetLevel(this, presetId, asCopy); }
  openProjectsModal() { return _openProjectsModal(this); }
  renderProjectsModalContent() { return _renderProjectsModalContent(this); }
  renderOfficialPresets(filterCategory = 'all', searchTerm = '') { return _renderOfficialPresets(this, filterCategory, searchTerm); }
  renderSavedProjects() { return _renderSavedProjects(this); }
  quickSaveProject() { return _quickSaveProject(this); }
  createNewLevel(width, height, title) { return _createNewLevel(this, width, height, title); }
  openValidationModal() { return _openValidationModal(this); }
  updateValidationState() { return _updateValidationState(this); }
  renderValidationModalContent() { return _renderValidationModalContent(this); }
  jumpToCoordinate(x, y, z = 0, message = '', type = 'error') { return _jumpToCoordinate(this, x, y, z, message, type); }
  runAutoFix() { return _runAutoFix(this); }
  loadLevel(levelData) { return _loadLevel(this, levelData); }
  updateStatusBarTelemetry() { return _updateStatusBarTelemetry(this); }
  playTest(customTestParams = null) { return _playTest(this, customTestParams); }
  executePlayTest(customTestParams = null) { return _executePlayTest(this, customTestParams); }
  openPlaytestModal() { return _openPlaytestModal(this); }
  openGuideModal() { return _openGuideModal(this); }
  openGeneratorModal() { return _openGeneratorModal(this); }
  closeGeneratorModal() { return _closeGeneratorModal(this); }
  generateProceduralMaze() { return _generateProceduralMaze(this); }
  renderCustomPrefabs() { return _renderCustomPrefabs(this); }
  openSavePrefabModal() { return _openSavePrefabModal(this); }
  closeSavePrefabModal() { return _closeSavePrefabModal(this); }
  saveCustomPrefabFromModal() { return _saveCustomPrefabFromModal(this); }
  autoSave() {
    StorageManager.saveEditorDraft(this.level);
  }

  pushHistory() { return _pushHistory(this); }
  canUndo() { return _canUndo(this); }
  canRedo() { return _canRedo(this); }
  getHistoryState() { return _getHistoryState(this); }
  clearHistory() { return _clearHistory(this); }
  undo() { return _undo(this); }
  redo() { return _redo(this); }
  applyHistorySnapshot(snapshotJson) { return _applyHistorySnapshot(this, snapshotJson); }
  updateUndoRedoButtons() { return _updateUndoRedoButtons(this); }

  showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    container.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
