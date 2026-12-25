/**
 * Casual Maze Game — GameLoop Sub-module: movement-and-pathfinding
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { TILES, KEY_CODES, SCREEN_TO_WORLD_DELTAS } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';
import { CollisionEngine } from '../collision.js';
import { Key } from '../../entities/key.js';

/**
 * Move player one step in the specified screen direction ('UP', 'DOWN', 'LEFT', 'RIGHT')
 * Translates screen-relative direction according to current camera rotation angle.
 * @param {'UP'|'DOWN'|'LEFT'|'RIGHT'|'up'|'down'|'left'|'right'} direction
 * @returns {boolean}
 */
export function tryMoveDirection(loop, direction) {
  if (loop.movementController) {
    return loop.movementController.tryMoveDirection(direction);
  }
  if (loop.player.isMoving || loop.camera.mode === 'freepan' || (loop.camera?.isRotating?.() ?? false)) return false;
  const angle = loop.camera?.getDiscreteRotation?.() ?? 0;
  const mapping = SCREEN_TO_WORLD_DELTAS[angle] || SCREEN_TO_WORLD_DELTAS[0];
  const delta = mapping[direction?.toUpperCase()];
  if (!delta) return false;
  return loop.tryMove(loop.player.gridX + delta.dx, loop.player.gridY + delta.dy);
}

/**
 * Check for input direction and initiate player movement (screen-relative)
 */
export function processPlayerMovement(loop) {
  if (loop.player.isMoving || loop.camera.mode === 'freepan' || (loop.camera?.isRotating?.() ?? false)) return;

  let screenDx = 0;
  let screenDy = 0;

  if (loop.inputManager) {
    const poll = loop.inputManager.poll();
    screenDx = poll.dx;
    screenDy = poll.dy;
  } else {
    for (const code of loop.keysDown) {
      if (KEY_CODES.UP.includes(code)) screenDy -= 1;
      else if (KEY_CODES.DOWN.includes(code)) screenDy += 1;
      else if (KEY_CODES.LEFT.includes(code)) screenDx -= 1;
      else if (KEY_CODES.RIGHT.includes(code)) screenDx += 1;
    }
    if (screenDx !== 0) screenDy = 0;
  }

  // Cancel auto-move path if player presses directional keys
  if (screenDx !== 0 || screenDy !== 0) {
    loop.autoMovePath = null;
    loop.clickTarget = null;
  }

  // Restrict to orthogonal movement
  if (screenDx !== 0) screenDy = 0;

  if (screenDx !== 0 || screenDy !== 0) {
    const angle = loop.camera?.getDiscreteRotation?.() ?? 0;
    const mapping = SCREEN_TO_WORLD_DELTAS[angle] || SCREEN_TO_WORLD_DELTAS[0];
    let worldDx = 0;
    let worldDy = 0;

    if (screenDy < 0) {
      worldDx = mapping.UP.dx;
      worldDy = mapping.UP.dy;
    } else if (screenDy > 0) {
      worldDx = mapping.DOWN.dx;
      worldDy = mapping.DOWN.dy;
    } else if (screenDx < 0) {
      worldDx = mapping.LEFT.dx;
      worldDy = mapping.LEFT.dy;
    } else if (screenDx > 0) {
      worldDx = mapping.RIGHT.dx;
      worldDy = mapping.RIGHT.dy;
    }

    const targetX = loop.player.gridX + worldDx;
    const targetY = loop.player.gridY + worldDy;
    loop.tryMove(targetX, targetY);
    return;
  }

  // Process next step along autoMovePath if active and no directional keys are held
  if (loop.autoMovePath && loop.autoMovePath.length > 0) {
    const nextStep = loop.autoMovePath.shift();
    const moved = loop.tryMove(nextStep.x, nextStep.y);
    if (!moved) {
      loop.autoMovePath = null;
      loop.clickTarget = null;
    }
  }
}

/**
 * Find the shortest walkable path to the target grid coordinate using Breadth-First Search (BFS).
 * Respects elevation, ramps, bridges, and door keys using CollisionEngine.checkMove.
 * If the target cell is a solid obstacle (e.g. wall, lever on wall, closed gate),
 * finds the path to the closest walkable adjacent cell.
 * @param {number} targetX
 * @param {number} targetY
 * @returns {Array<{x: number, y: number}>|null} Array of path steps, or null if unreachable
 */
