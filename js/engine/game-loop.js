/**
 * Game Loop & State Coordinator
 * Ties together input, physics/collision, entities, camera, fog, and rendering.
 */

import { TILES, KEY_CODES, ELEVATION, ENTITY_TYPES, SCREEN_TO_WORLD_DELTAS, isApproachAllowed, MOUSE_MOVE_MODES, getKeyCodesForPreset } from '../core/constants.js';
import { globalEvents } from '../core/events.js';
import { CollisionEngine } from './collision.js';
import { Key } from '../entities/key.js';
import { Door } from '../entities/door.js';
import { Lever } from '../entities/lever.js';
import { Teleporter } from '../entities/teleporter.js';
import { TimedHazard, Patroller } from '../entities/hazard.js';
import { PuzzleGate } from '../entities/puzzle-gate.js';
import { Signpost } from '../entities/signpost.js';
import { WallDecor } from '../entities/wall-decor.js';
import { Checkpoint } from '../entities/checkpoint.js';
import { Collectible } from '../entities/collectible.js';
import { Pedestal } from '../entities/pedestal.js';
import { RiddleItem } from '../entities/riddle-item.js';
import { Player } from '../entities/player.js';
import { Camera } from './camera.js';
import { FogOfWar } from './fog.js';
import { GameRenderer } from './renderer.js';
import { Minimap } from './minimap.js';
import { StorageManager } from '../core/storage.js';
import { DebugLogger } from './debug-logger.js';
import { PuzzleModal } from '../ui/puzzle-modal.js';
import { assetLoader } from '../core/asset-loader.js';
import { audioFX } from '../ui/audio-fx.js';
import { InputManager, GAME_COMMANDS } from './input-manager.js';
import { GameStateManager } from './game-state-manager.js';
import { MovementController } from './movement-controller.js';
import { InteractionDispatcher } from './interaction-dispatcher.js';
import {
  GamePresenter,
  recordJournalEntry,
  getJournalEntries,
  getDebugLogJSON,
  downloadDebugLog,
  getReplayPayload,
  downloadReplay,
  notifyUI,
  render,
} from './loop/game-presenter.js';
import {
  bindInputs,
  destroy,
} from './loop/input-binding.js';
import {
  createEntities,
  initEntities,
  calculateTotalSecrets,
  calculatePerformanceScore,
  initActiveRoom,
  snapshotCurrentRoom,
  transitionToRoom,
  getMatchingExit,
  restartLevel,
  handleVictory,
} from './loop/room-and-lifecycle.js';
import {
  tryMoveDirection,
  processPlayerMovement,
  findPathTo,
  tryMove,
  processFreePanMovement,
} from './loop/movement-and-pathfinding.js';
import {
  handleCellArrival,
  handleTeleport,
  handleHazardHit,
} from './loop/cell-arrival-and-hazards.js';
import {
  getAllAvailableInteractions,
  getAvailableInteraction,
  checkContextualInteraction,
  openPuzzleGateModal,
  executeInteraction,
  handleManualInteract,
  triggerInteract,
  closeDisambiguation,
  evaluateRiddleGroup,
} from './loop/interaction-engine.js';

