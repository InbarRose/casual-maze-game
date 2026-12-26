/**
 * Top-Down Blueprint Interactive Tile Tooltip (BL-197, GAP-03, ADR-0007)
 * Provides concise tile & entity explanations on hover or click when the game
 * viewport is in stripped-down Top-Down Blueprint perspective mode.
 */

import { TILES } from '../core/constants.js';

const TILE_INFO = {
  [TILES.FLOOR]: { title: 'Floor', symbol: '·', description: 'Open walkable stone path at ground level.' },
  [TILES.WALL]: { title: 'Wall', symbol: '#', description: 'Solid stone barrier blocking movement and sight.' },
  [TILES.BRIDGE_EW]: { title: 'Bridge (E–W Underpass)', symbol: '═', description: 'Underpass runs East–West at Z=0; bridge deck crosses North–South at Z=1.' },
  [TILES.BRIDGE_NS]: { title: 'Bridge (N–S Underpass)', symbol: '║', description: 'Underpass runs North–South at Z=0; bridge deck crosses East–West at Z=1.' },
  [TILES.RAMP_N]: { title: 'Ramp (North ↑)', symbol: '↑', description: 'Ascending ramp rising North from Z=0 ground to Z=1 overhead.' },
  [TILES.RAMP_S]: { title: 'Ramp (South ↓)', symbol: '↓', description: 'Ascending ramp rising South from Z=0 ground to Z=1 overhead.' },
  [TILES.RAMP_E]: { title: 'Ramp (East →)', symbol: '→', description: 'Ascending ramp rising East from Z=0 ground to Z=1 overhead.' },
  [TILES.RAMP_W]: { title: 'Ramp (West ←)', symbol: '←', description: 'Ascending ramp rising West from Z=0 ground to Z=1 overhead.' },
  [TILES.PLATFORM]: { title: 'Elevated Platform', symbol: '▤', description: 'Walkable elevated deck at Z=1 above ground walls or chasms.' },
  [TILES.WALL_WALK]: { title: 'Wall-Walk Parapet', symbol: '▥', description: 'Walkable parapet path running atop walls at Z=1.' },
};

function describeEntity(entity, kind) {
  if (kind === 'spawn') return `Entrance (${entity.style === 'wall_doorway' ? 'Wall Doorway' : 'Stairs Down'})`;
  if (kind === 'exit') return `Exit (${entity.label || (entity.style === 'wall_archway' ? 'Wall Archway' : 'Portal')})`;
  switch (entity.type) {
    case 'key': return `Key: ${entity.name || entity.id} — unlocks matching gate.`;
    case 'door': return `Gate: ${entity.name || entity.id} (${entity.isOpen ? 'Open' : 'Locked'}).`;
    case 'lever':
      return entity.style === 'floor_plate'
        ? `Floor-Plate Trap: auto-triggers once when stepped on.`
        : `Lever: ${entity.name || entity.id} — interact [E] to toggle.`;
    case 'teleporter': return `Portal Rift: warps to (${entity.targetX}, ${entity.targetY}).`;
    case 'patroller': return `Sentinel: patrols path — avoid contact.`;
    case 'timed_hazard': return `Timed Hazard: cycles active/safe phases.`;
    case 'puzzle_gate': return `Puzzle Gate: unlocks when its riddle is solved.`;
    case 'pedestal': return `Pedestal Socket: place matching relic [E].`;
    case 'riddle_item': return `Relic: ${entity.name || entity.id} — carry to pedestal [E].`;
    case 'signpost': return `Architect's Folio: press [E] to read.`;
    case 'checkpoint': return `Checkpoint Beacon: saves respawn point.`;
    case 'collectible': return `Bonus Item: ${entity.name || entity.itemType || 'Gem'}.`;
    default: return null;
  }
}

/**
 * Compute concise explanation metadata for a blueprint grid cell.
 * Masks unrevealed secret walls as regular solid walls and hides concealed unrevealed collectibles.
 *
 * @param {object} level
 * @param {number} gridX
 * @param {number} gridY
 * @param {Array<object>} [entities=[]]
 * @param {Set<string>} [revealedSecrets=new Set()]
 * @returns {{ title: string, symbol: string, elevation: string, description: string, coord: string }|null}
 */
