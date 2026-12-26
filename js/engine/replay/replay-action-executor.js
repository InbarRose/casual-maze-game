/**
 * Replay Action Executor & GameLoop Playback Driver (BL-140, ADR-007)
 */

import { GameLoop } from '../game-loop.js';
import { ENTITY_TYPES } from '../../core/constants.js';

export const REPLAY_STATES = Object.freeze({
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
});


export function initReplayGameLoop(player) {
  if (player.gameLoop) {
    player.gameLoop.destroy();
    player.gameLoop = null;
  }

  if (!player.canvas || !player.level) return;

  // Never default minimap to player.canvas! Minimap constructor modifies canvas.width & height to 180,
  // which mutates the main viewport resolution and overwrites the main render with the radar.
  const minimap = player.minimapCanvas || null;
  player.gameLoop = new GameLoop({
    mainCanvas: player.canvas,
    minimapCanvas: minimap,
    level: JSON.parse(JSON.stringify(player.level)),
    uiCallbacks: player.uiCallbacks || {},
  });

  // Calibrate camera viewport bounds to main canvas size
  if (player.gameLoop.camera && player.canvas.width && player.canvas.height) {
    player.gameLoop.camera.resize(player.canvas.width, player.canvas.height);
  }

  // Start renderer and initial paint
  if (typeof requestAnimationFrame !== 'undefined') {
    player.gameLoop.start();
  } else {
    player.gameLoop.isRunning = true;
  }
  if (player.gameLoop.renderer && typeof player.gameLoop.renderer.render === 'function') {
    player.gameLoop.render();
  }
}


export function executeReplayAction(player, action) {
  if (!player.gameLoop || !action) return;

  const ts = player.gameLoop.tileSize || 36;

  // Determine movement direction and cardinal orientation (BL-116)
  let facing = null;
  if (action.to && (action.from || player.gameLoop.player.gridX !== undefined)) {
    const fromX = action.from?.x ?? player.gameLoop.player.gridX;
    const fromY = action.from?.y ?? player.gameLoop.player.gridY;
    const dx = action.to.x - fromX;
    const dy = action.to.y - fromY;
    if (dx > 0) facing = 'east';
    else if (dx < 0) facing = 'west';
    else if (dy > 0) facing = 'south';
    else if (dy < 0) facing = 'north';
  }
  if (!facing && action.direction && action.direction !== 'none') {
    const map = {
      up: 'north',
      down: 'south',
      left: 'west',
      right: 'east',
      north: 'north',
      south: 'south',
      east: 'east',
      west: 'west',
    };
    facing = map[String(action.direction).toLowerCase()] || null;
  }

  if (action.action === 'teleport' || action.isWarp) {
    player.gameLoop.player.gridX = action.to.x;
    player.gameLoop.player.gridY = action.to.y;
    player.gameLoop.player.elevation = action.to.elevation || 0;
    player.gameLoop.player.worldX = action.to.x * ts + ts / 2;
    player.gameLoop.player.worldY = action.to.y * ts + ts / 2;
    player.gameLoop.player.isMoving = false;
    player.gameLoop.player.moveProgress = 0;
    if (action.direction && action.direction !== 'none') {
      player.gameLoop.player.facing = action.direction;
    } else if (facing) {
      if (typeof player.gameLoop.player.setFacing === 'function') {
        player.gameLoop.player.setFacing(facing);
      } else {
        player.gameLoop.player.facing = facing;
      }
    }
    player.gameLoop.handleCellArrival();
  } else if (action.action === 'move') {
    // Auto-unlock puzzle gate if encountering one during playback
    const targetPuzzle = player.gameLoop.entities.find(
      e => e.type === ENTITY_TYPES.PUZZLE_GATE && e.x === action.to.x && e.y === action.to.y
    );
    if (targetPuzzle && !targetPuzzle.isUnlocked) {
      targetPuzzle.unlock();
    }

    player.gameLoop.tryMove(action.to.x, action.to.y);
    player.gameLoop.player.gridX = action.to.x;
    player.gameLoop.player.gridY = action.to.y;
    player.gameLoop.player.elevation = action.to.elevation || 0;
    player.gameLoop.player.worldX = action.to.x * ts + ts / 2;
    player.gameLoop.player.worldY = action.to.y * ts + ts / 2;
    player.gameLoop.player.isMoving = false;
    player.gameLoop.player.moveProgress = 0;
    if (action.direction && action.direction !== 'none') {
      player.gameLoop.player.facing = action.direction;
    } else if (facing) {
      if (typeof player.gameLoop.player.setFacing === 'function') {
        player.gameLoop.player.setFacing(facing);
      } else {
        player.gameLoop.player.facing = facing;
      }
    }
    // Animate walking stride cadence via pulseTimer
    player.gameLoop.player.pulseTimer = (player.gameLoop.player.pulseTimer || 0) + 0.45;
    player.gameLoop.handleCellArrival();
  } else if (action.action === 'rotate') {
    if (player.gameLoop.camera) {
      const targetAngle = action.toAngle !== undefined ? action.toAngle : action.angle;
      if (targetAngle !== undefined) {
        player.gameLoop.camera.setRotation(targetAngle, true);
      } else if (action.direction === 'left' || action.direction === 'ccw') {
        player.gameLoop.rotateLeft();
      } else {
        player.gameLoop.rotateRight();
      }
    }
  } else if (action.action === 'interact') {
    if (action.target === 'lever') {
      const lever = player.gameLoop.entities.find(e => e.type === 'lever' && (action.leverId ? e.id === action.leverId : (e.x === action.x && e.y === action.y)));
      if (lever) {
        lever.toggle(player.gameLoop.level);
      }
    } else {
      player.gameLoop.handleManualInteract();
    }
  }

  if (player.gameLoop.camera) {
    player.gameLoop.camera.snapTo(
      player.gameLoop.player.worldX,
      player.gameLoop.player.worldY,
      player.gameLoop.level.dimensions.width,
      player.gameLoop.level.dimensions.height
    );
  }

  player.gameLoop.update(0.016);
  if (player.gameLoop.render) {
    player.gameLoop.render();
  }
}

export function stepReplayForward(player) {
  if (!player.replay || player.currentStep >= player.totalSteps) {
    player.pause();
    player._setState(REPLAY_STATES.COMPLETED);
    return false;
  }

  const action = player.replay.actions[player.currentStep];
  player.currentStep++;
  player._executeAction(action);
  player._notifyStep();

  if (player.currentStep >= player.totalSteps) {
    player._setState(REPLAY_STATES.COMPLETED);
    if (player.isLooping) {
      if (player._loopTimer) clearTimeout(player._loopTimer);
      player._loopTimer = setTimeout(() => {
        if (player.isLooping && player.state === REPLAY_STATES.COMPLETED) {
          player.restart();
          player.play();
        }
      }, 900);
    } else {
      player.pause();
    }
  }

  return true;
}

export function stepReplayBackward(player) {
  if (player.currentStep <= 0) return;
  player.seekTo(player.currentStep - 1);
}

export function seekReplayTo(player, targetIndex) {
  if (!player.replay) return;

  player.pause();
  player.isSeeking = true;
  const clamped = Math.max(0, Math.min(player.totalSteps, Math.round(targetIndex)));

  // Re-initialize clean loop and fast-forward actions
  player._initGameLoop();
  for (let i = 0; i < clamped; i++) {
    player._executeAction(player.replay.actions[i]);
  }

  player.currentStep = clamped;
  player.isSeeking = false;
  player._setState(clamped >= player.totalSteps ? REPLAY_STATES.COMPLETED : REPLAY_STATES.PAUSED);
  player._notifyStep();
}
