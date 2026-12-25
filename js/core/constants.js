/**
 * Casual Maze Game - Constants & Enumerations (Barrel Re-export)
 * Modularized into js/core/constants/ (BL-192, ADR-0007).
 */

export {
  ENGINE_VERSION,
  LEVEL_SCHEMA_VERSION,
  ASSET_MANIFEST_VERSION,
  LEVEL_MANIFEST_VERSION,
  SAVE_PROFILE_SCHEMA_VERSION,
  VERSION_METADATA,
} from './version.js';

export * from './constants/tiles-and-world.js';
export * from './constants/entities-and-puzzles.js';
export * from './constants/controls.js';
export * from './constants/themes-and-progression.js';
