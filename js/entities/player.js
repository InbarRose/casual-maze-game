/**
 * Player Entity
 * Handles position, elevation state, inventory, movement smoothing, and rendering.
 */

import { ELEVATION, DEFAULTS, EXPLORER_OUTFITS, CHARACTER_CUSTOMIZATION } from '../core/constants.js';
import { StorageManager } from '../core/storage.js';
import { renderAngledExplorer as drawAngledExplorer, renderTopDownExplorer as drawTopDownExplorer } from './player-renderer.js';

export class Player {
  /**
   * @param {number} startX Grid X
   * @param {number} startY Grid Y
   * @param {number} [startElevation=0]
   * @param {number} [tileSize=32]
   * @param {string[]} [initialInventory=[]]
   * @param {string} [outfitId=null]
   * @param {object} [customization=null]
   */
  constructor(startX = 1, startY = 1, startElevation = 0, tileSize = 32, initialInventory = [], outfitId = null, customization = null) {
    this.gridX = startX;
    this.gridY = startY;
    this.gridZ = startElevation;
    this.fromGridX = startX;
    this.fromGridY = startY;
    this.targetGridX = startX;
    this.targetGridY = startY;

    this.elevation = startElevation;
    this.targetElevation = startElevation;

    this.tileSize = tileSize;
    this.worldX = startX * tileSize + tileSize / 2;
    this.worldY = startY * tileSize + tileSize / 2;

    this.inventory = Array.isArray(initialInventory) ? [...initialInventory] : []; // Array of key IDs e.g. ["key_gold_1"]
    this.journalFolios = []; // Collected Architect folios and journal notes (BL-188)
    this.collectedFolioIds = new Set();
    this.score = 0;
    this.carriedItems = [];
    this.carriedRiddleItem = null;
    this.facing = 'south'; // 'north' | 'south' | 'east' | 'west'

    this.isMoving = false;
    this.moveProgress = 0; // 0 to 1
    this.speed = DEFAULTS.PLAYER_SPEED; // tiles per second
    this.stepsTaken = 0;

    // Visual bobbing and glow pulse
    this.pulseTimer = 0;

    // Explorer Outfit & Wardrobe Palette (BL-78)
    let savedOutfit = 'classic';
    let savedCustomization = null;
    try {
      if (typeof StorageManager !== 'undefined') {
        if (typeof StorageManager.getPlayerOutfit === 'function') {
          savedOutfit = StorageManager.getPlayerOutfit();
        }
        if (typeof StorageManager.getPlayerCustomization === 'function') {
          savedCustomization = StorageManager.getPlayerCustomization();
        }
      }
    } catch (_) {}

    this.outfitId = outfitId || savedOutfit;
    this.palette = EXPLORER_OUTFITS[this.outfitId] || EXPLORER_OUTFITS.classic;
    this.customization = customization || savedCustomization || {
      gender: 'male',
      hairStyle: 'short',
      hairColor: 'brunette',
      skinTone: 'fair',
    };

    this._outfitListener = (e) => {
      if (e?.detail?.outfitId) {
        this.setOutfit(e.detail.outfitId);
      }
    };
    this._customizationListener = (e) => {
      if (e?.detail) {
        this.setCustomization(e.detail);
      }
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('player:outfit_changed', this._outfitListener);
      window.addEventListener('player:customization_changed', this._customizationListener);
    }
  }

  /**
   * Update active explorer outfit and colorway palette (BL-78)
   * @param {string} outfitId
   */
  setOutfit(outfitId) {
    if (EXPLORER_OUTFITS[outfitId]) {
      this.outfitId = outfitId;
      this.palette = EXPLORER_OUTFITS[outfitId];
    }
  }

  /**
   * Update active explorer character visual customization (BL-95, ADR-0014)
   * @param {object} customization
   */
  setCustomization(customization) {
    if (customization && typeof customization === 'object') {
      this.customization = {
        ...this.customization,
        ...customization,
      };
    }
  }

