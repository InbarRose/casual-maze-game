/**
 * Casual Maze Game — GameLoop Sub-module: room-and-lifecycle
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { TILES, ELEVATION, ENTITY_TYPES } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';
import { Key } from '../../entities/key.js';
import { Door } from '../../entities/door.js';
import { Lever } from '../../entities/lever.js';
import { Teleporter } from '../../entities/teleporter.js';
import { TimedHazard, Patroller } from '../../entities/hazard.js';
import { PuzzleGate } from '../../entities/puzzle-gate.js';
import { Signpost } from '../../entities/signpost.js';
import { WallDecor } from '../../entities/wall-decor.js';
import { Checkpoint } from '../../entities/checkpoint.js';
import { Collectible } from '../../entities/collectible.js';
import { Pedestal } from '../../entities/pedestal.js';
import { RiddleItem } from '../../entities/riddle-item.js';
import { FogOfWar } from '../fog.js';
import { StorageManager } from '../../core/storage.js';
import { DebugLogger } from '../debug-logger.js';
import { audioFX } from '../../ui/audio-fx.js';

/**
 * Helper to construct entity instances from plain entity definition objects
 * @param {Array<object>} entityDefs
 * @returns {Array<object>}
 */
export function createEntities(loop, entityDefs) {
  const riddleItems = [];
  const pedestals = [];

  const entities = (entityDefs || []).map(e => {
    if (e.type === ENTITY_TYPES.KEY) return new Key(e);
    if (e.type === ENTITY_TYPES.DOOR) return new Door(e);
    if (e.type === ENTITY_TYPES.LEVER) return new Lever(e);
    if (e.type === ENTITY_TYPES.TELEPORTER) return new Teleporter(e);
    if (e.type === ENTITY_TYPES.HAZARD) return new TimedHazard(e);
    if (e.type === ENTITY_TYPES.PATROLLER) return new Patroller(e);
    if (e.type === ENTITY_TYPES.PUZZLE_GATE) return new PuzzleGate(e);
    if (e.type === ENTITY_TYPES.SIGNPOST || e.type === 'architect_note') return new Signpost(e);
    if (e.type === ENTITY_TYPES.WALL_DECOR) return new WallDecor(e);
    if (e.type === ENTITY_TYPES.CHECKPOINT) return new Checkpoint(e);
    if (e.type === ENTITY_TYPES.COLLECTIBLE) return new Collectible(e);
    if (e.type === ENTITY_TYPES.RIDDLE_ITEM) {
      const item = new RiddleItem(e);
      riddleItems.push(item);
      return item;
    }
    if (e.type === ENTITY_TYPES.PEDESTAL) {
      const ped = new Pedestal(e);
      pedestals.push(ped);
      return ped;
    }
    return null;
  }).filter(Boolean);

  // Link any initially slotted items
  for (const ped of pedestals) {
    if (ped.slottedItem && !(ped.slottedItem instanceof RiddleItem)) {
      const matchingItem = riddleItems.find(r => r.id === ped.slottedItem.id || r.id === ped.slottedItem);
      if (matchingItem) {
        ped.placeItem(matchingItem);
      } else {
        ped.placeItem(new RiddleItem(ped.slottedItem));
      }
    }
  }

  return entities;
}

/**
 * Instantiate entities from level definition
 */
export function initEntities(loop) {
  loop.entities = loop.createEntities(loop.level.entities || []);
}

/**
 * Count total secret wall tiles configured across level layers
 * @returns {number}
 */
export function calculateTotalSecrets(loop) {
  let count = 0;
  const countInLayers = (layers) => {
    if (Array.isArray(layers?.ground)) {
      for (const row of layers.ground) {
        if (Array.isArray(row)) {
          for (const cell of row) {
            if (cell === TILES.SECRET_WALL) count++;
          }
        }
      }
    }
  };

  countInLayers(loop.level?.layers);
  if (loop.level?.rooms) {
    for (const room of Object.values(loop.level.rooms)) {
      countInLayers(room?.layers);
    }
  }
  return count;
}

/**
 * Calculate overall numerical performance score (0 - 3000+)
 * @param {object} stats
 * @returns {number}
 */
