/**
 * Casual Maze Game — Entity, Style, Lock/Key, Lever & Interaction Constants
 * Extracted from js/core/constants.js (BL-192, ADR-0007).
 */

export const ENTITY_TYPES = Object.freeze({
  KEY: 'key',
  DOOR: 'door',
  LEVER: 'lever',
  TELEPORTER: 'teleporter',
  HAZARD: 'hazard',
  PATROLLER: 'patroller',
  PUZZLE_GATE: 'puzzle_gate',
  SIGNPOST: 'signpost',
  WALL_DECOR: 'wall_decor',
  CHECKPOINT: 'checkpoint',
  COLLECTIBLE: 'collectible',
  PEDESTAL: 'pedestal',
  RIDDLE_ITEM: 'riddle_item',
});

export const RIDDLE_ITEM_STYLES = Object.freeze([
  { id: 'statue_falcon', type: 'statue', icon: '🦅', label: 'Falcon Statue', desc: 'Carved obsidian falcon of the eastern dawn' },
  { id: 'statue_serpent', type: 'statue', icon: '🐍', label: 'Serpent Statue', desc: 'Emerald serpent coiled toward northern depths' },
  { id: 'statue_lion', type: 'statue', icon: '🦁', label: 'Lion Statue', desc: 'Gilded lion standing guard at the southern sun' },
  { id: 'statue_dragon', type: 'statue', icon: '🐉', label: 'Dragon Statue', desc: 'Ancient sapphire dragon watching western winds' },
  { id: 'orb_fire', type: 'orb', icon: '🔥', label: 'Flame Orb', desc: 'Ever-burning cinder sphere pulsating with magma heat' },
  { id: 'orb_water', type: 'orb', icon: '💧', label: 'Tide Orb', desc: 'Cerulean pearl resonating with oceanic currents' },
  { id: 'orb_earth', type: 'orb', icon: '🌿', label: 'Flora Orb', desc: 'Jade sphere entwined with living verdant roots' },
  { id: 'orb_air', type: 'orb', icon: '💨', label: 'Gale Orb', desc: 'Swirling zephyr prism crackling with static wind' },
  { id: 'rune_sun', type: 'rune', icon: '☀️', label: 'Solar Runestone', desc: 'Radiant golden slate inscribed with daylight glyphs' },
  { id: 'rune_moon', type: 'rune', icon: '🌙', label: 'Lunar Runestone', desc: 'Silver slate reflecting calm nocturnal phases' },
  { id: 'rune_star', type: 'rune', icon: '✨', label: 'Astral Runestone', desc: 'Twinkling indigo slate charting celestial orbits' },
]);

export const PEDESTAL_STYLES = Object.freeze([
  { id: 'plinth_stone', icon: '🏛️', label: 'Carved Plinth', desc: 'Ancient fluted stone pedestal with rune-etched socket' },
  { id: 'altar_shrine', icon: '⛩️', label: 'Altar Shrine', desc: 'Ceremonial shrine adorned with divine sigils' },
  { id: 'pillar_crystal', icon: '💎', label: 'Crystal Pillar', desc: 'Resonating geometric prism socket for elemental orbs' },
]);

export const PUZZLE_TYPES = Object.freeze({
  RUNE_MEMORY: 'rune_memory',
  CIPHER_DIAL: 'cipher_dial',
});

export const CELESTIAL_SYMBOLS = Object.freeze([
  Object.freeze({ id: 0, key: 'sun', icon: '☀️', label: 'Sun', color: '#f59e0b', desc: 'Solar Zenith' }),
  Object.freeze({ id: 1, key: 'moon', icon: '🌙', label: 'Moon', color: '#38bdf8', desc: 'Lunar Crescent' }),
  Object.freeze({ id: 2, key: 'horizon', icon: '🌅', label: 'Horizon', color: '#f43f5e', desc: 'Twilight Meridian' }),
  Object.freeze({ id: 3, key: 'star', icon: '⭐', label: 'Star', color: '#fbbf24', desc: 'Stellar Polaris' }),
  Object.freeze({ id: 4, key: 'planet', icon: '🪐', label: 'Planet', color: '#a855f7', desc: 'Arcane Orbit' }),
  Object.freeze({ id: 5, key: 'comet', icon: '☄️', label: 'Comet', color: '#34d399', desc: 'Celestial Wanderer' }),
]);

