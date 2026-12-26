/**
 * Unlockable Secret Bonus Vault Levels (BL-198, GAP-04)
 * Standalone handcrafted 3D bonus vaults unlocked by campaign completions or secret discoveries.
 */

function wallGrid(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(1));
}
function carve(g, ...pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    let [x, y] = pts[i];
    const [tx, ty] = pts[i + 1];
    g[y][x] = 0;
    while (x !== tx || y !== ty) {
      if (x !== tx) x += Math.sign(tx - x);
      else y += Math.sign(ty - y);
      g[y][x] = 0;
    }
  }
  return g;
}
function makeOverhead(w, h) {
  return Array.from({ length: h }, () => Array(w).fill(0));
}

function buildSecretVault1() {
  const g = wallGrid(13, 13);
  const o = makeOverhead(13, 13);
  carve(g, [1, 1], [11, 1], [11, 5], [7, 5], [7, 7], [1, 7], [1, 11], [11, 11]);
  carve(g, [1, 1], [1, 5], [5, 5], [5, 3], [9, 3]);
  carve(g, [7, 7], [11, 7], [11, 11]);
  carve(g, [3, 9], [9, 9]);
  g[9][3] = 0; g[8][3] = 0; g[10][9] = 0;
  // 3D elevated catwalk across (3..5, 1)
  g[1][3] = 'R_E';
  g[1][4] = 1; o[1][4] = 'PLATFORM';
  g[1][5] = 'R_W';
  return {
    id: 'secret_vault_1',
    version: 1,
    isSecretBonus: true,
    title: 'The Hidden Foundry Vault',
    subtitle: 'Bonus Vault • Unlocked at 4 Campaign Clears or 1 Secret',
    theme: 'dungeon',
    author: 'Ancient Guild of Cartographers',
    unlockCondition: { minCampaignCompleted: 4, minSecrets: 1 },
    dimensions: { width: 13, height: 13 },
    config: { fogOfWar: false, mapRevealed: true, allowFreePan: true, tileSize: 32, theme: 'dungeon' },
    spawn: { x: 1, y: 1, elevation: 0, style: 'wall_doorway', wallDirection: 'north' },
    exit: { x: 11, y: 11, elevation: 0, style: 'portal', wallDirection: 'none' },
    parSteps: 36,
    parTime: 24,
    layers: { ground: g, overhead: o },
    entities: [
      { id: 'key_sv1_gold', type: 'key', name: 'Foundry Relic Key', color: '#fbbf24', x: 9, y: 3, z: 0, elevation: 0 },
      { id: 'door_sv1_gold', type: 'door', name: 'Vault Seal', color: '#fbbf24', requiresKey: 'key_sv1_gold', x: 7, y: 6, z: 0, elevation: 0 },
      {
        id: 'gem_sv1_corner',
        type: 'collectible',
        itemType: 'relic',
        name: 'Forgotten Foundry Shard',
        scoreValue: 500,
        color: '#fde047',
        concealed: true,
        clueText: 'Bronze dust glints softly in the southwest vault corner.',
        x: 1,
        y: 11,
        z: 0,
        elevation: 0,
      },
      {
        id: 'plate_sv1_alcove',
        type: 'lever',
        name: 'Foundry Plate',
        style: 'floor_plate',
        triggerOnStep: true,
        autoTriggerOnce: true,
        state: false,
        x: 11,
        y: 3,
        z: 0,
        elevation: 0,
        targets: [{ action: 'toggle_tile', x: 10, y: 3, layer: 'ground', stateA: 0, stateB: 1 }],
      },
    ],
  };
}

function buildSecretVault2() {
  const g = wallGrid(15, 15);
  const o = makeOverhead(15, 15);
  carve(g, [1, 1], [13, 1], [13, 5], [7, 5], [7, 9], [1, 9], [1, 13], [13, 13]);
  carve(g, [1, 1], [1, 7], [5, 7], [5, 3], [11, 3]);
  carve(g, [7, 9], [13, 9], [13, 13]);
  carve(g, [3, 11], [11, 11]);
  g[10][3] = 0; g[12][11] = 0;
  // 3D elevated astral bridge across (4..8, 1)
  g[1][4] = 'R_E';
  g[1][5] = 1; o[1][5] = 'PLATFORM';
  g[1][6] = 1; o[1][6] = 'PLATFORM';
  g[1][7] = 1; o[1][7] = 'PLATFORM';
  g[1][8] = 'R_W';
  return {
    id: 'secret_vault_2',
    version: 1,
    isSecretBonus: true,
    title: 'The Astral Reliquary',
    subtitle: 'Bonus Vault • Unlocked at 12 Campaign Clears or 3 Secrets',
    theme: 'astral',
    author: 'Ancient Guild of Cartographers',
    unlockCondition: { minCampaignCompleted: 12, minSecrets: 3 },
    dimensions: { width: 15, height: 15 },
    config: { fogOfWar: false, mapRevealed: true, allowFreePan: true, tileSize: 32, theme: 'astral' },
    spawn: { x: 1, y: 1, elevation: 0, style: 'wall_doorway', wallDirection: 'north' },
    exit: { x: 13, y: 13, elevation: 0, style: 'portal', wallDirection: 'none' },
    parSteps: 48,
    parTime: 30,
    layers: { ground: g, overhead: o },
    entities: [
      { id: 'key_sv2_cyan', type: 'key', name: 'Astral Prism Key', color: '#38bdf8', x: 11, y: 3, z: 0, elevation: 0 },
      { id: 'door_sv2_cyan', type: 'door', name: 'Reliquary Gate', color: '#38bdf8', requiresKey: 'key_sv2_cyan', x: 7, y: 7, z: 0, elevation: 0 },
      {
        id: 'relic_sv2_corner',
        type: 'collectible',
        itemType: 'relic',
        name: 'Starlight Crown Shard',
        scoreValue: 600,
        color: '#c084fc',
        concealed: true,
        clueText: 'A starlight echo hums beneath the dusty corner flagstones.',
        x: 1,
        y: 13,
        z: 0,
        elevation: 0,
      },
    ],
  };
}

export const SECRET_BONUS_LEVELS = [buildSecretVault1(), buildSecretVault2()];

/**
 * Determine whether a secret bonus level is unlocked for the given player stats.
 * Unlocks if EITHER campaign clear threshold OR secret discovery threshold is met.
 *
 * @param {object} levelDef
 * @param {{ completedCampaign?: number, secretsFound?: number }} stats
 * @returns {boolean}
 */
export function isSecretLevelUnlocked(levelDef, stats = {}) {
  const cond = levelDef?.unlockCondition;
  if (!cond) return true;
  const completed = Number(stats.completedCampaign || 0);
  const secrets = Number(stats.secretsFound || 0);
  return completed >= (cond.minCampaignCompleted ?? Infinity) || secrets >= (cond.minSecrets ?? Infinity);
}

export function getSecretLevelById(id) {
  return SECRET_BONUS_LEVELS.find(l => l.id === String(id)) || null;
}