export class GameLoop {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.mainCanvas
   * @param {HTMLCanvasElement} options.minimapCanvas
   * @param {object} options.level
   * @param {object} [options.uiCallbacks]
   */
  constructor(optionsOrLevel, maybeMainCanvas, maybeMinimapCanvas, maybeUiCallbacks = {}) {
    let mainCanvas, minimapCanvas, level, uiCallbacks;
    if (optionsOrLevel && optionsOrLevel.mainCanvas) {
      ({ mainCanvas, minimapCanvas, level, uiCallbacks = {} } = optionsOrLevel);
    } else {
      level = optionsOrLevel;
      mainCanvas = maybeMainCanvas;
      minimapCanvas = maybeMinimapCanvas;
      uiCallbacks = maybeUiCallbacks;
    }
    this.mainCanvas = mainCanvas;
    this.canvas = mainCanvas;
    this.minimapCanvas = minimapCanvas;
    this.autoMovePath = null;
    this.clickTarget = null;
    this.level = JSON.parse(JSON.stringify(level));
    this.uiCallbacks = uiCallbacks || {};
    this.presenter = new GamePresenter(this.uiCallbacks);

    // Telemetry & Debug Logger
    this.logger = new DebugLogger(this.level);
    this.logger.log('game:start', {
      spawn: {
        x: this.level.spawn?.x ?? 1,
        y: this.level.spawn?.y ?? 1,
        elevation: this.level.spawn?.elevation || 0,
      },
    }, 0);

    // Sub-controllers adhering to SRP & ADR-0035
    this.stateManager = new GameStateManager({
      level: this.level,
      logger: this.logger,
      uiCallbacks: this.uiCallbacks,
    });
    this.movementController = new MovementController({ gameLoop: this });
    this.interactionDispatcher = new InteractionDispatcher({ gameLoop: this });

    this.isRunning = false;
    this.isPaused = false;
    this.isWon = false;
    this.lastTime = 0;
    this.elapsedTime = 0; // in milliseconds

    // Multi-Room State Management
    this.roomStates = {};

    this.activeRoomId = null;
    this.currentRoom = null;
    this.lastRoomTransitionTime = -10000;
    this.lastRoomSpawn = null;
    this.isMultiRoom = Boolean(this.level.rooms && Object.keys(this.level.rooms).length > 0);

    let initialRoomDef = null;
    if (this.isMultiRoom) {
      this.activeRoomId = this.level.initialRoom || Object.keys(this.level.rooms)[0];
      initialRoomDef = this.level.rooms[this.activeRoomId];
      if (initialRoomDef) {
        this.currentRoom = initialRoomDef;
        this.level.dimensions = initialRoomDef.dimensions || this.level.dimensions;
        this.level.theme = initialRoomDef.theme || this.level.theme;
        this.level.backgroundArt = initialRoomDef.backgroundArt || this.level.backgroundArt || null;
        this.level.exits = initialRoomDef.exits || (initialRoomDef.exit ? [initialRoomDef.exit] : []);
        this.level.exit = this.level.exits[0] || null;
      }
    }

    // Subsystems
    const tileSize = this.level.config?.tileSize || 36;
    this.tileSize = tileSize;
    const initialZoom = 1.0;
    this.camera = new Camera(mainCanvas.width, mainCanvas.height, tileSize, initialZoom);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--camera-zoom', String(this.camera.zoom));
    }
    this.fog = this.level.config?.fogOfWar
      ? new FogOfWar(this.level.dimensions.width, this.level.dimensions.height)
      : null;
    if (this.fog && this.level.config?.mapRevealed) {
      this.fog.reset(true);
    }
    const savedPerspective = StorageManager.getSetting('perspective');
    const initialPerspective = savedPerspective || this.level.config?.viewPerspective || 'angled';
    this.renderer = new GameRenderer(mainCanvas);
    this.renderer.setPerspective(initialPerspective);
    if (mainCanvas && minimapCanvas === mainCanvas) {
      console.warn('[MazeGame:GameLoop] minimapCanvas cannot be the same element as mainCanvas; ignoring minimapCanvas.');
      minimapCanvas = null;
    }
    this.minimap = minimapCanvas ? new Minimap(minimapCanvas) : null;

    // Asynchronously preload vector assets in browser environment
    if (typeof fetch === 'function' && typeof window !== 'undefined') {
      const theme = this.level.config?.theme || 'dungeon';
      assetLoader.preloadTheme(theme).catch(() => {});
      assetLoader.loadManifest('assets/manifest.json').then(() => {
        assetLoader.preloadTheme(theme).catch(() => {});
      }).catch(() => {});
    }

    // Determine effective spawn coordinates (custom test spawn takes precedence in playtest mode)
    const effectiveSpawnX = this.level.testSpawn?.x ?? initialRoomDef?.spawn?.x ?? this.level.spawn?.x ?? 1;
    const effectiveSpawnY = this.level.testSpawn?.y ?? initialRoomDef?.spawn?.y ?? this.level.spawn?.y ?? 1;
    const effectiveElevation = this.level.testSpawn?.elevation ?? initialRoomDef?.spawn?.elevation ?? this.level.spawn?.elevation ?? 0;
    const initialInventory = Array.isArray(this.level.testInventory) ? [...this.level.testInventory] : [];

