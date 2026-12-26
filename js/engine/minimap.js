/**
 * Minimap HUD Canvas Renderer
 * Renders explored/visible maze layout, player location, exit portal, and provides click-to-pan.
 * Supports pinch-to-zoom (1.0x - 3.5x), drag-to-pan, and double-tap zoom toggle (BL-17).
 */

import { TILES, FOG_STATE, ENTITY_TYPES } from '../core/constants.js';
import { StorageManager } from '../core/storage.js';
import {
  renderTileCell as _renderTileCell,
  renderEntitiesPass as _renderEntitiesPass,
  renderRadarSweep as _renderRadarSweep,
  renderPlayerMarker as _renderPlayerMarker,
  renderTacticalFrame as _renderTacticalFrame,
  renderMinimap as _renderMinimap,
} from './minimap/minimap-renderer.js';

export class Minimap {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} [size=180]
   */
  constructor(canvas, size = 180) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = size;
    this.canvas.width = size;
    this.canvas.height = size;
    this.pulseTimer = 0;

    // Zoom & Pan State (BL-17)
    this.zoom = 1.0;
    this.minZoom = 1.0;
    this.maxZoom = 3.5;
    this.panX = 0; // Grid offset
    this.panY = 0;
  }

  /**
   * Set minimap zoom level
   * @param {number} zoom
   * @param {number|null} [focusGridX=null]
   * @param {number|null} [focusGridY=null]
   */
  setZoom(zoom, focusGridX = null, focusGridY = null) {
    const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    this.zoom = Math.round(clamped * 100) / 100;
    if (this.zoom <= this.minZoom + 0.01) {
      this.zoom = this.minZoom;
      this.panX = 0;
      this.panY = 0;
    }
  }

  /**
   * Increment minimap zoom by delta
   * @param {number} delta
   * @param {number|null} [focusGridX=null]
   * @param {number|null} [focusGridY=null]
   */
  zoomBy(delta, focusGridX = null, focusGridY = null) {
    this.setZoom(this.zoom + delta, focusGridX, focusGridY);
  }

  /**
   * Pan minimap view by grid offset
   * @param {number} deltaGridX
   * @param {number} deltaGridY
   * @param {object|null} [level=null]
   */
  panBy(deltaGridX, deltaGridY, level = null) {
    if (this.zoom <= 1.0) return;
    this.panX += deltaGridX;
    this.panY += deltaGridY;

    if (level && level.dimensions) {
      const maxPanW = (level.dimensions.width / 2);
      const maxPanH = (level.dimensions.height / 2);
      this.panX = Math.max(-maxPanW, Math.min(maxPanW, this.panX));
      this.panY = Math.max(-maxPanH, Math.min(maxPanH, this.panY));
    }
  }

  /**
   * Reset zoom and pan back to default 1.0x overview
   */
  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
  }

  /**
   * Helper to check if high contrast accessibility mode is enabled
   * @returns {boolean}
   */
  isHighContrast() {
    try {
      if (typeof document !== 'undefined' && document.body?.classList?.contains('high-contrast-mode')) {
        return true;
      }
      return StorageManager.getSetting('high_contrast', false) === true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Render individual tile on the minimap with 3D elevation and bridge awareness (BL-65)
   */
  renderTileCell(ctx, tile, x, y, px, py, w, h, vis, isSecret, isRevealed, hasOverhead, isHc) { return _renderTileCell(this, ctx, tile, x, y, px, py, w, h, vis, isSecret, isRevealed, hasOverhead, isHc); }

  /**
   * Render tactical entity indicators (Keys, Doors, Levers, Teleporters) on minimap (BL-65)
   */
  renderEntitiesPass(ctx, level, fog, toScreenFn, isHc) { return _renderEntitiesPass(this, ctx, level, fog, toScreenFn, isHc); }

  /**
   * Render atmospheric radar sweep wave emanating from player (BL-65)
   */
  renderRadarSweep(ctx, plX, plY) { return _renderRadarSweep(this, ctx, plX, plY); }

  /**
   * Render player location beacon with elevation awareness (BL-65)
   */
  renderPlayerMarker(ctx, plX, plY, radius, player, isHc) { return _renderPlayerMarker(this, ctx, plX, plY, radius, player, isHc); }

  /**
   * Render tactical HUD corner brackets (BL-65)
   */
  renderTacticalFrame(ctx, isHc) { return _renderTacticalFrame(this, ctx, isHc); }

  /**
   * Render the minimap with zoom and pan support (BL-17, BL-65)
   * @param {object} level
   * @param {Player} player
   * @param {FogOfWar} fog
   * @param {number} dt
   * @param {Set<string>|Array<string>} [revealedSecrets=null]
   */
  render(level, player, fog, dt = 0, revealedSecrets = null) { return _renderMinimap(this, level, player, fog, dt, revealedSecrets); }

  /**
   * Convert minimap click coordinates to maze grid coordinates with zoom awareness
   * @param {number} clientX
   * @param {number} clientY
   * @param {object} level
   * @param {Player|null} [player=null]
   * @returns {{ gridX: number, gridY: number }}
   */
  mapClickToGrid(clientX, clientY, level, player = null) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.size / (rect.width || 1);
    const scaleY = this.size / (rect.height || 1);

    const mapX = (clientX - rect.left) * scaleX;
    const mapY = (clientY - rect.top) * scaleY;
    const { width: mazeW, height: mazeH } = level.dimensions;

    if (this.zoom <= 1.01) {
      const gridX = Math.max(0, Math.min(mazeW - 1, Math.floor((mapX / this.size) * mazeW)));
      const gridY = Math.max(0, Math.min(mazeH - 1, Math.floor((mapY / this.size) * mazeH)));
      return { gridX, gridY };
    }

    const playerX = player ? player.gridX : mazeW / 2;
    const playerY = player ? player.gridY : mazeH / 2;
    const focusX = Math.max(0, Math.min(mazeW - 1, playerX + this.panX));
    const focusY = Math.max(0, Math.min(mazeH - 1, playerY + this.panY));

    const spanW = mazeW / this.zoom;
    const spanH = mazeH / this.zoom;
    const minGridX = focusX - spanW / 2;
    const minGridY = focusY - spanH / 2;

    const gridX = Math.max(0, Math.min(mazeW - 1, Math.floor(minGridX + (mapX / this.size) * spanW)));
    const gridY = Math.max(0, Math.min(mazeH - 1, Math.floor(minGridY + (mapY / this.size) * spanH)));

    return { gridX, gridY };
  }
}