  /**
   * Cleanup event listeners
   */
  destroy() {
    if (typeof window !== 'undefined' && window.removeEventListener) {
      if (this._outfitListener) {
        window.removeEventListener('player:outfit_changed', this._outfitListener);
      }
      if (this._customizationListener) {
        window.removeEventListener('player:customization_changed', this._customizationListener);
      }
    }
  }

  get x() {
    return this.gridX;
  }

  set x(value) {
    this.gridX = value;
    this.fromGridX = value;
    this.targetGridX = value;
    this.worldX = value * this.tileSize + this.tileSize / 2;
  }

  get y() {
    return this.gridY;
  }

  set y(value) {
    this.gridY = value;
    this.fromGridY = value;
    this.targetGridY = value;
    this.worldY = value * this.tileSize + this.tileSize / 2;
  }

  get z() {
    return this.elevation;
  }

  set z(value) {
    this.elevation = value;
    this.gridZ = value;
  }

  /**
   * Returns current canonical (X, Y, Z) coordinate string
   * @returns {string} E.g. "(6, 6, 1)"
   */
  getCoordString() {
    return `(${this.gridX}, ${this.gridY}, ${this.elevation ?? 0})`;
  }

  /**
   * Check if player holds a specific key ID
   * @param {string} keyId
   * @returns {boolean}
   */
  hasKey(keyId) {
    return this.inventory.includes(keyId);
  }

  /**
   * Add a key to inventory
   * @param {string} keyId
   */
  addKey(keyId) {
    if (!this.inventory.includes(keyId)) {
      this.inventory.push(keyId);
    }
  }

  /**
   * Add a collected journal folio / architect note to player inventory journal (BL-188)
   * @param {object} folio
   * @returns {boolean} Whether newly recorded
   */
  addFolio(folio) {
    if (!folio || !folio.id) return false;
    if (!this.journalFolios) this.journalFolios = [];
    if (!this.collectedFolioIds) this.collectedFolioIds = new Set();
    if (this.collectedFolioIds.has(folio.id)) return false;

    this.collectedFolioIds.add(folio.id);
    const folioEntry = {
      id: folio.id,
      title: folio.title || "Architect's Note",
      text: folio.text || folio.message || '',
      author: folio.author || 'The Architect',
      style: folio.style || 'lectern_stone',
      x: folio.x,
      y: folio.y,
      z: folio.z ?? folio.elevation ?? 0,
      coordString: folio.coordString || (folio.getCoordString ? folio.getCoordString() : `(${folio.x}, ${folio.y}, ${folio.z ?? 0})`),
      levelId: folio.levelId || '',
      chapter: folio.chapter || '',
      zone: folio.zone || '',
      collectedAt: new Date().toISOString()
    };
    this.journalFolios.push(folioEntry);
    return true;
  }

  /**
   * Retrieve all collected journal folios
   * @returns {Array<object>}
   */
  getJournalFolios() {
    return this.journalFolios || [];
  }

  /**
   * Check if player holds a specific folio in journal
   * @param {string} folioId
   * @returns {boolean}
   */
  hasFolio(folioId) {
    return this.collectedFolioIds ? this.collectedFolioIds.has(folioId) : false;
  }

  /**
   * Add bonus score points
   * @param {number} points
   */
  addScore(points) {
    this.score = (this.score || 0) + (Number(points) || 0);
  }

  /**
   * Add a carried utility item
   * @param {object} item
   */
  addCarriedItem(item) {
    if (!this.carriedItems) this.carriedItems = [];
    this.carriedItems.push(item);
  }

  /**
   * Check if player carries an item by type or id
   * @param {string} idOrType
   * @returns {boolean}
   */
  hasItem(idOrType) {
    const inCarried = (this.carriedItems || []).some(item => item.id === idOrType || item.itemType === idOrType);
    const inInventory = (this.inventory || []).includes(idOrType);
    return inCarried || inInventory;
  }