    // Instantiate Player
    this.player = new Player(
      effectiveSpawnX,
      effectiveSpawnY,
      effectiveElevation,
      tileSize,
      initialInventory
    );

    // Instantiate Entities & Room Layers
    if (this.isMultiRoom && initialRoomDef) {
      this.level.layers = JSON.parse(JSON.stringify(initialRoomDef.layers));
      this.entities = this.createEntities(initialRoomDef.entities || []);
      this.snapshotCurrentRoom();
    } else {
      this.entities = [];
      this.initEntities();
    }

    // Input state
    const savedKeybindingPreset = StorageManager.getSetting('keybinding_preset', 'wasd_arrows');
    const explicitMode = (optionsOrLevel && typeof optionsOrLevel === 'object' && optionsOrLevel.mainCanvas) ? optionsOrLevel.mouseMoveMode : undefined;
    this.mouseMoveMode = explicitMode ?? StorageManager.getSetting('mouse_move_mode', MOUSE_MOVE_MODES.CLICK_PATH);
    this.inputManager = new InputManager({
      hotkeysEnabled: this.areHotkeysEnabled(),
      keybindingPreset: savedKeybindingPreset,
    });
    this.keysDown = this.inputManager.keysDown;
    this.panVelocity = { x: 0, y: 0 };
    this.isDraggingMinimap = false;

    // React to live control settings changes (BL-100)
    globalEvents.on('settings:controls_changed', ({ keybindingPreset, mouseMoveMode }) => {
      if (keybindingPreset && this.inputManager) {
        this.inputManager.setKeybindingPreset(keybindingPreset);
      }
      if (mouseMoveMode) {
        this.mouseMoveMode = mouseMoveMode;
      }
    });

    // Checkpoint & snapshot state
    this.activeCheckpoint = null;
    this.checkpointSnapshot = null;

    // Snap camera to spawn
    this.camera.snapTo(
      this.player.worldX,
      this.player.worldY,
      this.level.dimensions.width,
      this.level.dimensions.height
    );

    // Puzzle modal state
    this.puzzleModal = new PuzzleModal();
    this.isPuzzleOpen = false;

    // Initial fog update
    this.updateFog();

