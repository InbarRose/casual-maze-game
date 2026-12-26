/**
 * Unit Tests: Editor Spawn/Exit Architecture Suggestion Assistant (BL-199, GAP-05)
 */

import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import { suggestPortalArchitecture, applySuggestedPortalArchitecture } from '../../../js/editor/inspector/architecture-assistant.js';

describe('Editor > Spawn/Exit Architecture Auto-Suggestion Assistant (BL-199)', () => {
  const baseLevel = {
    dimensions: { width: 7, height: 7 },
    layers: {
      ground: [
        [1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1],
      ],
    },
    entities: [
      { id: 'sconce_clash', type: 'wall_decor', x: 3, y: 0 },
    ],
  };

  it('suggests wall_doorway / wall_archway on a clean North wall', () => {
    const spawnSugg = suggestPortalArchitecture(baseLevel, 1, 1, 'spawn');
    assertEqual(spawnSugg.style, 'wall_doorway', 'Spawn anchors to clean North wall');
    assertEqual(spawnSugg.wallDirection, 'north', 'Sets north direction');
    assertEqual(spawnSugg.isWallAnchored, true, 'Marked wall anchored');
    assertEqual(spawnSugg.hasClash, false, 'Zero clash');

    const exitSugg = suggestPortalArchitecture(baseLevel, 5, 1, 'exit');
    assertEqual(exitSugg.style, 'wall_archway', 'Exit anchors to clean North wall');
    assertEqual(exitSugg.wallDirection, 'north', 'Sets north direction');
    assertEqual(exitSugg.hasClash, false, 'Zero clash');
  });

  it('suggests freestanding stairs_down / portal in open air with no North wall', () => {
    const spawnSugg = suggestPortalArchitecture(baseLevel, 2, 2, 'spawn');
    assertEqual(spawnSugg.style, 'stairs_down', 'Open-air spawn falls back to stairs_down');
    assertEqual(spawnSugg.wallDirection, 'none', 'No wall direction');
    assertEqual(spawnSugg.isWallAnchored, false, 'Not wall anchored');
    assertEqual(spawnSugg.hasClash, false, 'No entity clash');

    const exitSugg = suggestPortalArchitecture(baseLevel, 2, 2, 'exit');
    assertEqual(exitSugg.style, 'portal', 'Open-air exit falls back to portal');
  });

  it('detects North wall entity clash and safely falls back to freestanding', () => {
    const spawnSugg = suggestPortalArchitecture(baseLevel, 3, 1, 'spawn');
    assertEqual(spawnSugg.hasClash, true, 'Flags clash with sconce_clash');
    assertEqual(spawnSugg.style, 'stairs_down', 'Falls back to freestanding stairs_down');
    assertEqual(spawnSugg.wallDirection, 'none', 'Clears wallDirection');
    assert(spawnSugg.reason.includes('sconce_clash'), 'Reason names clashing entity');

    const placed = { x: 3, y: 1 };
    const applied = applySuggestedPortalArchitecture(baseLevel, placed, 'exit');
    assertEqual(placed.style, 'portal', 'Mutates exit style to portal');
    assertEqual(placed.wallDirection, 'none', 'Mutates exit wallDirection to none');
    assertEqual(applied.hasClash, true, 'Returns clash metadata');
  });
});
