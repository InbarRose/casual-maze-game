/**
 * Level Editor Interactive Canvas Component
 */

import { TILES, LAYERS, THEMES, ENTITY_TYPES, VIEWPORT_ZOOM, getNextZoomStep, snapToClosestZoomStep } from '../core/constants.js';
import { PREFABS, stampPrefab, getCustomPrefab } from './prefabs.js';
import {
  getBrushCoordinates as _getBrushCoordinates,
  getLineCoordinates as _getLineCoordinates,
  findObjectAt as _findObjectAt,
  applyToolAt as _applyToolAt,
  floodFill as _floodFill,
} from './canvas/editor-canvas-tools.js';
import { renderEditorCanvas } from './canvas/editor-canvas-renderer.js';
import { renderEditorMiniMap, handleEditorMiniMapNavigation } from './canvas/editor-minimap-renderer.js';

export class EditorCanvas {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {object} options.level
   * @param {Function} options.onTilePaint
   * @param {Function} options.onEntityClick
   * @param {Function} options.onTargetTilePicked
   * @param {Function} options.onHoverCoord
   */
  constructor({
    canvas,
    level,
    onTilePaint,
    onEntityClick,
    onObjectMoved,
    onTargetTilePicked,
    onHoverCoord,
    onArchitectureSuggested,
  }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.level = level;

    this.onTilePaint = onTilePaint;
    this.onEntityClick = onEntityClick;
    this.onObjectMoved = onObjectMoved;
    this.onTargetTilePicked = onTargetTilePicked;
    this.onHoverCoord = onHoverCoord;
    this.onArchitectureSuggested = onArchitectureSuggested;

    // View state
    this.activeLayer = LAYERS.GROUND;
    this.currentTool = 'pencil'; // 'pencil' | 'line' | 'fill' | 'eraser' | 'select' | 'move' | 'pick_target' | 'prefab'
    this.brushSize = 1; // 1, 2, 3, 4, 5
    this.selectedTile = TILES.WALL;
    this.selectedEntity = null; // 'key' | 'door' | 'lever' | 'spawn' | 'exit'
    this.selectedPrefab = null; // 'bridge_crossing', 'vault_gate', etc. (BL-20)
    this.layerViewMode = 'focus'; // 'focus' | 'all' | 'solo' (BL-22)
    this.layerOpacity = 0.35;
    this.wiringLever = null; // When picking target

    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.baseTileSize = 32;

    this.isMouseDown = false;
    this.isPanning = false;
    this.isDraggingObject = false;
    this.draggedObject = null; // { type, ref, origX, origY, currentX, currentY, name, color, icon }
    this.isDrawingLine = false;
    this.lineStartPos = null; // { x, y }
    this.lastMousePos = { x: 0, y: 0 };
    this.hoverGridPos = { x: -1, y: -1 };
    this.lastPaintedGridPos = null;
    this.diagnosticPin = null; // { x, y, z, message, type, timestamp } (BL-75)
    this.perspective = '2d'; // '2d' | '2.5d' (BL-110)

    this.initEvents();
    this.centerInViewport();
  }

  /**
   * Set perspective mode ('2d' or '2.5d') (BL-110)
   * @param {'2d'|'2.5d'} mode
   */
  setPerspective(mode) {
    if (mode === '2d' || mode === '2.5d') {
      this.perspective = mode;
      this.render();
    }
  }

  /**
   * Toggle perspective mode between '2d' and '2.5d' (BL-110)
   * @returns {'2d'|'2.5d'} Active mode after toggling
   */
  togglePerspective() {
    this.perspective = this.perspective === '2.5d' ? '2d' : '2.5d';
    this.render();
    return this.perspective;
  }

  /**
   * Get current perspective mode ('2d' or '2.5d') (BL-110)
   * @returns {'2d'|'2.5d'}
   */
  getPerspective() {
    return this.perspective;
  }

  /**
   * Set active brush size (1x1 to 5x5)
   * @param {number} size
   */
  setBrushSize(size) {
    this.brushSize = Math.max(1, Math.min(5, parseInt(size, 10) || 1));
    this.render();
  }