export function calculatePerformanceScore(loop, stats) {
  if (loop.stateManager) {
    return loop.stateManager.calculatePerformanceScore(stats);
  }
  const baseScore = 1000;
  const stepPenalty = Math.max(0, (stats.steps || 0) * 10);
  const timePenalty = Math.max(0, Math.floor((stats.time || 0) / 1000) * 5);
  const runScore = Math.max(0, baseScore - stepPenalty - timePenalty);
  const secretBonus = (stats.secretsFound || 0) * 300;
  const parStepsBonus = stats.earnedParSteps ? 250 : 0;
  const parTimeBonus = stats.earnedParTime ? 250 : 0;
  const flawlessBonus = stats.flawless ? 200 : 0;
  return runScore + secretBonus + parStepsBonus + parTimeBonus + flawlessBonus;
}

/**
 * Initialize and switch active room in a multi-room level
 * @param {string} roomId
 * @param {object|null} [spawnOverride=null]
 * @param {boolean} [shouldSnapshot=true]
 */
export function initActiveRoom(loop, roomId, spawnOverride = null, shouldSnapshot = true) {
  if (!loop.level.rooms || !loop.level.rooms[roomId]) {
    console.warn(`[MazeGame:Engine] Room "${roomId}" not found in level definition`);
    return;
  }

  if (shouldSnapshot && loop.activeRoomId) {
    loop.snapshotCurrentRoom();
  }

  const roomDef = loop.level.rooms[roomId];
  loop.activeRoomId = roomId;
  loop.currentRoom = roomDef;

  // Apply room properties to active level context
  loop.level.dimensions = roomDef.dimensions || loop.level.dimensions;
  loop.level.theme = roomDef.theme || loop.level.theme || 'stone';
  loop.level.backgroundArt = roomDef.backgroundArt || loop.level.backgroundArt || null;
  loop.level.exits = roomDef.exits || (roomDef.exit ? [roomDef.exit] : []);
  loop.level.exit = loop.level.exits[0] || null;

  // Restore cached room state or initialize new
  if (loop.roomStates[roomId]) {
    loop.entities = loop.roomStates[roomId].entities;
    loop.level.layers = loop.roomStates[roomId].layers;
  } else {
    loop.level.layers = JSON.parse(JSON.stringify(roomDef.layers));
    loop.entities = loop.createEntities(roomDef.entities || []);
    loop.snapshotCurrentRoom();
  }

  // Position player if player is instantiated
  const spawnX = spawnOverride?.x ?? roomDef.spawn?.x ?? 1;
  const spawnY = spawnOverride?.y ?? roomDef.spawn?.y ?? 1;
  const spawnElev = spawnOverride?.elevation ?? spawnOverride?.z ?? roomDef.spawn?.elevation ?? roomDef.spawn?.z ?? 0;

  loop.lastRoomSpawn = { x: spawnX, y: spawnY, elevation: spawnElev };

  if (loop.player) {
    loop.player.teleport(spawnX, spawnY, spawnElev);
    loop.camera.snapTo(
      loop.player.worldX,
      loop.player.worldY,
      loop.level.dimensions.width,
      loop.level.dimensions.height
    );
  }

  // Re-create fog for this room's dimensions if fog is enabled
  if (loop.level.config?.fogOfWar) {
    loop.fog = new FogOfWar(loop.level.dimensions.width, loop.level.dimensions.height);
    if (loop.level.config.mapRevealed) {
      loop.fog.reset(true);
    }
  }

  loop.updateFog();
  loop.notifyUI();
  if (loop.isRunning) {
    try {
      const theme = loop.level.theme || loop.level.config?.theme || 'dungeon';
      audioFX.startAmbience(theme);
    } catch {}
  }
  globalEvents.emit('room:entered', {
    roomId,
    title: roomDef.title || roomId,
    levelId: loop.level.id,
  });
}

/**
 * Save current room state (mutable entities, modified layers) to cache
 */
export function snapshotCurrentRoom(loop) {
  if (!loop.activeRoomId) return;
  loop.roomStates[loop.activeRoomId] = {
    entities: loop.entities,
    layers: loop.level.layers,
  };
}

