/**
 * Editor Portal Architecture Auto-Suggestion Assistant (BL-199, GAP-05, ADR-0007)
 * Reused by both EntityInspector and EditorCanvas spawn/exit placement.
 */

import { TILES } from '../../core/constants.js';

/**
 * Inspect surrounding North wall geometry and entity clashes to recommend
 * either wall-anchored portal architecture or freestanding stairs/portal.
 *
 * @param {object} level
 * @param {number} x
 * @param {number} y
 * @param {'spawn'|'exit'} kind
 * @param {string|null} [excludeEntityId=null]
 * @returns {{ style: string, wallDirection: 'north'|'none', isWallAnchored: boolean, hasClash: boolean, reason: string }}
 */
export function suggestPortalArchitecture(level, x, y, kind = 'spawn', excludeEntityId = null) {
  const ground = level?.layers?.ground || [];
  const entities = level?.entities || [];
  const northTile = ground[y - 1]?.[x];
  const hasNorthWall = northTile === TILES.WALL || northTile === TILES.SECRET_WALL;
  const clash = entities.find(
    e => e.id !== excludeEntityId && ((e.x === x && e.y === y - 1) || (e.x === x && e.y === y))
  );
  const label = kind === 'spawn' ? 'Entrance' : 'Exit';

  if (hasNorthWall && !clash) {
    const style = kind === 'spawn' ? 'wall_doorway' : 'wall_archway';
    return {
      style,
      wallDirection: 'north',
      isWallAnchored: true,
      hasClash: false,
      reason: `${label} anchored to North wall (${style}).`,
    };
  }

  const style = kind === 'spawn' ? 'stairs_down' : 'portal';
  if (hasNorthWall && clash) {
    return {
      style,
      wallDirection: 'none',
      isWallAnchored: false,
      hasClash: true,
      reason: `${label} fell back to freestanding (${style}) — North wall clashes with "${clash.id}".`,
    };
  }

  return {
    style,
    wallDirection: 'none',
    isWallAnchored: false,
    hasClash: false,
    reason: `${label} set to freestanding (${style}) — no North wall at (${x}, ${y - 1}).`,
  };
}

/**
 * Mutate a spawn/exit object with the recommended architecture and return the suggestion.
 */
export function applySuggestedPortalArchitecture(level, entity, kind = 'spawn') {
  const suggestion = suggestPortalArchitecture(level, entity.x, entity.y, kind, entity.id || null);
  entity.style = suggestion.style;
  entity.wallDirection = suggestion.wallDirection;
  return suggestion;
}