    // Bind listeners
    this.bindInputs();
    this.notifyUI();
  }

  // State delegation accessors for 100% backward compatibility (BL-56, ADR-0035)

  get isPaused() { return this.stateManager ? this.stateManager.isPaused : false; }

  set isPaused(v) { if (this.stateManager) this.stateManager.isPaused = v; }

  get obscuringOverlays() { return this.stateManager ? this.stateManager.obscuringOverlays : (this._obscuringOverlays || (this._obscuringOverlays = new Set())); }

  set obscuringOverlays(v) { if (this.stateManager) this.stateManager.obscuringOverlays = v; else this._obscuringOverlays = v; }

  get isWon() { return this.stateManager ? this.stateManager.isWon : false; }

  set isWon(v) { if (this.stateManager) this.stateManager.isWon = v; }

  get elapsedTime() { return this.stateManager ? this.stateManager.elapsedTime : 0; }

  set elapsedTime(v) { if (this.stateManager) this.stateManager.elapsedTime = v; }

  get revealedSecrets() { return this.stateManager ? this.stateManager.revealedSecrets : new Set(); }

  set revealedSecrets(v) { if (this.stateManager) this.stateManager.revealedSecrets = v; }

  get secretsFound() { return this.stateManager ? this.stateManager.secretsFound : 0; }

  set secretsFound(v) { if (this.stateManager) this.stateManager.secretsFound = v; }

  get totalSecrets() { return this.stateManager ? this.stateManager.totalSecrets : 0; }

  set totalSecrets(v) { if (this.stateManager) this.stateManager.totalSecrets = v; }

  get hazardHits() { return this.stateManager ? this.stateManager.hazardHits : 0; }

  set hazardHits(v) { if (this.stateManager) this.stateManager.hazardHits = v; }

  get levelJournal() { return this.stateManager ? this.stateManager.levelJournal : []; }

  set levelJournal(v) { if (this.stateManager) this.stateManager.levelJournal = v; }

  get isDisambiguating() { return this.interactionDispatcher ? this.interactionDispatcher.isDisambiguating : false; }

  set isDisambiguating(v) { if (this.interactionDispatcher) this.interactionDispatcher.isDisambiguating = v; }

  createEntities(entityDefs) { return createEntities(this, entityDefs); }

  initEntities() { return initEntities(this); }

  calculateTotalSecrets() { return calculateTotalSecrets(this); }

  calculatePerformanceScore(stats) { return calculatePerformanceScore(this, stats); }

  /**
   * Toggle perspective between angled 2.5D and flat top-down
   */
  togglePerspective() {
    const current = this.renderer.perspective || 'angled';
    const next = current === 'angled' ? 'topdown' : 'angled';
    this.renderer.setPerspective(next);
    StorageManager.setSetting('perspective', next);
    globalEvents.emit('perspective:toggled', { mode: next });
    if (this.uiCallbacks.onPerspectiveChange) {
      this.uiCallbacks.onPerspectiveChange(next);
    }
  }

  /**
   * Rotate world camera 90 degrees counter-clockwise
   */
  rotateLeft() {
    if (!this.camera) return;
    const prevAngle = this.camera.getDiscreteRotation();
    this.camera.rotateLeft();
    const newAngle = this.camera.getDiscreteRotation();
    if (this.logger) {
      this.logger.logCameraRotation({ fromAngle: prevAngle, toAngle: newAngle, elapsedMs: this.elapsedTime });
    }
    this.notifyUI();
    if (typeof window !== 'undefined' && window.audioFX?.playClick) {
      window.audioFX.playClick();
    }
    globalEvents.emit('camera:rotated', {
      rotation: this.camera.rotation,
      discreteRotation: this.camera.getDiscreteRotation(),
      heading: this.camera.getCompassHeading(),
    });
  }

  /**
   * Rotate world camera 90 degrees clockwise
   */
  rotateRight() {
    if (!this.camera) return;
    const prevAngle = this.camera.getDiscreteRotation();
    this.camera.rotateRight();
    const newAngle = this.camera.getDiscreteRotation();
    if (this.logger) {
      this.logger.logCameraRotation({ fromAngle: prevAngle, toAngle: newAngle, elapsedMs: this.elapsedTime });
    }
    this.notifyUI();
    if (typeof window !== 'undefined' && window.audioFX?.playClick) {
      window.audioFX.playClick();
    }
    globalEvents.emit('camera:rotated', {
      rotation: this.camera.rotation,
      discreteRotation: this.camera.getDiscreteRotation(),
      heading: this.camera.getCompassHeading(),
    });
  }

  /**
   * Set viewport zoom level
   * @param {number} level
   * @param {boolean} [snap=false]
   * @returns {number}
   */
  setZoom(level, snap = false) {
    if (!this.camera) return 1.0;
    const newZoom = this.camera.setZoom(level, snap);
    this.tileSize = this.camera.tileSize;

    if (this.player && typeof this.player.setTileSize === 'function') {
      this.player.setTileSize(this.tileSize);
    }
    if (this.entities) {
      for (const ent of this.entities) {
        if (typeof ent.setTileSize === 'function') {
          ent.setTileSize(this.tileSize);
        }
      }
    }
    if (this.camera.mode === 'follow' && this.player && this.level?.dimensions) {
      this.camera.snapTo(
        this.player.worldX,
        this.player.worldY,
        this.level.dimensions.width,
        this.level.dimensions.height
      );
    }

    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--camera-zoom', String(newZoom));
    }
    this.notifyUI();
    globalEvents.emit('camera:zoom_changed', {
      zoom: newZoom,
      tileSize: this.camera.tileSize,
    });
    return newZoom;
  }

  /**
   * Zoom in to next discrete step
   * @returns {number}
   */
  zoomIn() {
    if (!this.camera) return 1.0;
    const newZoom = this.camera.zoomIn();
    return this.setZoom(newZoom);
  }

  /**
   * Zoom out to previous discrete step
   * @returns {number}
   */
  zoomOut() {
    if (!this.camera) return 1.0;
    const newZoom = this.camera.zoomOut();
    return this.setZoom(newZoom);
  }

  /**
   * Reset zoom to default 1.0x
   * @returns {number}
   */
  resetZoom() {
    if (!this.camera) return 1.0;
    const newZoom = this.camera.resetZoom();
    return this.setZoom(newZoom);
  }

  /**
   * Toggle between Tap to Move (BFS pathfinding) and Hold & Drag to Steer (BL-116)
   * @returns {string} The new mode ('click_path' | 'drag_only')
   */
  toggleTouchNavigationMode() {
    const nextMode = this.mouseMoveMode === MOUSE_MOVE_MODES.DRAG_ONLY
      ? MOUSE_MOVE_MODES.CLICK_PATH
      : MOUSE_MOVE_MODES.DRAG_ONLY;
    this.mouseMoveMode = nextMode;
    StorageManager.setSetting('mouse_move_mode', nextMode);
    globalEvents.emit('settings:controls_changed', {
      keybindingPreset: this.inputManager?.keybindingPreset || 'wasd_arrows',
      mouseMoveMode: nextMode,
    });
    return nextMode;
  }

  initActiveRoom(roomId, spawnOverride = null, shouldSnapshot = true) { return initActiveRoom(this, roomId, spawnOverride, shouldSnapshot); }

  snapshotCurrentRoom() { return snapshotCurrentRoom(this); }

  transitionToRoom(targetRoomId, targetSpawn = null, force = false) { return transitionToRoom(this, targetRoomId, targetSpawn, force); }

  getMatchingExit(px, py, pe) { return getMatchingExit(this, px, py, pe); }

  tryMoveDirection(direction) { return tryMoveDirection(this, direction); }

  /**
   * Check whether single-letter shortcut hotkeys (Q, R, T, M, V) are enabled.
   * If false, the game operates in Simple Keyboard Mode (WASD/Arrows + Space/Enter only).
   * @returns {boolean}
   */
  areHotkeysEnabled() {
    const hotkeysEnabled = StorageManager.getSetting('hotkeys_enabled', true);
    const simpleMode = StorageManager.getSetting('simple_keyboard_mode', false);
    return !!hotkeysEnabled && !simpleMode;
  }

  /**
   * Toggle or set single-letter hotkeys on or off.
   * @param {boolean} enabled
   */
  setHotkeysEnabled(enabled) {
    const val = !!enabled;
    StorageManager.setSetting('hotkeys_enabled', val);
    StorageManager.setSetting('simple_keyboard_mode', !val);
    if (this.inputManager) {
      this.inputManager.setHotkeysEnabled(val);
    }
    globalEvents.emit('hotkeys:toggled', { enabled: val });
    if (typeof this.uiCallbacks.onHotkeysChanged === 'function') {
      this.uiCallbacks.onHotkeysChanged(val);
    }
  }

  bindInputs() { return bindInputs(this); }

  destroy() { return destroy(this); }

  /**
   * Toggle between player follow and free pan
   */
  toggleFreePan() {
    if (!this.level.config.allowFreePan) return;
    const nextMode = this.camera.mode === 'follow' ? 'freepan' : 'follow';
    this.camera.setMode(nextMode);
    globalEvents.emit('freepan:toggled', { mode: nextMode });
    if (this.uiCallbacks.onFreePanChange) {
      this.uiCallbacks.onFreePanChange(nextMode);
    }
  }

  /**
   * Pan camera to minimap point
   */
  panToMinimapClick(e) {
    if (!this.minimap) return;
    const { gridX, gridY } = this.minimap.mapClickToGrid(e.clientX, e.clientY, this.level, this.player);
    const tileSize = this.camera.tileSize;
    this.camera.setMode('freepan');
    this.camera.x = gridX * tileSize + tileSize / 2;
    this.camera.y = gridY * tileSize + tileSize / 2;
    this.camera.clampToBounds(this.level.dimensions.width, this.level.dimensions.height);
    if (this.uiCallbacks.onFreePanChange) {
      this.uiCallbacks.onFreePanChange('freepan');
    }
  }

  /**
   * Start the game loop
   */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    try {
      const theme = this.level?.config?.theme || this.level?.theme || 'dungeon';
      audioFX.startAmbience(theme);
    } catch {}
    console.info(
      `[MazeGame:Engine] Game loop started for level "${this.level.title}" (ID: ${this.level.id}) | Dimensions: ${this.level.dimensions.width}x${this.level.dimensions.height} | Entities: ${this.entities.length}`
    );
    this.loop(this.lastTime);
  }

  /**
   * Stop the game loop
   */
  stop() {
    this.isRunning = false;
    try {
      audioFX.pauseAmbience();
    } catch {}
    console.info('[MazeGame:Engine] Game loop stopped');
  }

  restartLevel() { return restartLevel(this); }

  /**
   * Main animation frame loop
   */
  loop(currentTime) {
    if (!this.isRunning) return;

    try {
      const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000);
      this.lastTime = currentTime;

      if (!this.isPaused && !this.isWon) {
        this.elapsedTime += dt * 1000;
        this.update(dt);
      }

      this.render(dt);
    } catch (err) {
      console.error('[MazeGame:Engine] Exception inside animation loop:', err);
      if (this.logger) {
        this.logger.logError({
          message: err.message || 'GameLoop iteration error',
          stack: err.stack,
          source: 'animation_frame_loop',
          elapsedMs: this.elapsedTime,
        });
      }
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  /**
   * Game state updates
   */
  update(dt) {
    if (this.isPuzzleOpen) return;

    // 1. Process continuous movement input
    this.processPlayerMovement();

    // 2. Process Free-Pan manual camera panning
    if (this.camera.mode === 'freepan') {
      this.processFreePanMovement(dt);
    }

    // 3. Update Player
    const prevGridX = this.player.gridX;
    const prevGridY = this.player.gridY;
    const prevElevation = this.player.elevation;

    this.player.update(dt);

    // If player just finished a step onto a new cell
    if (!this.player.isMoving && (prevGridX !== this.player.gridX || prevGridY !== this.player.gridY || prevElevation !== this.player.elevation)) {
      if (prevElevation !== this.player.elevation) {
        this.logger.logElevationChange({
          fromElevation: prevElevation,
          toElevation: this.player.elevation,
          atX: this.player.gridX,
          atY: this.player.gridY,
          triggerTile: this.level.layers.ground[this.player.gridY]?.[this.player.gridX],
          elapsedMs: this.elapsedTime,
        });
      }

      this.logger.logStepCompleted({
        stepIndex: this.player.stepsTaken,
        x: this.player.gridX,
        y: this.player.gridY,
        elevation: this.player.elevation,
        facing: this.player.facing,
        elapsedMs: this.elapsedTime,
      });

      this.handleCellArrival();
    }

    // 4. Update Entities and check dynamic hazard collisions
    for (const entity of this.entities) {
      entity.update(dt);

      if (entity.type === ENTITY_TYPES.PATROLLER) {
        if (entity.checkCollision(this.player.worldX, this.player.worldY, this.player.elevation, this.camera.tileSize)) {
          this.handleHazardHit(entity);
        }
      } else if (entity.type === ENTITY_TYPES.HAZARD) {
        if (entity.isLethalAt(this.player.gridX, this.player.gridY, this.player.elevation)) {
          this.handleHazardHit(entity);
        }
      }
    }

    // 5. Update Camera
    this.camera.update(
      this.player.worldX,
      this.player.worldY,
      dt,
      this.level.dimensions.width,
      this.level.dimensions.height
    );

    // 6. Update Fog
    this.updateFog();

    // 7. Check Victory Condition or Room Transition (Player must match exit coordinates and elevation)
    if (!this.isWon && !this.player.isMoving) {
      if (this.lastRoomSpawn && this.player.gridX === this.lastRoomSpawn.x && this.player.gridY === this.lastRoomSpawn.y && this.player.elevation === this.lastRoomSpawn.elevation) {
        // Player is still standing on the arrival spawn tile; guard against instant teleport loops
      } else {
        this.lastRoomSpawn = null;
        const matchingExit = this.getMatchingExit(this.player.gridX, this.player.gridY, this.player.elevation);
        if (matchingExit) {
          if (matchingExit.targetRoom) {
            this.transitionToRoom(matchingExit.targetRoom, matchingExit.targetSpawn);
          } else {
            this.handleVictory(matchingExit);
          }
        }
      }
    }

    // 8. Check for available contextual interaction (BL-42, BL-85, BL-91)
    this.checkContextualInteraction();
  }

  processPlayerMovement() { return processPlayerMovement(this); }

  findPathTo(targetX, targetY) { return findPathTo(this, targetX, targetY); }

  getAllAvailableInteractions() { return getAllAvailableInteractions(this); }

  getAvailableInteraction() { return getAvailableInteraction(this); }

  checkContextualInteraction() { return checkContextualInteraction(this); }

  tryMove(targetX, targetY) { return tryMove(this, targetX, targetY); }

  processFreePanMovement(dt) { return processFreePanMovement(this, dt); }

  handleCellArrival() { return handleCellArrival(this); }

  handleTeleport(teleporter, dest) { return handleTeleport(this, teleporter, dest); }

  handleHazardHit(hazard) { return handleHazardHit(this, hazard); }

  openPuzzleGateModal(puzzleGate) { return openPuzzleGateModal(this, puzzleGate); }

  executeInteraction(candidate) { return executeInteraction(this, candidate); }

  handleManualInteract(target = 1) { return handleManualInteract(this, target); }

  triggerInteract() { return triggerInteract(this); }

  closeDisambiguation() { return closeDisambiguation(this); }

  /**
   * Pause gameplay simulation (timer, entity ticks, movement)
   */
  pause() {
    if (this.stateManager) {
      this.stateManager.pause();
      return;
    }
    this.isPaused = true;
    globalEvents.emit('game:paused');
  }

  /**
   * Resume gameplay simulation
   */
  resume() {
    if (this.stateManager) {
      this.stateManager.resume();
      return;
    }
    this.isPaused = false;
    this.lastTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    globalEvents.emit('game:resumed');
  }

  /**
   * Automatically pause or resume gameplay when an obscuring modal or overlay covers the maze view (BL-92, ADR-0010)
   * @param {boolean} obscured Whether the view is now obscured
   * @param {string} [overlayId='overlay'] Identifier for the obscuring UI element
   */
  setObscured(obscured, overlayId = 'overlay') {
    if (this.stateManager) {
      this.stateManager.setObscured(obscured, overlayId);
      return;
    }
    if (!this.obscuringOverlays) {
      this.obscuringOverlays = new Set();
    }
    if (obscured) {
      this.obscuringOverlays.add(overlayId);
      this.isPaused = true;
      globalEvents.emit('game:paused', { reason: `obscured:${overlayId}` });
    } else {
      this.obscuringOverlays.delete(overlayId);
      if (this.obscuringOverlays.size === 0) {
        this.isPaused = false;
        this.lastTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        globalEvents.emit('game:resumed', { reason: `unobscured:${overlayId}` });
      }
    }
  }

  evaluateRiddleGroup(groupId) { return evaluateRiddleGroup(this, groupId); }

  recordJournalEntry(entry) { return recordJournalEntry(this, entry); }

  getJournalEntries() { return getJournalEntries(this); }

  /**
   * Update fog raycasting
   */
  updateFog() {
    if (this.fog && this.level.config.fogOfWar) {
      this.fog.update(
        this.player.gridX,
        this.player.gridY,
        this.player.elevation,
        this.level.layers.ground,
        this.level.layers.overhead,
        this.getEffectiveViewRadius(),
        this.revealedSecrets
      );
    }
  }

  /**
   * Get effective fog-of-war vision radius (expanded by +3 when holding torch)
   * @returns {number}
   */
  getEffectiveViewRadius() {
    const baseRadius = this.level.config.viewRadius || 6;
    return baseRadius + (this.player && this.player.hasTorch && this.player.hasTorch() ? 3 : 0);
  }

  handleVictory(exit = null) { return handleVictory(this, exit); }

  getDebugLogJSON() { return getDebugLogJSON(this); }

  downloadDebugLog(customFilename) { return downloadDebugLog(this, customFilename); }

  getReplayPayload() { return getReplayPayload(this); }

  downloadReplay(customFilename) { return downloadReplay(this, customFilename); }

  notifyUI() { return notifyUI(this); }

  render(dt) { return render(this, dt); }
}
