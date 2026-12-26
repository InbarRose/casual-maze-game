/**
 * Unit Tests: Top-Down Blueprint Interactive Tile Tooltip (BL-197, GAP-03)
 */

import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import { TILES } from '../../../js/core/constants.js';
import { describeBlueprintCell, BlueprintTooltipController } from '../../../js/ui/blueprint-tooltip.js';

describe('UI > Top-Down Blueprint Tile Tooltip (BL-197)', () => {
  const level = {
    dimensions: { width: 5, height: 5 },
    spawn: { x: 1, y: 1, style: 'wall_doorway' },
    exit: { x: 3, y: 3, style: 'wall_archway' },
    layers: {
      ground: [
        [1, 1, 1, 1, 1],
        [1, 0, 'R_E', 1, 1],
        [1, TILES.SECRET_WALL, 0, 'B_EW', 1],
        [1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1],
      ],
      overhead: [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 'PLATFORM', 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
    },
  };

  it('returns null for out-of-bounds coordinates', () => {
    assertEqual(describeBlueprintCell(level, -1, 0), null, 'negative x');
    assertEqual(describeBlueprintCell(level, 5, 2), null, 'x >= width');
    assertEqual(describeBlueprintCell(level, 2, 5), null, 'y >= height');
  });

  it('describes floor, wall, ramp, bridge, and overhead platform tiles concisely', () => {
    const floor = describeBlueprintCell(level, 1, 1);
    assertEqual(floor.title, 'Floor', 'Floor title');
    assert(floor.description.includes('Entrance'), 'Includes spawn entrance');

    const wall = describeBlueprintCell(level, 0, 0);
    assertEqual(wall.title, 'Wall', 'Wall title');

    const ramp = describeBlueprintCell(level, 2, 1);
    assertEqual(ramp.title, 'Ramp (East →)', 'Ramp title');
    assertEqual(ramp.elevation, 'Z=0 ↔ Z=1', 'Ramp elevation range');

    const bridge = describeBlueprintCell(level, 3, 2);
    assertEqual(bridge.title, 'Bridge (E–W Underpass)', 'Bridge title');

    const platform = describeBlueprintCell(level, 3, 1);
    assert(platform.description.includes('Elevated Platform'), 'Includes overhead platform');
    assertEqual(platform.elevation, 'Z=0 / Z=1', 'Dual elevation indicator');
  });

  it('masks unrevealed secret walls and reveals them after discovery', () => {
    const hidden = describeBlueprintCell(level, 1, 2, [], new Set());
    assertEqual(hidden.title, 'Wall', 'Unrevealed secret wall appears as solid wall');

    const revealed = describeBlueprintCell(level, 1, 2, [], new Set(['1,2']));
    assertEqual(revealed.title, 'Revealed Secret Passage', 'Revealed secret wall shows true description');
  });

  it('describes entities including floor_plate, door/key, and hides unrevealed concealed collectibles', () => {
    const entities = [
      { id: 'plate_1', type: 'lever', style: 'floor_plate', x: 1, y: 3 },
      { id: 'door_1', type: 'door', name: 'Ruby Gate', isOpen: false, x: 2, y: 3 },
      { id: 'hidden_gem', type: 'collectible', name: 'Hidden Gem', concealed: true, revealed: false, x: 2, y: 2 },
    ];
    const plate = describeBlueprintCell(level, 1, 3, entities);
    assert(plate.description.includes('Floor-Plate Trap'), 'Describes floor_plate trap');

    const door = describeBlueprintCell(level, 2, 3, entities);
    assert(door.description.includes('Ruby Gate'), 'Describes locked gate');

    const hiddenCell = describeBlueprintCell(level, 2, 2, entities);
    assert(!hiddenCell.description.includes('Hidden Gem'), 'Does not spoil concealed collectible');
  });

  it('only activates BlueprintTooltipController in topdown perspective mode', () => {
    let perspective = 'angled';
    const mockCanvas = {
      addEventListener() {},
      removeEventListener() {},
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
    };
    const ctrl = new BlueprintTooltipController({
      canvas: mockCanvas,
      doc: null,
      getGameLoop: () => ({
        level,
        entities: [],
        revealedSecrets: new Set(),
        renderer: { perspective },
        camera: { tileSize: 32, screenToWorld: (x, y) => ({ x, y }) },
      }),
    });
    assertEqual(ctrl.handlePointer({ clientX: 40, clientY: 40 }), null, 'Hidden in 2.5D angled mode');

    perspective = 'topdown';
    const shown = ctrl.handlePointer({ clientX: 40, clientY: 40 });
    assert(shown !== null && shown.coord === '(1, 1)', 'Shows cell info in topdown blueprint mode');
  });
});