  /**
   * Check if player holds a torch
   * @returns {boolean}
   */
  hasTorch() {
    return this.hasItem('torch');
  }

  /**
   * Pick up a carryable riddle item
   * @param {object} item
   * @returns {object}
   */
  pickUpRiddleItem(item) {
    this.carriedRiddleItem = item;
    if (item && typeof item.pickup === 'function') {
      item.pickup();
    }
    return item;
  }

  /**
   * Drop currently carried riddle item to target coordinates
   * @param {number} x
   * @param {number} y
   * @param {number} [elevation]
   * @returns {object|null}
   */
  dropRiddleItem(x, y, elevation = this.elevation) {
    const item = this.carriedRiddleItem;
    if (item) {
      if (typeof item.drop === 'function') {
        item.drop(x, y, elevation);
      }
      this.carriedRiddleItem = null;
    }
    return item;
  }

  /**
   * Place currently carried riddle item onto an environmental pedestal
   * @param {object} pedestal
   * @returns {boolean}
   */
  placeRiddleItem(pedestal) {
    const item = this.carriedRiddleItem;
    if (item && pedestal) {
      if (typeof pedestal.placeItem === 'function') {
        pedestal.placeItem(item);
      }
      this.carriedRiddleItem = null;
      return true;
    }
    return false;
  }

  /**
   * Check if player is carrying a riddle item
   * @returns {boolean}
   */
  hasCarriedRiddleItem() {
    return Boolean(this.carriedRiddleItem);
  }

  /**
   * Reset player to initial spawn coordinates
   * @param {number} spawnX
   * @param {number} spawnY
   * @param {number} elevation
   * @param {string[]} [initialInventory=[]]
   * @param {number} [initialScore=0]
   * @param {Array<object>} [initialCarriedItems=[]]
   * @param {object|null} [initialCarriedRiddleItem=null]
   */
  reset(spawnX, spawnY, elevation = 0, initialInventory = [], initialScore = 0, initialCarriedItems = [], initialCarriedRiddleItem = null) {
    this.gridX = spawnX;
    this.gridY = spawnY;
    this.gridZ = elevation;
    this.fromGridX = spawnX;
    this.fromGridY = spawnY;
    this.targetGridX = spawnX;
    this.targetGridY = spawnY;
    this.elevation = elevation;
    this.fromElevation = elevation;
    this.targetElevation = elevation;

    this.worldX = spawnX * this.tileSize + this.tileSize / 2;
    this.worldY = spawnY * this.tileSize + this.tileSize / 2;

    this.inventory = Array.isArray(initialInventory) ? [...initialInventory] : [];
    this.score = initialScore || 0;
    this.carriedItems = Array.isArray(initialCarriedItems) ? [...initialCarriedItems] : [];
    this.carriedRiddleItem = initialCarriedRiddleItem || null;
    this.facing = 'south';
    this.isMoving = false;
    this.moveProgress = 0;
    this.stepsTaken = 0;
  }

  /**
   * Teleport player directly to target coordinates without resetting inventory or score
   * @param {number} x
   * @param {number} y
   * @param {number} [elevation=0]
   */
  teleport(x, y, elevation = 0) {
    this.gridX = x;
    this.gridY = y;
    this.gridZ = elevation;
    this.fromGridX = x;
    this.fromGridY = y;
    this.targetGridX = x;
    this.targetGridY = y;
    this.elevation = elevation;
    this.fromElevation = elevation;
    this.targetElevation = elevation;
    this.worldX = x * this.tileSize + this.tileSize / 2;
    this.worldY = y * this.tileSize + this.tileSize / 2;
    this.isMoving = false;
    this.moveProgress = 0;
  }