export const TELEPORTER_STYLES = Object.freeze([
  { id: 'vortex', icon: '🌀', label: 'Dimensional Vortex', desc: 'Swirling celestial rift that warps across space' },
  { id: 'runic_circle', icon: '🔯', label: 'Runic Teleport Circle', desc: 'Ancient arcane circle glowing on the floor' },
  { id: 'techno_pad', icon: '⚡', label: 'Quantum Warp Pad', desc: 'High-energy matter transmission pad' },
  { id: 'crystal_well', icon: '💠', label: 'Resonance Well', desc: 'Subterranean crystal spring warping between elevations' },
]);

export const HAZARD_STYLES = Object.freeze([
  { id: 'spikes', icon: '🗡️', label: 'Floor Spikes', desc: 'Retracting lethal metal floor spikes' },
  { id: 'fire_jet', icon: '🔥', label: 'Flame Vent', desc: 'Periodic bursts of molten volcanic fire' },
  { id: 'sentinel', icon: '👁️', label: 'Clockwork Sentinel', desc: 'Autonomous patrolling dungeon guardian' },
  { id: 'boulder', icon: '🪨', label: 'Rolling Boulder', desc: 'Heavy kinetic stone moving back and forth' },
]);

export const PUZZLE_GATE_STYLES = Object.freeze([
  { id: 'rune_memory', icon: '🔮', label: 'Rune Memory Seal', desc: 'Requires memorizing and repeating an illuminated 4-rune sequence' },
  { id: 'cipher_dial', icon: '🔐', label: 'Cipher Dial Barrier', desc: 'Requires aligning concentric runic dials to decipher the clue' },
]);

export const SIGNPOST_STYLES = Object.freeze([
  { id: 'lectern_stone', icon: '📖', label: 'Stone Lectern', desc: "Carved stone plinth supporting the Architect's illuminated field journal" },
  { id: 'lectern_wood', icon: '📚', label: 'Oak Lectern', desc: "Ornate carved wooden reading stand holding an open philosophical folio" },
  { id: 'wall_niche', icon: '🏛️', label: 'Wall Niche', desc: "Recessed stone alcove with an illuminated codex page" },
  { id: 'floating_folio', icon: '✨', label: 'Astral Folio', desc: "Hovering enchanted letter glowing with celestial motes" },
  { id: 'stone_tablet', icon: '🪨', label: 'Stone Tablet', desc: 'Carved obsidian tablet bearing ancient inscriptions' },
  { id: 'wooden_sign', icon: '🪵', label: 'Wooden Signpost', desc: 'Charming weathered wooden marker left by a previous explorer' },
  { id: 'astral_scroll', icon: '📜', label: 'Arcane Scroll', desc: "Illuminated parchment glowing with the Architect's notes" },
]);

export const WALL_DECOR_TYPES = Object.freeze([
  { id: 'carving', icon: '🗿', label: 'Stone Bas-Relief', desc: 'Chiseled masonry relief carved into the labyrinth wall' },
  { id: 'runic_plate', icon: '🪙', label: 'Runic Inscription Plate', desc: 'Cast bronze plaque inscribed with ancient runic glyphs' },
  { id: 'fresco', icon: '🏛️', label: 'Ancient Fresco', desc: 'Vibrant mural painted directly onto stone plaster' },
  { id: 'painting', icon: '🖼️', label: 'Framed Painting', desc: 'Ornate framed oil canvas depicting atmospheric landscapes' },
  { id: 'tapestry', icon: '🚩', label: 'Royal Tapestry', desc: 'Weathered woven banner hanging from wall sconces' },
  { id: 'note', icon: '📝', label: 'Scrawled Note', desc: 'Pinned parchment note with handwritten clues or warnings' },
]);

