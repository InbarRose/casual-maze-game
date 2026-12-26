/**
 * Unit & Engine Tests: Unlockable Secret Bonus Levels & Concealed Corner Items (BL-198, GAP-04)
 */

import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import { SECRET_BONUS_LEVELS, isSecretLevelUnlocked, getSecretLevelById } from '../../../js/levels/secret-levels.js';
import { CAMPAIGN_LEVELS } from '../../../js/levels/default-levels.js';
import { LevelLoader } from '../../../js/levels/level-loader.js';
import { LevelValidator } from '../../../js/editor/level-validator.js';
import { solveLevel } from '../../../js/engine/solver.js';
import { Collectible } from '../../../js/entities/collectible.js';
import { handleCellArrival } from '../../../js/engine/loop/cell-arrival-and-hazards.js';
import { globalEvents } from '../../../js/core/events.js';
import { auditLevelMetrics } from '../../../scripts/audit-level-metrics.mjs';

describe('Levels > Secret Bonus Vaults & Concealed Floor-Corner Items (BL-198, GAP-04)', () => {
  it('validates both secret bonus vaults for 0 errors, 0 warnings, 3D verticality, and rigor', () => {
    assertEqual(SECRET_BONUS_LEVELS.length, 2, 'Defines 2 unlockable secret bonus vaults');
    for (const lvl of SECRET_BONUS_LEVELS) {
      const rep = LevelValidator.validate(lvl);
      assertEqual(rep.valid, true, `${lvl.id} is valid`);
      assertEqual(rep.errors.length, 0, `${lvl.id} has 0 validation errors`);
      assertEqual(rep.warnings.length, 0, `${lvl.id} has 0 validation warnings`);
      assert(solveLevel(lvl) !== null, `${lvl.id} is BFS solvable`);

      const m = auditLevelMetrics(lvl);
      assertEqual(m.deadSpace4x4Count, 0, `${lvl.id} has 0 dead 4x4 blocks`);
      assert(m.corridorInertiaPercent >= 70, `${lvl.id} inertia >= 70% (got ${m.corridorInertiaPercent}%)`);
      assert(m.total3DElements >= 3, `${lvl.id} has >= 3 3D elements (got ${m.total3DElements})`);
    }
  });

  it('resolves secret bonus vaults via getSecretLevelById and LevelLoader.loadFromParams', async () => {
    assert(getSecretLevelById('secret_vault_1') !== null, 'getSecretLevelById finds secret_vault_1');
    const loaded = await LevelLoader.loadFromParams(new URLSearchParams('id=secret_vault_2'));
    assertEqual(loaded.id, 'secret_vault_2', 'LevelLoader loads secret_vault_2 by URL param');
  });

  it('evaluates unlock conditions by either campaign clears or secrets discovered', () => {
    const v1 = getSecretLevelById('secret_vault_1');
    const v2 = getSecretLevelById('secret_vault_2');
    assertEqual(isSecretLevelUnlocked(v1, { completedCampaign: 0, secretsFound: 0 }), false, 'v1 locked at 0 progress');
    assertEqual(isSecretLevelUnlocked(v1, { completedCampaign: 4, secretsFound: 0 }), true, 'v1 unlocks at 4 clears');
    assertEqual(isSecretLevelUnlocked(v1, { completedCampaign: 0, secretsFound: 1 }), true, 'v1 unlocks at 1 secret');
    assertEqual(isSecretLevelUnlocked(v2, { completedCampaign: 4, secretsFound: 1 }), false, 'v2 still locked at 4/1');
    assertEqual(isSecretLevelUnlocked(v2, { completedCampaign: 12, secretsFound: 0 }), true, 'v2 unlocks at 12 clears');
    assertEqual(isSecretLevelUnlocked(v2, { completedCampaign: 0, secretsFound: 3 }), true, 'v2 unlocks at 3 secrets');
  });

  it('keeps concealed items invisible until adjacent, emits secret:clue, and collects on step', () => {
    const item = new Collectible({
      id: 'test_hidden_corner',
      itemType: 'relic',
      name: 'Hidden Shard',
      concealed: true,
      clueText: 'A shimmer in the dust!',
      x: 2,
      y: 2,
      z: 0,
    });
    assertEqual(item.concealed, true, 'Starts concealed');
    assertEqual(item.revealed, false, 'Starts unrevealed');

    // Render must early-return while unrevealed
    let drew = false;
    item.render({ save() { drew = true; } }, 0, 0, 32);
    assertEqual(drew, false, 'Does not render while concealed & unrevealed');

    let cluePayload = null;
    const unsub = globalEvents.on('secret:clue', (p) => { cluePayload = p; });
    const noop = () => {};
    let score = 0;
    const mockLoop = {
      level: { dimensions: { width: 5, height: 5 }, layers: { ground: Array.from({ length: 5 }, () => Array(5).fill(0)), overhead: [] }, exit: { x: 4, y: 4 } },
      entities: [item],
      player: {
        gridX: 1,
        gridY: 2,
        elevation: 0,
        worldX: 48,
        worldY: 80,
        addScore: (pts) => { score += pts; },
      },
      camera: { tileSize: 32 },
      elapsedTime: 1000,
      hasWon: false,
      renderer: { spawnParticles: noop, spawnShockwave: noop, spawnFloatingText: noop },
      logger: { logLeverToggled: noop },
      uiCallbacks: {},
      notifyUI: noop,
      handleVictory: noop,
      updateFog: noop,
    };

    // Adjacent arrival (distance 1) reveals item and emits clue
    handleCellArrival(mockLoop);
    unsub();
    assertEqual(item.revealed, true, 'Revealed when player steps onto adjacent tile');
    assert(cluePayload && cluePayload.clueText === 'A shimmer in the dust!', 'Emits secret:clue event');
    assertEqual(item.isCollected, false, 'Not collected while adjacent');

    // Stepping onto tile collects item
    mockLoop.player.gridX = 2;
    mockLoop.player.gridY = 2;
    handleCellArrival(mockLoop);
    assertEqual(item.isCollected, true, 'Collected on tile arrival');
    assert(score >= 300, 'Grants bonus relic score');
  });

  it('deploys concealed floor-corner bonus items in campaign levels L4, L12, and L24', () => {
    for (const id of ['4', '12', '24']) {
      const lvl = CAMPAIGN_LEVELS.find(l => String(l.id) === id);
      assert(lvl !== undefined, `Campaign Level ${id} exists`);
      const hidden = (lvl.entities || []).filter(e => e.type === 'collectible' && e.concealed === true);
      assert(hidden.length >= 1, `Level ${id} contains at least 1 concealed corner item`);
    }
  });
});