/**
 * Seamlessly travel player between interconnected rooms
 * @param {string} targetRoomId
 * @param {object|null} [targetSpawn=null]
 */
export function transitionToRoom(loop, targetRoomId, targetSpawn = null, force = false) {
  const now = performance.now();
  if (!force && now - loop.lastRoomTransitionTime < 300) return;
  loop.lastRoomTransitionTime = now;

  if (!loop.level.rooms || !loop.level.rooms[targetRoomId]) {
    console.warn(`[MazeGame:Engine] Cannot transition to unknown room: ${targetRoomId}`);
    return;
  }

  const prevRoomId = loop.activeRoomId;
  loop.initActiveRoom(targetRoomId, targetSpawn, true);

  // Particle & shockwave flare at new spawn
  loop.renderer.spawnParticles(loop.player.worldX, loop.player.worldY, '#38bdf8', 35);
  loop.renderer.spawnShockwave(loop.player.worldX, loop.player.worldY, '#38bdf8', 45);
  const roomTitle = loop.currentRoom?.title || targetRoomId;
  loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY - 24, `🚪 ${roomTitle}`, '#38bdf8');

  loop.logger.log('room:transition', {
    fromRoom: prevRoomId,
    toRoom: targetRoomId,
    spawn: targetSpawn,
    elapsedMs: loop.elapsedTime,
  });

  globalEvents.emit('room:transition', {
    fromRoom: prevRoomId,
    toRoom: targetRoomId,
    roomTitle,
  });

  if (loop.uiCallbacks.onRoomTransition) {
    loop.uiCallbacks.onRoomTransition({
      fromRoom: prevRoomId,
      toRoom: targetRoomId,
      roomTitle,
    });
  }
}

/**
 * Find matching exit at given player coordinates and elevation
 * @param {number} px
 * @param {number} py
 * @param {number} pe
 * @returns {object|null}
 */
export function getMatchingExit(loop, px, py, pe) {
  const exits = Array.isArray(loop.level.exits) && loop.level.exits.length > 0
    ? loop.level.exits
    : (loop.level.exit ? [loop.level.exit] : []);

  return exits.find(e => {
    const ex = e.x;
    const ey = e.y;
    const ez = e.elevation ?? e.z ?? ELEVATION.GROUND;
    return px === ex && py === ey && pe === ez;
  }) || null;
}

/**
 * Reset the current level state
 */
export function restartLevel(loop) {
  try {
    const theme = loop.level?.config?.theme || loop.level?.theme || 'dungeon';
    audioFX.startAmbience(theme);
  } catch {}
  loop.roomStates = {};
  loop.autoMovePath = null;
  loop.clickTarget = null;
  let effectiveSpawnX = 1;
  let effectiveSpawnY = 1;
  let effectiveElevation = 0;
  const initialInventory = Array.isArray(loop.level.testInventory) ? [...loop.level.testInventory] : [];

  if (loop.isMultiRoom) {
    const initialId = loop.level.initialRoom || Object.keys(loop.level.rooms)[0];
    const initialRoom = loop.level.rooms[initialId];
    effectiveSpawnX = loop.level.testSpawn?.x ?? initialRoom?.spawn?.x ?? 1;
    effectiveSpawnY = loop.level.testSpawn?.y ?? initialRoom?.spawn?.y ?? 1;
    effectiveElevation = loop.level.testSpawn?.elevation ?? initialRoom?.spawn?.elevation ?? 0;

    loop.player.reset(
      effectiveSpawnX,
      effectiveSpawnY,
      effectiveElevation,
      initialInventory
    );
    loop.initActiveRoom(initialId, { x: effectiveSpawnX, y: effectiveSpawnY, elevation: effectiveElevation }, false);
  } else {
    effectiveSpawnX = loop.level.testSpawn?.x ?? loop.level.spawn?.x ?? 1;
    effectiveSpawnY = loop.level.testSpawn?.y ?? loop.level.spawn?.y ?? 1;
    effectiveElevation = loop.level.testSpawn?.elevation ?? loop.level.spawn?.elevation ?? 0;

    loop.player.reset(
      effectiveSpawnX,
      effectiveSpawnY,
      effectiveElevation,
      initialInventory
    );
    loop.initEntities();
    if (loop.fog) {
      loop.fog.reset(!!loop.level.config.mapRevealed);
    }
    loop.camera.snapTo(
      loop.player.worldX,
      loop.player.worldY,
      loop.level.dimensions.width,
      loop.level.dimensions.height
    );
    loop.updateFog();
  }

  loop.isWon = false;
  loop.elapsedTime = 0;
  loop.revealedSecrets = new Set();
  loop.secretsFound = 0;
  loop.hazardHits = 0;
  loop.levelJournal = [];
  loop.camera.setMode('follow');
  loop.resetZoom();

  // Reset logger for new attempt
  loop.logger = new DebugLogger(loop.level);
  loop.logger.log('game:restarted', {
    spawn: {
      x: effectiveSpawnX,
      y: effectiveSpawnY,
      elevation: effectiveElevation,
    },
  }, 0);

  console.info(`[MazeGame:Engine] Level restarted at (${effectiveSpawnX}, ${effectiveSpawnY}, ${effectiveElevation})`);
  loop.notifyUI();
  globalEvents.emit('game:restarted');
  if (loop.uiCallbacks.onRestart) {
    loop.uiCallbacks.onRestart();
  }
}