export const ARCHITECT_NOTEBOOK_ACHIEVEMENTS = Object.freeze([
  { id: 'ch1_archivist', label: 'Foundation Archivist', icon: '📜', desc: 'Recover all 4 Architect Folios in Chapter 1', target: 4, chapter: 'chapter_1' },
  { id: 'ch2_archivist', label: 'Canopy Chronicler', icon: '🌿', desc: 'Recover all 4 Architect Folios in Chapter 2', target: 4, chapter: 'chapter_2' },
  { id: 'ch3_archivist', label: 'Clockwork Scribe', icon: '⚙️', desc: 'Recover all 4 Architect Folios in Chapter 3', target: 4, chapter: 'chapter_3' },
  { id: 'ch4_archivist', label: 'Astral Scholar', icon: '✨', desc: 'Recover all 4 Architect Folios in Chapter 4', target: 4, chapter: 'chapter_4' },
  { id: 'ch5_archivist', label: 'Caldera Sage', icon: '🔥', desc: 'Recover all 4 Architect Folios in Chapter 5', target: 4, chapter: 'chapter_5' },
  { id: 'ch6_archivist', label: 'Archive Master', icon: '🔮', desc: 'Recover all 4 Architect Folios in Chapter 6', target: 4, chapter: 'chapter_6' },
  { id: 'ch7_archivist', label: 'Citadel Keeper', icon: '🏰', desc: 'Recover all 4 Architect Folios in Chapter 7', target: 4, chapter: 'chapter_7' },
  { id: 'ch8_archivist', label: 'Monolith Seeker', icon: '🧭', desc: 'Recover all 4 Architect Folios in Chapter 8', target: 4, chapter: 'chapter_8' },
  { id: 'ch9_archivist', label: 'Aqueduct Chronicler', icon: '💧', desc: 'Recover all 4 Architect Folios in Chapter 9', target: 4, chapter: 'chapter_9' },
  { id: 'ch10_archivist', label: 'Prism Cartographer', icon: '💎', desc: 'Recover all 4 Architect Folios in Chapter 10', target: 4, chapter: 'chapter_10' },
  { id: 'apprentice_archivist', label: 'Apprentice Archivist', icon: '📖', desc: 'Collect 5 Architect Folios across the realm', target: 5 },
  { id: 'journeyman_archivist', label: 'Journeyman Archivist', icon: '📚', desc: 'Collect 15 Architect Folios across the realm', target: 15 },
  { id: 'master_archivist', label: 'Master Campaign Archivist', icon: '🏆', desc: 'Collect all 40 Architect Folios across the 10 Campaign Chapters', target: 40 },
  { id: 'grand_chronicler', label: 'Grand Universal Chronicler', icon: '👑', desc: 'Collect all 53 Architect Folios across the realm (Campaign, Tutorials & Sagas)', target: 53 },
]);

export const CHECKPOINT_STYLES = Object.freeze([
  { id: 'shrine', icon: '⛩️', label: 'Waypoint Shrine', desc: 'Ancient stone sanctuary glowing with azure flame' },
  { id: 'crystal_beacon', icon: '💎', label: 'Resonance Beacon', desc: 'Floating resonant crystal marking a safe waypoint' },
  { id: 'runic_hearth', icon: '🔥', label: 'Runic Hearth', desc: 'Warm stone brazier hearth that rekindles the explorer' },
  { id: 'brazier', icon: '🏮', label: 'Bronze Brazier', desc: 'Ceremonial brazier with illuminating spirit flame' },
]);

export const COLLECTIBLE_TYPES = Object.freeze([
  { id: 'gem', icon: '💎', label: 'Gemstone', defaultScore: 100, desc: 'Brilliant faceted gem granting bonus score points' },
  { id: 'coin', icon: '🪙', label: 'Ancient Coin', defaultScore: 50, desc: 'Rare antique minted coin' },
  { id: 'relic', icon: '👑', label: 'Golden Relic', defaultScore: 300, desc: 'Precious ceremonial artifact' },
  { id: 'torch', icon: '🔥', label: 'Adventurer Torch', defaultScore: 25, isCarriable: true, desc: 'Illuminates dark halls and expands line of sight' },
]);

export const MEDAL_TYPES = Object.freeze({
  COMPLETION: 'completion',
  PAR_STEPS: 'par_steps',
  PAR_TIME: 'par_time',
  FLAWLESS: 'flawless',
});

export const ENTRANCE_STYLES = Object.freeze({
  STAIRS_DOWN: 'stairs_down',
  PORTAL: 'portal',
  ARCHWAY: 'archway',
  DEFAULT: 'default',
});

export const EXIT_STYLES = Object.freeze({
  STAIRS_UP: 'stairs_up',
  PORTAL: 'portal',
  ARCHWAY: 'archway',
  DEFAULT: 'default',
});