  /**
   * Calculate all grid cells stamped by active brush around (centerX, centerY)
   * @param {number} centerX
   * @param {number} centerY
   * @param {number} [size=this.brushSize]
   * @returns {Array<{x: number, y: number}>}
   */
  getBrushCoordinates(centerX, centerY, size = this.brushSize) {
    return _getBrushCoordinates(this, centerX, centerY, size);
  }
  getLineCoordinates(x0, y0, x1, y1) {
    return _getLineCoordinates(this, x0, y0, x1, y1);
  }
  setZoom(newZoom) {
    const clamped = Math.max(0.15, Math.min(5.0, newZoom));
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    this.panX = centerX - (centerX - this.panX) * (clamped / this.zoom);
    this.panY = centerY - (centerY - this.panY) * (clamped / this.zoom);
    this.zoom = clamped;
    this.render();
  }

  /**
   * Zoom in to next discrete step
   * @returns {number}
   */
  zoomIn() {
    const nextStep = getNextZoomStep(this.zoom, 1);
    this.setZoom(nextStep);
    return this.zoom;
  }

  /**
   * Zoom out to previous discrete step
   * @returns {number}
   */
  zoomOut() {
    const nextStep = getNextZoomStep(this.zoom, -1);
    this.setZoom(nextStep);
    return this.zoom;
  }

  /**
   * Reset zoom to default 1.0x
   * @returns {number}
   */
  resetZoom() {
    this.setZoom(VIEWPORT_ZOOM.DEFAULT);
    return this.zoom;
  }

  /**
   * Fit entire maze grid inside canvas viewport
   */
  zoomToFit() {
    const totalW = this.level.dimensions.width * this.baseTileSize;
    const totalH = this.level.dimensions.height * this.baseTileSize;
    const pad = 48;
    const availableW = Math.max(100, this.canvas.width - pad * 2);
    const availableH = Math.max(100, this.canvas.height - pad * 2);

    const fitZoom = Math.max(0.15, Math.min(3.0, Math.min(availableW / totalW, availableH / totalH)));
    this.zoom = fitZoom;
    this.centerInViewport();
    this.render();
  }

  /**
   * Center the level grid inside the canvas viewport
   */
  centerInViewport() {
    const totalW = this.level.dimensions.width * this.baseTileSize * this.zoom;
    const totalH = this.level.dimensions.height * this.baseTileSize * this.zoom;
    this.panX = (this.canvas.width - totalW) / 2;
    this.panY = (this.canvas.height - totalH) / 2;
  }

  /**
   * Center the viewport on a specific grid tile (BL-75)
   * @param {number} gridX
   * @param {number} gridY
   */
  centerOnTile(gridX, gridY) {
    const effTile = this.getEffectiveTileSize();
    this.panX = Math.round((this.canvas.width / 2) - (gridX + 0.5) * effTile);
    this.panY = Math.round((this.canvas.height / 2) - (gridY + 0.5) * effTile);
    this.render();
  }

  /**
   * Set a temporary diagnostic issue pin to highlight on canvas (BL-75)
   * @param {{ x: number, y: number, z?: number, message: string, type?: 'error'|'warning'|'info' }} pinData
   */
  setDiagnosticPin(pinData) {
    if (!pinData || typeof pinData.x !== 'number' || typeof pinData.y !== 'number') {
      this.clearDiagnosticPin();
      return;
    }
    this.diagnosticPin = {
      x: pinData.x,
      y: pinData.y,
      z: pinData.z ?? 0,
      message: pinData.message || 'Issue detected',
      type: pinData.type || 'error',
      timestamp: Date.now(),
    };
    this.render();
  }

  /**
   * Clear active diagnostic pin (BL-75)
   */
  clearDiagnosticPin() {
    if (this.diagnosticPin) {
      this.diagnosticPin = null;
      this.render();
    }
  }

  /**
   * Update active level reference
   * @param {object} level
   */
  setLevel(level) {
    this.level = level;
    this.render();
  }

  /**
   * Set active layer ('ground' or 'overhead')
   * @param {'ground'|'overhead'} layer
   */
  setActiveLayer(layer) {
    this.activeLayer = layer;
    this.render();
  }

  /**
   * Set active architectural prefab for stamping (BL-20)
   * @param {string} prefabId
   */
  setPrefab(prefabId) {
    this.selectedPrefab = prefabId;
    this.currentTool = 'prefab';
    this.selectedEntity = null;
    this.canvas.style.cursor = 'crosshair';
    this.render();
  }

