/**
 * Unit & Engine Tests: Wave 5A Campaign 3D Verticality & Single-Fire floor_plate Traps
 * Verifies BL-194 (campaign Ch 2-10), BL-200, and DISC-11.
 */

import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import { CAMPAIGN_LEVELS } from '../../../js/levels/default-levels.js';
import { getStoryChapter } from '../../../js/stories/storylines.js';
import { LevelValidator } from '../../../js/editor/level-validator.js';
import { solveLevel } from '../../../js/engine/solver.js';
import { Lever } from '../../../js/entities/lever.js';
import { handleCellArrival } from '../../../js/engine/loop/cell-arrival-and-hazards.js';
import { auditLevelMetrics } from '../../../scripts/audit-level-metrics.mjs';

describe('Levels > Wave 5 Campaign 3D Verticality & floor_plate Traps (BL-194, BL-200)', () => {
  it('enforces 3D verticality (>= 3 elements), zero dead 4x4, and >= 68% inertia across Chapters 2–10 (L5–L40)', () => {
    const ch2to10 = CAMPAIGN_LEVELS.filter(l => {
      const id = Number(l.id);
      return id >= 5 && id <= 40;
    });
    assertEqual(ch2to10.length, 36, 'Chapters 2–10 contain exactly 36 levels');

    for (const lvl of ch2to10) {
      const metrics = auditLevelMetrics(lvl);
      assert(metrics !== null, `Metrics computed for Level ${lvl.id}`);
      assert(metrics.total3DElements >= 3, `Level ${lvl.id} (${lvl.title}) has >= 3 3D elements (got ${metrics.total3DElements})`);
      assertEqual(metrics.deadSpace4x4Count, 0, `Level ${lvl.id} has 0 dead 4x4 blocks`);
      assert(metrics.corridorInertiaPercent >= 68, `Level ${lvl.id} inertia >= 68% (got ${metrics.corridorInertiaPercent}%)`);

      const rep = LevelValidator.validate(lvl);
      assertEqual(rep.valid, true, `Level ${lvl.id} is valid`);
      assertEqual(rep.errors.length, 0, `Level ${lvl.id} has 0 validation errors`);
      assertEqual(rep.warnings.length, 0, `Level ${lvl.id} has 0 validation warnings`);
      assert(solveLevel(lvl) !== null, `Level ${lvl.id} is BFS solvable`);
    }
  });

  it('keeps Chapter 1 (L1–L4) intentionally flat 2D', () => {
    const ch1 = CAMPAIGN_LEVELS.filter(l => {
      const id = Number(l.id);
      return id >= 1 && id <= 4;
    });
    assertEqual(ch1.length, 4, 'Chapter 1 contains 4 levels');
    for (const lvl of ch1) {
      const metrics = auditLevelMetrics(lvl);
      assertEqual(metrics.total3DElements, 0, `Level ${lvl.id} remains intentionally flat 2D`);
    }
  });

  it('deploys valid single-fire floor_plate traps across at least 7 campaign levels (BL-200, DISC-11)', () => {
    const trapLevels = [];
    for (const lvl of CAMPAIGN_LEVELS) {
      const plates = (lvl.entities || []).filter(e => e.type === 'lever' && e.style === 'floor_plate');
      if (plates.length > 0) {
        trapLevels.push(lvl.id);
        for (const p of plates) {
          assertEqual(p.triggerOnStep, true, `Level ${lvl.id} plate ${p.id} sets triggerOnStep`);
          assertEqual(p.autoTriggerOnce, true, `Level ${lvl.id} plate ${p.id} sets autoTriggerOnce`);
          assert(Array.isArray(p.targets) && p.targets.length > 0, `Level ${lvl.id} plate ${p.id} has targets`);
          for (const t of p.targets) {
            assert(t.x >= 0 && t.x < lvl.dimensions.width, `Level ${lvl.id} plate target x in bounds`);
            assert(t.y >= 0 && t.y < lvl.dimensions.height, `Level ${lvl.id} plate target y in bounds`);
          }
        }
      }
    }
    assert(trapLevels.length >= 7, `Expected >= 7 campaign levels with floor_plate traps (got ${trapLevels.length}: ${trapLevels.join(',')})`);
  });

  it('triggers plate_trap_10 once on step and mutates its target tile without re-toggling', () => {
    const rawL10 = CAMPAIGN_LEVELS.find(l => String(l.id) === '10');
    assert(rawL10 !== undefined, 'Campaign Level 10 exists');
    const levelClone = JSON.parse(JSON.stringify(rawL10));
    const rawPlate = levelClone.entities.find(e => e.id === 'plate_trap_10');
    assert(rawPlate !== undefined, 'plate_trap_10 exists in Level 10');

    const target = rawPlate.targets[0];
    assertEqual(levelClone.layers.ground[target.y][target.x], 1, 'Target wall starts closed (1)');

    const plateEntity = new Lever(rawPlate);
    const noop = () => {};
    const mockLoop = {
      level: levelClone,
      entities: [plateEntity],
      player: {
        gridX: plateEntity.x,
        gridY: plateEntity.y,
        elevation: 0,
        worldX: plateEntity.x * 32 + 16,
        worldY: plateEntity.y * 32 + 16,
      },
      camera: { tileSize: 32 },
      elapsedTime: 1000,
      hasWon: false,
      renderer: {
        spawnParticles: noop,
        spawnShockwave: noop,
        spawnFloatingText: noop,
      },
      logger: {
        logLeverToggled: noop,
      },
      notifyUI: noop,
      handleVictory: noop,
      isCellWalkable: () => true,
      updatePathHighlight: noop,
    };

    handleCellArrival(mockLoop);
    assertEqual(plateEntity.hasTriggered, true, 'floor_plate marked hasTriggered after first step');
    assertEqual(plateEntity.state, true, 'floor_plate state toggled ON');
    assertEqual(levelClone.layers.ground[target.y][target.x], 0, 'Target tile mutated from 1 -> 0');

    // Stepping on the plate a second time must NOT re-toggle it (autoTriggerOnce)
    handleCellArrival(mockLoop);
    assertEqual(plateEntity.state, true, 'floor_plate stays ON after second step');
    assertEqual(levelClone.layers.ground[target.y][target.x], 0, 'Target tile remains 0 after second step');
  });

  it('enforces rigor, 3D verticality, and calibrated par across Story Guardians 1–3 (BL-194, DISC-05)', () => {
    for (let ch = 1; ch <= 3; ch++) {
      const lvl = getStoryChapter('relics_of_the_guardians', ch);
      assert(lvl !== null, `story_guardians_${ch} exists`);
      const m = auditLevelMetrics(lvl);
      assertEqual(m.deadSpace4x4Count, 0, `${lvl.id} has 0 dead 4x4 blocks`);
      assert(m.corridorInertiaPercent >= 70, `${lvl.id} inertia >= 70% (got ${m.corridorInertiaPercent}%)`);
      assert(m.total3DElements >= 3, `${lvl.id} has >= 3 3D elements (got ${m.total3DElements})`);
      assert(m.parRatio !== null && m.parRatio <= 1.25, `${lvl.id} par/opt <= 1.25x (got ${m.parRatio}x)`);
      assert(solveLevel(lvl) !== null, `${lvl.id} is solvable`);
    }
  });

  it('enforces explicit exitStyle, rigor, and 3D verticality across all 3 Citadel rooms (BL-194, BL-199, DISC-12)', () => {
    const citadel = getStoryChapter('the_whispering_citadel', 1);
    assert(citadel !== null && citadel.rooms !== undefined, 'story_citadel_1 rooms exist');
    const expectedExitStyles = { courtyard: 'stairs', catacombs: 'stairs', high_spire: 'portal' };

    for (const [roomId, expectedStyle] of Object.entries(expectedExitStyles)) {
      const room = citadel.rooms[roomId];
      assert(room !== undefined, `Citadel room ${roomId} exists`);
      assertEqual(room.exitStyle, expectedStyle, `Citadel room ${roomId} sets explicit exitStyle="${expectedStyle}"`);
      const m = auditLevelMetrics(room);
      assertEqual(m.deadSpace4x4Count, 0, `Citadel room ${roomId} has 0 dead 4x4 blocks`);
      assert(m.corridorInertiaPercent >= 70, `Citadel room ${roomId} inertia >= 70% (got ${m.corridorInertiaPercent}%)`);
      assert(m.total3DElements >= 3, `Citadel room ${roomId} has >= 3 3D elements (got ${m.total3DElements})`);
    }
  });
});