export function describeBlueprintCell(level, gridX, gridY, entities = [], revealedSecrets = new Set()) {
  if (!level?.dimensions || !level.layers?.ground) return null;
  const { width, height } = level.dimensions;
  if (gridX < 0 || gridY < 0 || gridX >= width || gridY >= height) return null;

  const groundTile = level.layers.ground[gridY]?.[gridX];
  const overheadTile = level.layers.overhead?.[gridY]?.[gridX];
  const isRevealedSecret = revealedSecrets instanceof Set
    ? revealedSecrets.has(`${gridX},${gridY}`)
    : Array.isArray(revealedSecrets) && revealedSecrets.includes(`${gridX},${gridY}`);

  let info;
  if (groundTile === TILES.SECRET_WALL) {
    info = isRevealedSecret
      ? { title: 'Revealed Secret Passage', symbol: '◇', description: 'Concealed masonry discovered — walkable passage.' }
      : { ...TILE_INFO[TILES.WALL] };
  } else if (TILE_INFO[groundTile]) {
    info = { ...TILE_INFO[groundTile] };
  } else {
    info = { ...TILE_INFO[TILES.FLOOR] };
  }

  let elevation = 'Z=0';
  if (overheadTile && overheadTile !== 0 && TILE_INFO[overheadTile]) {
    const ov = TILE_INFO[overheadTile];
    info.description = `${info.description} Overhead: ${ov.title}.`;
    elevation = 'Z=0 / Z=1';
  } else if (
    groundTile === TILES.RAMP_N ||
    groundTile === TILES.RAMP_S ||
    groundTile === TILES.RAMP_E ||
    groundTile === TILES.RAMP_W
  ) {
    elevation = 'Z=0 ↔ Z=1';
  }

  const notes = [];
  if (level.spawn && level.spawn.x === gridX && level.spawn.y === gridY) {
    notes.push(describeEntity(level.spawn, 'spawn'));
  }
  if (level.exit && level.exit.x === gridX && level.exit.y === gridY) {
    notes.push(describeEntity(level.exit, 'exit'));
  }
  for (const ex of level.exits || []) {
    if (ex.x === gridX && ex.y === gridY) notes.push(describeEntity(ex, 'exit'));
  }
  for (const ent of entities || []) {
    if (ent.x !== gridX || ent.y !== gridY) continue;
    if (ent.type === 'collectible' && (ent.isCollected || (ent.concealed && !ent.revealed))) continue;
    if (ent.type === 'key' && ent.isCollected) continue;
    const desc = describeEntity(ent);
    if (desc) notes.push(desc);
  }

  return {
    title: info.title,
    symbol: info.symbol,
    elevation,
    description: notes.length > 0 ? `${info.description} ${notes.join(' ')}` : info.description,
    coord: `(${gridX}, ${gridY})`,
  };
}

/**
 * Lightweight DOM tooltip controller active strictly in Top-Down Blueprint mode.
 */
export class BlueprintTooltipController {
  constructor({ canvas, getGameLoop, doc = typeof document !== 'undefined' ? document : null }) {
    this.canvas = canvas;
    this.getGameLoop = getGameLoop;
    this.doc = doc;
    this.el = null;
    this._onMove = (e) => this.handlePointer(e);
    this._onLeave = () => this.hide();
    if (this.doc && this.canvas) {
      this._ensureEl();
      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('click', this._onMove);
      this.canvas.addEventListener('mouseleave', this._onLeave);
    }
  }

  _ensureEl() {
    if (this.el || !this.doc) return;
    let existing = this.doc.getElementById('blueprint-tile-tooltip');
    if (!existing) {
      existing = this.doc.createElement('div');
      existing.id = 'blueprint-tile-tooltip';
      existing.className = 'blueprint-tile-tooltip';
      existing.setAttribute('role', 'tooltip');
      existing.style.display = 'none';
      this.doc.body.appendChild(existing);
    }
    this.el = existing;
  }

  handlePointer(event) {
    const loop = this.getGameLoop?.();
    if (!loop || loop.renderer?.perspective !== 'topdown' || !loop.camera || !loop.level) {
      this.hide();
      return null;
    }
    const rect = this.canvas.getBoundingClientRect();
    const sx = event.clientX - rect.left;
    const sy = event.clientY - rect.top;
    const world = loop.camera.screenToWorld(sx, sy, true);
    const tileSize = loop.camera.tileSize || 32;
    const gx = Math.floor(world.x / tileSize);
    const gy = Math.floor(world.y / tileSize);
    const data = describeBlueprintCell(loop.level, gx, gy, loop.entities, loop.revealedSecrets);
    if (!data) {
      this.hide();
      return null;
    }
    this.show(data, event.clientX, event.clientY);
    return data;
  }

  show(data, clientX, clientY) {
    this._ensureEl();
    if (!this.el) return;
    this.el.innerHTML = `<div class="bp-tip-head"><strong>${data.symbol} ${data.title}</strong><span>${data.coord} · ${data.elevation}</span></div><div class="bp-tip-body">${data.description}</div>`;
    this.el.style.display = 'block';
    this.el.style.left = `${Math.min(clientX + 14, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 260)}px`;
    this.el.style.top = `${Math.max(8, clientY + 14)}px`;
  }

  hide() {
    if (this.el) this.el.style.display = 'none';
  }

  destroy() {
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('click', this._onMove);
      this.canvas.removeEventListener('mouseleave', this._onLeave);
    }
    this.hide();
  }
}