  /**
   * Set layer view display mode (BL-22)
   * @param {'focus'|'all'|'solo'} mode
   */
  setLayerViewMode(mode) {
    this.layerViewMode = mode;
    this.render();
  }

  /**
   * Set active drawing tool
   * @param {string} tool
   */
  setTool(tool) {
    this.currentTool = tool;
    if (tool !== 'prefab') {
      this.selectedPrefab = null;
    }
    this.canvas.style.cursor = tool === 'move' ? 'grab' : (tool === 'line' || tool === 'prefab' ? 'crosshair' : 'default');
  }

  /**
   * Find any interactive/movable object at coordinates
   * @param {number} gridX
   * @param {number} gridY
   * @returns {object|null}
   */
  findObjectAt(gridX, gridY) {
    return _findObjectAt(this, gridX, gridY);
  }
  setSelectedTile(tile) {
    this.selectedTile = tile;
    this.selectedEntity = null;
    this.selectedEntityData = null;
    this.selectedPrefab = null;
    this.currentTool = 'pencil';
    this.canvas.style.cursor = 'default';
  }

  /**
   * Set selected entity/special to place
   * @param {string} entityType
   * @param {object} [entityData]
   */
  setSelectedEntity(entityType, entityData = null) {
    this.selectedEntity = entityType;
    this.selectedEntityData = entityData;
    this.selectedPrefab = null;
    this.currentTool = 'pencil';
    this.canvas.style.cursor = 'default';
  }

  /**
   * Enter Target Pick Mode for a lever
   * @param {object} lever
   */
  startTargetPickMode(lever) {
    this.wiringLever = lever;
    this.currentTool = 'pick_target';
    this.canvas.style.cursor = 'crosshair';
    this.render();
  }

  cancelTargetPickMode() {
    this.wiringLever = null;
    this.currentTool = 'pencil';
    this.canvas.style.cursor = 'default';
    this.render();
  }

  /**
   * Initialize mouse and touch interaction handlers
   */
  initEvents() {
    if (this.canvas && typeof this.canvas.addEventListener === 'function') {
      this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
      this.canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Mobile & Tablet touch listeners (non-passive to lock browser pull-to-refresh & gestures)
      this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
      this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
      this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
      this.canvas.addEventListener('touchcancel', (e) => this.handleTouchEnd(e), { passive: false });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', (e) => this.handleMouseMove(e));
      window.addEventListener('mouseup', () => this.handleMouseUp());
    }
  }

  handleTouchStart(e) {
    if (e.touches && e.touches.length === 1) {
      if (e.cancelable) e.preventDefault();
      const touch = e.touches[0];
      this.handleMouseDown({
        clientX: touch.clientX,
        clientY: touch.clientY,
        button: 0,
      });
    }
  }

  handleTouchMove(e) {
    if (e.touches && e.touches.length === 1) {
      if (e.cancelable) e.preventDefault();
      const touch = e.touches[0];
      this.handleMouseMove({
        clientX: touch.clientX,
        clientY: touch.clientY,
      });
    }
  }

  handleTouchEnd(e) {
    if (this.isMouseDown || this.isPanning) {
      if (e.cancelable) e.preventDefault();
      this.handleMouseUp();
    }
  }

  getEffectiveTileSize() {
    return this.baseTileSize * this.zoom;
  }

  clientToGrid(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const canvasX = clientX - rect.left;
    const canvasY = clientY - rect.top;

    const effTile = this.getEffectiveTileSize();
    const gridX = Math.floor((canvasX - this.panX) / effTile);
    const gridY = Math.floor((canvasY - this.panY) / effTile);

    return { gridX, gridY };
  }

