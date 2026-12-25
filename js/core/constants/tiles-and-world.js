/**
 * Casual Maze Game — Tiles, Layers, Coordinates, Rotation & Viewport Zoom Constants
 * Extracted from js/core/constants.js (BL-192, ADR-0007).
 */

export const TILES = Object.freeze({
  FLOOR: 0,
  WALL: 1,
  SECRET_WALL: 'SW',
  BRIDGE_EW: 'B_EW',
  BRIDGE_NS: 'B_NS',
  RAMP_N: 'R_N',
  RAMP_S: 'R_S',
  RAMP_E: 'R_E',
  RAMP_W: 'R_W',
  PLATFORM: 'PLATFORM',
  WALL_WALK: 'WALL_WALK',
});

export const VIEW_PERSPECTIVES = Object.freeze({
  ANGLED: 'angled',
  TOPDOWN: 'topdown',
});

export const ROTATION_ANGLES = Object.freeze([0, 90, 180, 270]);

export const ROTATION_COMPASS = Object.freeze({
  0: Object.freeze({ angle: 0, heading: 'N', label: 'North' }),
  90: Object.freeze({ angle: 90, heading: 'E', label: 'East' }),
  180: Object.freeze({ angle: 180, heading: 'S', label: 'South' }),
  270: Object.freeze({ angle: 270, heading: 'W', label: 'West' }),
});

/**
 * Screen-relative input translation to world grid delta based on camera angle (0, 90, 180, 270)
 * Pressing Up always moves screen-upward.
 */
export const SCREEN_TO_WORLD_DELTAS = Object.freeze({
  0: Object.freeze({
    UP: Object.freeze({ dx: 0, dy: -1 }),
    DOWN: Object.freeze({ dx: 0, dy: 1 }),
    LEFT: Object.freeze({ dx: -1, dy: 0 }),
    RIGHT: Object.freeze({ dx: 1, dy: 0 }),
  }),
  90: Object.freeze({
    UP: Object.freeze({ dx: 1, dy: 0 }),
    DOWN: Object.freeze({ dx: -1, dy: 0 }),
    LEFT: Object.freeze({ dx: 0, dy: -1 }),
    RIGHT: Object.freeze({ dx: 0, dy: 1 }),
  }),
  180: Object.freeze({
    UP: Object.freeze({ dx: 0, dy: 1 }),
    DOWN: Object.freeze({ dx: 0, dy: -1 }),
    LEFT: Object.freeze({ dx: 1, dy: 0 }),
    RIGHT: Object.freeze({ dx: -1, dy: 0 }),
  }),
  270: Object.freeze({
    UP: Object.freeze({ dx: -1, dy: 0 }),
    DOWN: Object.freeze({ dx: 1, dy: 0 }),
    LEFT: Object.freeze({ dx: 0, dy: 1 }),
    RIGHT: Object.freeze({ dx: 0, dy: -1 }),
  }),
});

export const LAYERS = Object.freeze({
  GROUND: 'ground',
  OVERHEAD: 'overhead',
});

export const ELEVATION = Object.freeze({
  BASEMENT: -1,
  GROUND: 0,
  OVERHEAD: 1,
});

/**
 * Formats 3D (X, Y, Z) coordinates as a canonical string: (X, Y, Z)
 * @param {number} x
 * @param {number} y
 * @param {number} [z=0]
 * @returns {string} E.g. "(5, 6, 0)"
 */
export function formatXYZ(x, y, z = 0) {
  return `(${x}, ${y}, ${z ?? 0})`;
}

/**
 * Returns user-facing label for a given Z elevation level
 * @param {number} [z=0]
 * @returns {string} E.g. "Ground (Z=0)", "Overhead (Z=1)", "Basement (Z=-1)"
 */
export function getElevationLabel(z = 0) {
  const zNum = Number(z) || 0;
  if (zNum === ELEVATION.GROUND) return 'Ground (Z=0)';
  if (zNum === ELEVATION.OVERHEAD) return 'Overhead (Z=1)';
  if (zNum === ELEVATION.BASEMENT) return 'Basement (Z=-1)';
  return `Level Z=${zNum}`;
}

export const FOG_STATE = Object.freeze({
  UNEXPLORED: 0,
  EXPLORED: 1,
  VISIBLE: 2,
});

export const DIRECTIONS = Object.freeze({
  NORTH: { x: 0, y: -1, name: 'north' },
  SOUTH: { x: 0, y: 1, name: 'south' },
  WEST: { x: -1, y: 0, name: 'west' },
  EAST: { x: 1, y: 0, name: 'east' },
});

export const OPPOSITE_DIRECTIONS = Object.freeze({
  north: 'south',
  south: 'north',
  west: 'east',
  east: 'west',
});

export const VIEWPORT_ZOOM = Object.freeze({
  STEPS: Object.freeze([0.5, 0.75, 1.0, 1.25, 1.5, 2.0]),
  MIN: 0.5,
  MAX: 2.0,
  STEP: 0.25,
  DEFAULT: 1.0,
  BASE_TILE_SIZE: 36,
});

/**
 * Get the next discrete stepped zoom level
 * @param {number} currentZoom
 * @param {number} [direction=1] Positive for zoom in, negative for zoom out
 * @param {readonly number[]} [steps=VIEWPORT_ZOOM.STEPS]
 * @returns {number}
 */
export function getNextZoomStep(currentZoom, direction = 1, steps = VIEWPORT_ZOOM.STEPS) {
  const eps = 0.02;
  const zoom = typeof currentZoom === 'number' && !isNaN(currentZoom) ? currentZoom : 1.0;
  if (direction > 0) {
    for (const step of steps) {
      if (step > zoom + eps) return step;
    }
    return steps[steps.length - 1];
  } else {
    for (let i = steps.length - 1; i >= 0; i--) {
      if (steps[i] < zoom - eps) return steps[i];
    }
    return steps[0];
  }
}

/**
 * Snap arbitrary zoom level to nearest discrete step
 * @param {number} zoom
 * @param {readonly number[]} [steps=VIEWPORT_ZOOM.STEPS]
 * @returns {number}
 */
export function snapToClosestZoomStep(zoom, steps = VIEWPORT_ZOOM.STEPS) {
  if (typeof zoom !== 'number' || isNaN(zoom)) return steps.find(s => s === 1.0) || steps[0];
  let closest = steps[0];
  let minDiff = Math.abs(zoom - closest);
  for (let i = 1; i < steps.length; i++) {
    const diff = Math.abs(zoom - steps[i]);
    if (diff < minDiff) {
      minDiff = diff;
      closest = steps[i];
    }
  }
  return closest;
}

export const DEFAULTS = Object.freeze({
  TILE_SIZE: 32,
  VIEW_RADIUS: 6,
  FOG_OF_WAR: true,
  MAP_REVEALED: false,
  ALLOW_FREE_PAN: true,
  CAMERA_LERP: 0.12,
  PLAYER_SPEED: 4.8, // tiles per second during smooth walk
  MINIMAP_SIZE: 180,
  THEME: 'dungeon',
  VIEW_PERSPECTIVE: 'angled',
});