  /**
   * Update active tile size and recalibrate world coordinate centering
   * @param {number} size
   */
  setTileSize(size) {
    if (typeof size !== 'number' || size <= 0 || size === this.tileSize) return;
    this.tileSize = size;
    if (this.isMoving) {
      const fromWorldX = this.fromGridX * this.tileSize + this.tileSize / 2;
      const fromWorldY = this.fromGridY * this.tileSize + this.tileSize / 2;
      const toWorldX = this.targetGridX * this.tileSize + this.tileSize / 2;
      const toWorldY = this.targetGridY * this.tileSize + this.tileSize / 2;
      const t = this.moveProgress;
      const smoothT = t * t * (3 - 2 * t);
      this.worldX = fromWorldX + (toWorldX - fromWorldX) * smoothT;
      this.worldY = fromWorldY + (toWorldY - fromWorldY) * smoothT;
    } else {
      this.worldX = this.gridX * this.tileSize + this.tileSize / 2;
      this.worldY = this.gridY * this.tileSize + this.tileSize / 2;
    }
  }

  /**
   * Set player cardinal facing with automatic alias normalization
   * @param {string} dir 'north'|'south'|'east'|'west'|'up'|'down'|'left'|'right'
   */
  setFacing(dir) {
    if (!dir) return;
    const map = {
      up: 'north',
      down: 'south',
      left: 'west',
      right: 'east',
      north: 'north',
      south: 'south',
      east: 'east',
      west: 'west',
    };
    const norm = map[String(dir).toLowerCase()];
    if (norm) {
      this.facing = norm;
    }
  }

  /**
   * Translate world facing ('north', 'south', 'east', 'west') to screen facing given camera rotation
   * @param {'north'|'south'|'east'|'west'|string} worldFacing
   * @param {number} [rotationAngle=0]
   * @returns {'north'|'south'|'east'|'west'}
   */
  getScreenFacing(worldFacing, rotationAngle = 0) {
    const map = {
      up: 'north',
      down: 'south',
      left: 'west',
      right: 'east',
      north: 'north',
      south: 'south',
      east: 'east',
      west: 'west',
    };
    const norm = map[String(worldFacing).toLowerCase()] || 'south';
    const angle = ((Math.round(rotationAngle) % 360) + 360) % 360;
    if (angle === 90) {
      if (norm === 'north') return 'west';
      if (norm === 'south') return 'east';
      if (norm === 'east') return 'north';
      if (norm === 'west') return 'south';
    } else if (angle === 180) {
      if (norm === 'north') return 'south';
      if (norm === 'south') return 'north';
      if (norm === 'east') return 'west';
      if (norm === 'west') return 'east';
    } else if (angle === 270) {
      if (norm === 'north') return 'east';
      if (norm === 'south') return 'west';
      if (norm === 'east') return 'south';
      if (norm === 'west') return 'north';
    }
    return norm;
  }

  /**
   * Initiate a step move to an adjacent grid cell
   * @param {number} targetX
   * @param {number} targetY
   * @param {number} nextElevation
   */
  startMove(targetX, targetY, nextElevation = this.elevation) {
    if (this.isMoving) return;

    this.fromGridX = this.gridX;
    this.fromGridY = this.gridY;
    this.targetGridX = targetX;
    this.targetGridY = targetY;
    this.fromElevation = this.elevation ?? 0;
    this.targetElevation = nextElevation;

    const dx = targetX - this.gridX;
    const dy = targetY - this.gridY;

    if (dx > 0) this.facing = 'east';
    else if (dx < 0) this.facing = 'west';
    else if (dy > 0) this.facing = 'south';
    else if (dy < 0) this.facing = 'north';

    this.isMoving = true;
    this.moveProgress = 0;
    this.stepsTaken++;
  }