  handleMouseDown(e) {
    if (this.diagnosticPin) {
      this.clearDiagnosticPin();
    }
    const rect = this.canvas.getBoundingClientRect();
    this.lastMousePos = { x: e.clientX, y: e.clientY };

    // Middle click or Right click or Space+Click initiates Pan
    if (e.button === 1 || e.button === 2 || e.shiftKey || e.spaceKey) {
      this.isPanning = true;
      return;
    }

    if (e.button === 0) {
      this.isMouseDown = true;
      this.hasModifiedStroke = false;
      const { gridX, gridY } = this.clientToGrid(e.clientX, e.clientY);
      this.lastPaintedGridPos = { x: gridX, y: gridY };

      // Line / Wall Drawing Tool start
      if (this.currentTool === 'line') {
        const { width, height } = this.level.dimensions;
        if (gridX >= 0 && gridX < width && gridY >= 0 && gridY < height) {
          this.isDrawingLine = true;
          this.lineStartPos = { x: gridX, y: gridY };
          this.render();
        }
        return;
      }

      // Check Grab & Move tool OR Inspect tool on an object
      if (this.currentTool === 'move' || this.currentTool === 'select') {
        const obj = this.findObjectAt(gridX, gridY);
        if (obj) {
          this.isDraggingObject = true;
          this.draggedObject = {
            ...obj,
            origX: gridX,
            origY: gridY,
            currentX: gridX,
            currentY: gridY,
          };
          this.canvas.style.cursor = 'grabbing';
          this.render();
          return;
        }
      }

      this.applyToolAt(gridX, gridY, true);
    }
  }

  handleMouseMove(e) {
    const dx = e.clientX - this.lastMousePos.x;
    const dy = e.clientY - this.lastMousePos.y;
    this.lastMousePos = { x: e.clientX, y: e.clientY };

    if (this.isPanning) {
      this.panX += dx;
      this.panY += dy;
      this.render();
      return;
    }

    const { gridX, gridY } = this.clientToGrid(e.clientX, e.clientY);
    this.hoverGridPos = { x: gridX, y: gridY };
    const activeZ = this.activeLayer === LAYERS.OVERHEAD ? 1 : 0;

    if (this.onHoverCoord) {
      this.onHoverCoord(gridX, gridY, activeZ);
    }

    if (this.isDrawingLine && this.lineStartPos) {
      this.render();
      return;
    }

    if (this.isDraggingObject && this.draggedObject) {
      const { width, height } = this.level.dimensions;
      if (gridX >= 0 && gridX < width && gridY >= 0 && gridY < height) {
        if (gridX !== this.draggedObject.currentX || gridY !== this.draggedObject.currentY) {
          this.draggedObject.currentX = gridX;
          this.draggedObject.currentY = gridY;
          this.hasModifiedStroke = true;
        }
      }
      this.render();
      return;
    }

    if (this.currentTool === 'move') {
      const obj = this.findObjectAt(gridX, gridY);
      this.canvas.style.cursor = obj ? 'grab' : 'default';
    }

    if (this.isMouseDown && (this.currentTool === 'pencil' || this.currentTool === 'eraser')) {
      if (this.lastPaintedGridPos && (gridX !== this.lastPaintedGridPos.x || gridY !== this.lastPaintedGridPos.y)) {
        // Continuous Drag-to-Paint Smoothing (BL-19): Interpolate between consecutive drag positions
        const linePoints = this.getLineCoordinates(
          this.lastPaintedGridPos.x,
          this.lastPaintedGridPos.y,
          gridX,
          gridY
        );
        for (const pt of linePoints) {
          this.applyToolAt(pt.x, pt.y, false);
        }
        this.render();
        this.lastPaintedGridPos = { x: gridX, y: gridY };
      } else if (!this.lastPaintedGridPos) {
        this.applyToolAt(gridX, gridY, true);
        this.lastPaintedGridPos = { x: gridX, y: gridY };
      }
    } else {
      this.render();
    }
  }