export function findPathTo(loop, targetX, targetY) {
  if (targetX < 0 || targetX >= loop.level.dimensions.width || targetY < 0 || targetY >= loop.level.dimensions.height) {
    return null;
  }

  const startX = loop.player.gridX;
  const startY = loop.player.gridY;
  const startElev = loop.player.elevation;

  if (startX === targetX && startY === targetY) {
    return [];
  }

  const queue = [{ x: startX, y: startY, elevation: startElev, path: [] }];
  const visited = new Set([`${startX},${startY},${startElev}`]);
  let bestAdjacentPath = null;

  let iterations = 0;
  const maxIterations = 3500;

  while (queue.length > 0 && iterations++ < maxIterations) {
    const curr = queue.shift();

    // If we directly reached target:
    if (curr.x === targetX && curr.y === targetY) {
      return curr.path;
    }

    // If target tile itself is adjacent and non-walkable directly (e.g. wall, closed door, lever), record shortest adjacent path
    if (!bestAdjacentPath && Math.abs(curr.x - targetX) + Math.abs(curr.y - targetY) === 1) {
      bestAdjacentPath = curr.path;
    }

    const neighbors = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];

    for (const n of neighbors) {
      const nx = curr.x + n.dx;
      const ny = curr.y + n.dy;

      if (nx < 0 || nx >= loop.level.dimensions.width || ny < 0 || ny >= loop.level.dimensions.height) {
        continue;
      }

      const check = CollisionEngine.checkMove(
        curr.x,
        curr.y,
        nx,
        ny,
        curr.elevation,
        loop.level,
        loop.entities,
        loop.player.inventory
      );

      if (check.allowed) {
        const nextElevation = check.nextElevation;
        const key = `${nx},${ny},${nextElevation}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            x: nx,
            y: ny,
            elevation: nextElevation,
            path: [...curr.path, { x: nx, y: ny }],
          });
        }
      }
    }
  }

  return bestAdjacentPath;
}

/**
 * Attempt to move player towards target cell coordinate
 * @param {number} targetX
 * @param {number} targetY
 * @returns {boolean} Whether movement was allowed and started
 */
export function tryMove(loop, targetX, targetY) {
  if (loop.player.isMoving || loop.camera.mode === 'freepan' || (loop.camera?.isRotating?.() ?? false)) return false;

  // Check collision & elevation change
  const check = CollisionEngine.checkMove(
    loop.player.gridX,
    loop.player.gridY,
    targetX,
    targetY,
    loop.player.elevation,
    loop.level,
    loop.entities,
    loop.player.inventory
  );

  loop.logger.logMoveAttempt({
    fromX: loop.player.gridX,
    fromY: loop.player.gridY,
    fromElevation: loop.player.elevation,
    toX: targetX,
    toY: targetY,
    allowed: check.allowed,
    nextElevation: check.nextElevation,
    reason: check.reason,
    elapsedMs: loop.elapsedTime,
  });

  if (check.allowed) {
    if (loop.isDisambiguating) {
      loop.closeDisambiguation();
    }
    // If door was unlocked
    if (check.doorToUnlock) {
      check.doorToUnlock.open();
      loop.player.removeKey(check.doorToUnlock.requiresKey);
      const doorWx = targetX * loop.camera.tileSize + loop.camera.tileSize / 2;
      const doorWy = targetY * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnParticles(doorWx, doorWy, check.doorToUnlock.color, 25);
      loop.renderer.spawnShockwave(doorWx, doorWy, check.doorToUnlock.color, 36);
      loop.renderer.spawnFloatingText(doorWx, doorWy, '🔓 Gate Unlocked!', check.doorToUnlock.color || '#38bdf8');
      loop.logger.logDoorUnlocked({
        doorId: check.doorToUnlock.id,
        keyUsed: check.doorToUnlock.requiresKey,
        atX: targetX,
        atY: targetY,
        elapsedMs: loop.elapsedTime,
      });
      globalEvents.emit('door:unlocked', {
        doorId: check.doorToUnlock.id,
        doorName: check.doorToUnlock.name || 'Gate',
        keyUsed: check.doorToUnlock.requiresKey,
        color: check.doorToUnlock.color,
        x: targetX,
        y: targetY,
      });
      loop.notifyUI();
    }

    if (check.nextElevation !== loop.player.elevation) {
      globalEvents.emit('player:elevation_changed', {
        from: loop.player.elevation,
        to: check.nextElevation,
        ascending: check.nextElevation > loop.player.elevation,
      });
    }

    if (loop.lastRoomSpawn && (targetX !== loop.lastRoomSpawn.x || targetY !== loop.lastRoomSpawn.y)) {
      loop.lastRoomSpawn = null;
    }

    loop.player.startMove(targetX, targetY, check.nextElevation);

    // Terrain-aware footstep audio event (BL-164, ADR-0047)
    let terrain = 'stone';
    const groundTile = loop.level?.layers?.ground?.[targetY]?.[targetX];
    const overheadTile = loop.level?.layers?.overhead?.[targetY]?.[targetX];
    if (check.nextElevation > 0 || groundTile === TILES.BRIDGE_EW || groundTile === TILES.BRIDGE_NS || overheadTile === TILES.BRIDGE_EW || overheadTile === TILES.BRIDGE_NS || overheadTile === TILES.PLATFORM) {
      terrain = 'wood';
    } else if (loop.level?.config?.theme === 'aqueduct') {
      terrain = 'water';
    }
    globalEvents.emit('player:step', { x: targetX, y: targetY, elevation: check.nextElevation, terrain });

    return true;
  } else if (check.reason === 'door_locked' && check.doorToUnlock) {
    const now = performance.now();
    if (!loop.lastLockedDoorFeedback || now - loop.lastLockedDoorFeedback > 450) {
      loop.lastLockedDoorFeedback = now;
      let reqKey = loop.entities.find(e => e.id === check.doorToUnlock.requiresKey);
      if (!reqKey && loop.level.rooms) {
        for (const room of Object.values(loop.level.rooms)) {
          reqKey = (room.entities || []).find(e => e.id === check.doorToUnlock.requiresKey);
          if (reqKey) break;
        }
      }
      const reqKeyName = reqKey?.name || 'Matching Key';
      const doorWx = targetX * loop.camera.tileSize + loop.camera.tileSize / 2;
      const doorWy = targetY * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnFloatingText(doorWx, doorWy, `🔒 Needs ${reqKeyName}`, check.doorToUnlock.color || '#f43f5e');
      globalEvents.emit('door:locked', {
        doorId: check.doorToUnlock.id,
        doorName: check.doorToUnlock.name || 'Gate',
        requiredKeyId: check.doorToUnlock.requiresKey,
        requiredKeyName: reqKeyName,
        color: check.doorToUnlock.color || '#f43f5e',
        x: targetX,
        y: targetY,
      });
    }
    return false;
  } else if (check.reason === 'puzzle_gate_locked' && check.puzzleGate) {
    const now = performance.now();
    if (!loop.lastPuzzleGateFeedback || now - loop.lastPuzzleGateFeedback > 600) {
      loop.lastPuzzleGateFeedback = now;
      loop.openPuzzleGateModal(check.puzzleGate);
    }
    return false;
  }
  return false;
}

/**
 * Process manual camera pan when in Free-Pan mode
 */
export function processFreePanMovement(loop, dt) {
  let screenDx = 0;
  let screenDy = 0;

  if (loop.inputManager) {
    const poll = loop.inputManager.poll(dt);
    screenDx = poll.dx;
    screenDy = poll.dy;
  } else {
    for (const code of loop.keysDown) {
      if (KEY_CODES.UP.includes(code)) screenDy -= 1;
      else if (KEY_CODES.DOWN.includes(code)) screenDy += 1;
      else if (KEY_CODES.LEFT.includes(code)) screenDx -= 1;
      else if (KEY_CODES.RIGHT.includes(code)) screenDx += 1;
    }
  }

  if (screenDx !== 0 || screenDy !== 0) {
    const speed = loop.camera.panSpeed * dt;
    const angle = loop.camera?.getDiscreteRotation?.() ?? 0;
    const mapping = SCREEN_TO_WORLD_DELTAS[angle] || SCREEN_TO_WORLD_DELTAS[0];
    let worldDx = 0;
    let worldDy = 0;

    if (screenDy < 0) { worldDx += mapping.UP.dx; worldDy += mapping.UP.dy; }
    if (screenDy > 0) { worldDx += mapping.DOWN.dx; worldDy += mapping.DOWN.dy; }
    if (screenDx < 0) { worldDx += mapping.LEFT.dx; worldDy += mapping.LEFT.dy; }
    if (screenDx > 0) { worldDx += mapping.RIGHT.dx; worldDy += mapping.RIGHT.dy; }

    loop.camera.panBy(
      worldDx * speed,
      worldDy * speed,
      loop.level.dimensions.width,
      loop.level.dimensions.height
    );
  }
}