/**
 * Handle level completion
 * @param {object|null} [exit=null]
 */
export function handleVictory(loop, exit = null) {
  if (loop.stateManager) {
    if (loop.renderer && loop.player) {
      loop.renderer.spawnParticles(loop.player.worldX, loop.player.worldY, '#38bdf8', 60);
    }
    return loop.stateManager.completeLevel(loop.player, exit);
  }
  loop.isWon = true;
  try {
    audioFX.stopAmbience();
  } catch {}
  loop.renderer.spawnParticles(loop.player.worldX, loop.player.worldY, '#38bdf8', 60);


  const earnedParSteps = loop.level.parSteps !== undefined ? loop.player.stepsTaken <= loop.level.parSteps : false;
  const earnedParTime = loop.level.parTime !== undefined ? (loop.elapsedTime / 1000) <= loop.level.parTime : false;
  const flawless = (loop.hazardHits || 0) === 0;
  const secretsFound = loop.secretsFound || 0;
  const totalSecrets = loop.totalSecrets || 0;
  const secretSleuth = totalSecrets > 0 && secretsFound >= totalSecrets;

  let tier = 'bronze';
  if ((earnedParSteps && earnedParTime) || (secretSleuth && (earnedParSteps || earnedParTime))) {
    tier = 'gold';
  } else if (earnedParSteps || earnedParTime || secretSleuth || flawless) {
    tier = 'silver';
  }

  const rawStats = {
    time: loop.elapsedTime,
    steps: loop.player.stepsTaken,
    earnedParSteps,
    earnedParTime,
    parSteps: loop.level.parSteps,
    parTime: loop.level.parTime,
    secretsFound,
    totalSecrets,
    secretSleuth,
    flawless,
    hazardHits: loop.hazardHits || 0,
    tier,
    targetLevel: exit?.targetLevel || null,
    branchLabel: exit?.label || null,
    exitId: exit?.id || null,
  };

  const performanceScore = loop.calculatePerformanceScore(rawStats);
  const stats = {
    ...rawStats,
    performanceScore,
  };

  console.info(`[MazeGame:Engine] Victory achieved on level "${loop.level.title}" (${loop.level.id})!`, {
    timeFormatted: (loop.elapsedTime / 1000).toFixed(2) + 's',
    steps: loop.player.stepsTaken,
    finalInventory: [...loop.player.inventory],
    earnedParSteps,
    earnedParTime,
    tier,
    performanceScore,
    targetLevel: stats.targetLevel,
    branchLabel: stats.branchLabel,
  });

  loop.logger.logVictory(stats, loop.elapsedTime);
  StorageManager.saveLevelCompletion(loop.level.id, stats);
  globalEvents.emit('level:completed', { levelId: loop.level.id, stats });

  if (loop.uiCallbacks.onVictory) {
    loop.uiCallbacks.onVictory(stats);
  }
}