export const KEY_STYLES = Object.freeze([
  { id: 'classic', icon: '🔑', label: 'Classic Key', desc: 'Standard notched key with gemstone bow' },
  { id: 'ornate', icon: '🗝️', label: 'Ornate Skeleton Key', desc: 'Antique forged skeleton key' },
  { id: 'crystal', icon: '💎', label: 'Elemental Crystal', desc: 'Glowing mineral crystal shard' },
  { id: 'orb', icon: '🔮', label: 'Arcane Orb', desc: 'Luminous magical sphere' },
  { id: 'relic', icon: '👑', label: 'Royal Relic', desc: 'Golden imperial crown relic' },
  { id: 'skull', icon: '💀', label: 'Crypt Rune Token', desc: 'Ancient bone crypt token' },
]);

export const DOOR_STYLES = Object.freeze([
  { id: 'classic', icon: '🚪', label: 'Reinforced Gate', desc: 'Ironbound wooden doorway with central keyhole' },
  { id: 'portcullis', icon: '🏰', label: 'Spiked Portcullis', desc: 'Heavy iron grid gate with defensive spikes' },
  { id: 'laser_barrier', icon: '⚡', label: 'Energy Barrier', desc: 'Pulsing electromagnetic forcefield' },
  { id: 'magic_seal', icon: '🔯', label: 'Arcane Rune Seal', desc: 'Glowing mystic rune barrier' },
  { id: 'crystal_spikes', icon: '💠', label: 'Crystal Spikes', desc: 'Faceted crystalline obstruction' },
  { id: 'vault_hatch', icon: '🔒', label: 'Vault Bulkhead', desc: 'Heavy mechanical airtight door' },
]);

export const LEVER_STYLES = Object.freeze([
  { id: 'switch_lever', icon: '🕹️', label: 'Floor Lever', desc: 'Mechanical toggle handle with ON/OFF LED' },
  { id: 'pressure_pedestal', icon: '🔘', label: 'Stone Pedestal', desc: 'Carved pressure switch pedestal' },
  { id: 'crystal_switch', icon: '🔮', label: 'Resonance Crystal', desc: 'Harmonic crystal switch that hums when active' },
  { id: 'runic_plate', icon: '📜', label: 'Runic Inscription', desc: 'Floor glyph that glows when triggered' },
  { id: 'cog_wheel', icon: '⚙️', label: 'Mechanical Valve', desc: 'Industrial steam valve crank wheel' },
  { id: 'floor_plate', icon: '🛑', label: 'Floor-Plate Trap', desc: 'Spring-loaded floor plate that auto-triggers once when stepped on' },
]);

export const SPAWN_STYLE_PRESETS = Object.freeze([
  { id: 'wall_doorway', icon: '🚪', label: 'Wall Doorway', desc: 'Arched timber entrance doorway set into an adjacent wall' },
  { id: 'stairs_down', icon: '🪜', label: 'Stairs Down', desc: 'Recessed stone steps descending into the labyrinth' },
  { id: 'portal', icon: '🌀', label: 'Summoning Rift', desc: 'Swirling dimensional portal' },
  { id: 'archway', icon: '🏛️', label: 'Stone Archway', desc: 'Ancient gateway threshold' },
  { id: 'pentagram', icon: '🔯', label: 'Runic Circle', desc: 'Glowing invocation circle' },
  { id: 'camp', icon: '⛺', label: 'Explorer Camp', desc: 'Starting basecamp' },
]);

export const EXIT_STYLE_PRESETS = Object.freeze([
  { id: 'wall_archway', icon: '🏛️', label: 'Wall Archway', desc: 'Grand daylight archway carved into an adjacent wall' },
  { id: 'portal', icon: '🌀', label: 'Cosmic Portal', desc: 'Swirling celestial gateway' },
  { id: 'stairs_up', icon: '🪜', label: 'Daylight Ascent', desc: 'Ascending staircase with golden sunbeams' },
  { id: 'archway', icon: '🏛️', label: 'Exit Archway', desc: 'Luminous sanctuary threshold' },
  { id: 'chest', icon: '🎁', label: 'Treasure Vault', desc: 'Golden reward chest exit' },
  { id: 'shrine', icon: '⛩️', label: 'Sacred Shrine', desc: 'Ancient victory shrine' },
]);

export const WALL_DIRECTIONS = Object.freeze([
  { id: 'none', label: 'None (Freestanding)' },
  { id: 'north', label: 'North Wall (Drop Face)' },
  { id: 'south', label: 'South Wall' },
  { id: 'west', label: 'West Wall' },
  { id: 'east', label: 'East Wall' },
]);