  handleMouseUp() {
    const activeZ = this.activeLayer === LAYERS.OVERHEAD ? 1 : 0;

    // Finish Line Drawing Tool
    if (this.isDrawingLine && this.lineStartPos) {
      const x0 = this.lineStartPos.x;
      const y0 = this.lineStartPos.y;
      const x1 = this.hoverGridPos.x;
      const y1 = this.hoverGridPos.y;
      const { width, height } = this.level.dimensions;

      if (x1 >= 0 && x1 < width && y1 >= 0 && y1 < height) {
        const linePoints = this.getLineCoordinates(x0, y0, x1, y1);
        const layer = this.level.layers[this.activeLayer];
        let anyChanged = false;

        for (const pt of linePoints) {
          const stamp = this.getBrushCoordinates(pt.x, pt.y, this.brushSize);
          for (const cell of stamp) {
            if (layer[cell.y] && layer[cell.y][cell.x] !== undefined) {
              layer[cell.y][cell.x] = this.selectedTile;
              if (this.selectedTile === TILES.WALL) {
                this.level.entities = (this.level.entities || []).filter(e => !(e.x === cell.x && e.y === cell.y));
              }
              anyChanged = true;
            }
          }
        }

        console.info(`[MazeGame:Editor] Stamped line (${x0}, ${y0}, ${activeZ}) ➔ (${x1}, ${y1}, ${activeZ}) with tile "${this.selectedTile}" [Brush: ${this.brushSize}x${this.brushSize}]`);
        if (anyChanged && this.onTilePaint) {
          this.onTilePaint();
        }
      }

      this.isDrawingLine = false;
      this.lineStartPos = null;
      this.render();
      return;
    }

    if (this.isDraggingObject && this.draggedObject) {
      const { type, ref, origX, origY, origZ = (ref.z ?? ref.elevation ?? 0), currentX, currentY, name } = this.draggedObject;
      const didMove = currentX !== origX || currentY !== origY;
      const targetZ = activeZ;

      if (didMove) {
        // Apply relocation to the target object
        if (type === 'entity') {
          ref.x = currentX;
          ref.y = currentY;
          ref.z = targetZ;
          ref.elevation = targetZ;
        } else if (type === 'spawn') {
          this.level.spawn.x = currentX;
          this.level.spawn.y = currentY;
          this.level.spawn.z = targetZ;
          this.level.spawn.elevation = targetZ;
        } else if (type === 'test_spawn') {
          this.level.testSpawn.x = currentX;
          this.level.testSpawn.y = currentY;
          this.level.testSpawn.z = targetZ;
          this.level.testSpawn.elevation = targetZ;
        } else if (type === 'exit') {
          this.level.exit.x = currentX;
          this.level.exit.y = currentY;
          this.level.exit.z = targetZ;
          this.level.exit.elevation = targetZ;
        }

        console.info(`[MazeGame:Editor] Relocated ${name} from (${origX}, ${origY}, ${origZ}) to (${currentX}, ${currentY}, ${targetZ})`);

        if (this.onObjectMoved) {
          this.onObjectMoved(type, ref, origX, origY, currentX, currentY, targetZ);
        } else if (this.onTilePaint) {
          this.onTilePaint();
        }
      } else if (this.currentTool === 'select' && this.onEntityClick) {
        // If clicked in Inspect tool without moving, open inspector for entity/spawn/exit
        this.onEntityClick(type === 'entity' ? ref : { type, ...ref, x: origX, y: origY, z: origZ, elevation: origZ });
      }

      this.isDraggingObject = false;
      this.draggedObject = null;
      this.lastPaintedGridPos = null;
      this.canvas.style.cursor = this.currentTool === 'move' ? 'grab' : (this.currentTool === 'line' ? 'crosshair' : 'default');
      this.render();
      return;
    }

    if (this.isMouseDown && this.hasModifiedStroke) {
      if (this.onTilePaint) {
        this.onTilePaint();
      }
    }
    this.isMouseDown = false;
    this.isPanning = false;
    this.hasModifiedStroke = false;
    this.lastPaintedGridPos = null;
  }

  handleWheel(e) {
    e.preventDefault();
    if (e.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  /**
   * Apply selected tool action to coordinate
   * @param {number} gridX
   * @param {number} gridY
   * @param {boolean} [shouldRender=true] Whether to immediately re-render canvas
   */
  applyToolAt(gridX, gridY, shouldRender = true) {
    return _applyToolAt(this, gridX, gridY, shouldRender);
  }
  floodFill(startX, startY, targetVal) {
    return _floodFill(this, startX, startY, targetVal);
  }
  render() {
    return renderEditorCanvas(this);
  }

  isRamp(tile) {
    return tile === TILES.RAMP_N || tile === TILES.RAMP_S || tile === TILES.RAMP_E || tile === TILES.RAMP_W;
  }

  /**
   * Render overview radar mini-map into provided HTML canvas (BL-103)
   * @param {HTMLCanvasElement} miniCanvas
   */
  renderMiniMap(miniCanvas) {
    return renderEditorMiniMap(this, miniCanvas);
  }

  /**
   * Navigate editor canvas by clicking/dragging on mini-map (BL-103)
   * @param {number} clientX
   * @param {number} clientY
   * @param {HTMLCanvasElement} miniCanvas
   */
  handleMiniMapNavigation(clientX, clientY, miniCanvas) {
    return handleEditorMiniMapNavigation(this, clientX, clientY, miniCanvas);
  }
}