  /**
   * Calculate effective fractional elevation during movement across ramps (ADR-0041, BL-156)
   * @returns {number} Fractional elevation (e.g. 0.0 to 1.0)
   */
  getEffectiveElevation() {
    if (!this.isMoving || this.fromElevation === undefined || this.fromElevation === this.targetElevation) {
      return this.elevation ?? 0;
    }
    const t = Math.max(0, Math.min(1, this.moveProgress));
    const smoothT = t * t * (3 - 2 * t);
    const fromZ = this.fromElevation ?? 0;
    const toZ = this.targetElevation ?? 0;
    return fromZ + (toZ - fromZ) * smoothT;
  }

  /**
   * Update movement interpolation
   * @param {number} dt
   */
  update(dt) {
    this.pulseTimer += dt * 4;

    if (this.isMoving) {
      this.moveProgress += dt * this.speed;

      if (this.moveProgress >= 1) {
        this.moveProgress = 1;
        this.gridX = this.targetGridX;
        this.gridY = this.targetGridY;
        this.elevation = this.targetElevation;
        this.gridZ = this.targetElevation;
        this.isMoving = false;
      }

      // Smooth step easing
      const t = this.moveProgress;
      const smoothT = t * t * (3 - 2 * t);

      const fromWorldX = this.fromGridX * this.tileSize + this.tileSize / 2;
      const fromWorldY = this.fromGridY * this.tileSize + this.tileSize / 2;
      const toWorldX = this.targetGridX * this.tileSize + this.tileSize / 2;
      const toWorldY = this.targetGridY * this.tileSize + this.tileSize / 2;

      this.worldX = fromWorldX + (toWorldX - fromWorldX) * smoothT;
      this.worldY = fromWorldY + (toWorldY - fromWorldY) * smoothT;
    } else {
      this.worldX = this.gridX * this.tileSize + this.tileSize / 2;
      this.worldY = this.gridY * this.tileSize + this.tileSize / 2;
    }
  }


  /**
   * Remove key from player inventory upon using
   * @param {string} keyId
   */
  removeKey(keyId) {
    this.inventory = this.inventory.filter(id => id !== keyId);
  }

  /**
   * Render player avatar (Human Explorer: Blue Jeans, Flannel Shirt, Brown Backpack)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} screenX Center screen pixel X
   * @param {number} screenY Center screen pixel Y
   * @param {number} tileSize
   * @param {'angled'|'topdown'} [perspective='angled']
   * @param {number} [rotationAngle=0]
   */
  render(ctx, screenX, screenY, tileSize, perspective = 'angled', rotationAngle = 0) {
    if (perspective === 'topdown') {
      this.renderTopDownExplorer(ctx, screenX, screenY, tileSize, rotationAngle);
    } else {
      this.renderAngledExplorer(ctx, screenX, screenY, tileSize, rotationAngle);
    }
  }

  /**
   * Render 2.5D explorer sprite centered at (screenX, screenY)
   * Compatibility alias for profile and UI previews (BL-115)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} screenX
   * @param {number} screenY
   * @param {number} [tileSize=32]
   * @param {number} [rotationAngle=0]
   */
  drawExplorerSprite(ctx, screenX, screenY, tileSize = 32, rotationAngle = 0) {
    this.renderAngledExplorer(ctx, screenX, screenY, tileSize, rotationAngle);
  }


  /**
   * Render 2.5D Angled Explorer (delegates to player-renderer.js)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} screenX
   * @param {number} screenY
   * @param {number} tileSize
   * @param {number} [rotationAngle=0]
   */
  renderAngledExplorer(ctx, screenX, screenY, tileSize, rotationAngle = 0) {
    drawAngledExplorer(this, ctx, screenX, screenY, tileSize, rotationAngle);
  }

  /**
   * Render Top-Down Explorer (delegates to player-renderer.js)
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} screenX
   * @param {number} screenY
   * @param {number} tileSize
   * @param {number} [rotationAngle=0]
   */
  renderTopDownExplorer(ctx, screenX, screenY, tileSize, rotationAngle = 0) {
    drawTopDownExplorer(this, ctx, screenX, screenY, tileSize, rotationAngle);
  }
}