export const INTERACT_APPROACHES = Object.freeze([
  { id: 'north', label: 'North (From Above)' },
  { id: 'south', label: 'South (From Below)' },
  { id: 'west', label: 'West (From Left)' },
  { id: 'east', label: 'East (From Right)' },
  { id: 'self', label: 'Same Tile (Standing On)' },
]);

/**
 * Check if player position relative to entity is among allowed interaction approaches.
 * @param {number} entityX
 * @param {number} entityY
 * @param {number} playerX
 * @param {number} playerY
 * @param {Array<string>} [allowedDirections]
 * @returns {boolean}
 */
export function isApproachAllowed(entityX, entityY, playerX, playerY, allowedDirections) {
  let approach = 'self';
  if (playerX === entityX && playerY === entityY - 1) approach = 'north';
  else if (playerX === entityX && playerY === entityY + 1) approach = 'south';
  else if (playerX === entityX - 1 && playerY === entityY) approach = 'west';
  else if (playerX === entityX + 1 && playerY === entityY) approach = 'east';
  else if (playerX === entityX && playerY === entityY) approach = 'self';
  else return false; // Not adjacent or on tile

  if (!allowedDirections || !Array.isArray(allowedDirections) || allowedDirections.length === 0) {
    return true; // Default: all directions allowed
  }
  return allowedDirections.includes(approach);
}

export const KEY_COLORS = Object.freeze({
  GOLD: '#fbbf24',
  RED: '#f43f5e',
  BLUE: '#38bdf8',
  GREEN: '#34d399',
  PURPLE: '#a855f7',
});

export const KEY_COLOR_PRESETS = Object.freeze([
  { id: 'gold', name: 'Golden Key', color: '#fbbf24', label: 'Gold', shape: '●', shapeName: 'Circle' },
  { id: 'red', name: 'Ruby Key', color: '#f43f5e', label: 'Ruby (Red)', shape: '▲', shapeName: 'Triangle' },
  { id: 'blue', name: 'Sapphire Key', color: '#38bdf8', label: 'Sapphire (Blue)', shape: '◆', shapeName: 'Diamond' },
  { id: 'green', name: 'Emerald Key', color: '#34d399', label: 'Emerald (Green)', shape: '■', shapeName: 'Square' },
  { id: 'purple', name: 'Amethyst Key', color: '#a855f7', label: 'Amethyst (Purple)', shape: '★', shapeName: 'Star' },
]);

export const COLORBLIND_SHAPES = Object.freeze({
  CIRCLE: '●',
  TRIANGLE: '▲',
  DIAMOND: '◆',
  SQUARE: '■',
  STAR: '★',
});

/**
 * Returns canonical colorblind geometric shape for a key color or key ID
 * @param {string} colorOrKeyId
 * @returns {{ symbol: string, label: string }}
 */
export function getKeyColorblindShape(colorOrKeyId) {
  if (!colorOrKeyId) return { symbol: '●', label: 'Circle' };
  const str = String(colorOrKeyId).toLowerCase();
  if (str.includes('red') || str.includes('ruby') || str === '#f43f5e' || str === '#ef4444') {
    return { symbol: '▲', label: 'Triangle' };
  }
  if (str.includes('blue') || str.includes('sapphire') || str === '#38bdf8' || str === '#3b82f6') {
    return { symbol: '◆', label: 'Diamond' };
  }
  if (str.includes('green') || str.includes('emerald') || str === '#34d399' || str === '#10b981') {
    return { symbol: '■', label: 'Square' };
  }
  if (str.includes('purple') || str.includes('amethyst') || str === '#a855f7' || str === '#8b5cf6') {
    return { symbol: '★', label: 'Star' };
  }
  return { symbol: '●', label: 'Circle' };
}

export const LEVER_TILE_OPTIONS = Object.freeze([
  { value: 0, label: 'Floor (Open / Walkable)' },
  { value: 1, label: 'Wall (Solid Barrier)' },
  { value: 'B_EW', label: 'Bridge EW' },
  { value: 'B_NS', label: 'Bridge NS' },
  { value: 'R_N', label: 'Ramp North' },
  { value: 'R_S', label: 'Ramp South' },
  { value: 'R_E', label: 'Ramp East' },
  { value: 'R_W', label: 'Ramp West' },
]);
