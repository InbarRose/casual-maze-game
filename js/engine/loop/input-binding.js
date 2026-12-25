/**
 * Casual Maze Game — GameLoop Sub-module: input-binding
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { ELEVATION, MOUSE_MOVE_MODES } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';
import { Minimap } from '../minimap.js';
import { GAME_COMMANDS } from '../input-manager.js';

/**
 * Bind keyboard, mouse, gamepad, and touch events
 */
export function bindInputs(loop) {
  if (loop.inputManager) {
    loop.inputManager.on(GAME_COMMANDS.INTERACT, () => {
      loop.triggerInteract();
    });
    loop.inputManager.on(GAME_COMMANDS.SELECT_OPTION, ({ index }) => {
      loop.handleManualInteract(index);
    });
    loop.inputManager.on(GAME_COMMANDS.ROTATE_LEFT, () => {
      loop.rotateLeft();
    });
    loop.inputManager.on(GAME_COMMANDS.ROTATE_RIGHT, () => {
      loop.rotateRight();
    });
    loop.inputManager.on(GAME_COMMANDS.TOGGLE_VIEW_MODE, () => {
      loop.togglePerspective();
    });
    loop.inputManager.on(GAME_COMMANDS.ZOOM_IN, () => {
      loop.zoomIn();
    });
    loop.inputManager.on(GAME_COMMANDS.ZOOM_OUT, () => {
      loop.zoomOut();
    });
    loop.inputManager.on(GAME_COMMANDS.ZOOM_RESET, () => {
      loop.resetZoom();
    });
    loop.inputManager.on(GAME_COMMANDS.TOGGLE_MAP, () => {
      loop.toggleFreePan();
    });
    loop.inputManager.on(GAME_COMMANDS.RESTART, () => {
      if (typeof loop.uiCallbacks.onRequestRestart === 'function') {
        loop.uiCallbacks.onRequestRestart();
      } else {
        loop.restartLevel();
      }
    });
    loop.inputManager.on(GAME_COMMANDS.PAUSE, () => {
      if (loop.isDisambiguating) {
        loop.closeDisambiguation();
        return;
      }
      if (typeof loop.uiCallbacks.onTogglePause === 'function') {
        loop.uiCallbacks.onTogglePause();
      } else {
        globalEvents.emit('game:pause_toggle');
      }
    });
  }

  // Auto-Pause & Resume synchronization (BL-92, ADR-0010)
  globalEvents.on('game:paused', () => {
    loop.isPaused = true;
  });
  globalEvents.on('game:resumed', () => {
    loop.isPaused = false;
    loop.lastTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  });

  loop.handleKeyDown = (e) => {
    if (loop.inputManager) {
      loop.inputManager.handleKeyDown(e);
    }
  };

  loop.handleKeyUp = (e) => {
    if (loop.inputManager) {
      loop.inputManager.handleKeyUp(e);
    }
  };

  if (typeof window !== 'undefined' && loop.inputManager) {
    loop.inputManager.attach(window);
  }

  // Minimap Click & Drag for Free-Pan, Pinch-to-Zoom & Double-Tap (BL-17)
  let initialPinchDist = 0;
  let initialMinimapZoom = 1.0;
  let lastMinimapTapTime = 0;
  let touchMinimapStartX = 0;
  let touchMinimapStartY = 0;

  loop.handleMinimapMouseDown = (e) => {
    loop.isDraggingMinimap = true;
    if (loop.minimap.zoom <= 1.05) {
      loop.panToMinimapClick(e);
    }
  };

  loop.handleMinimapMouseMove = (e) => {
    if (loop.isDraggingMinimap) {
      if (loop.minimap.zoom > 1.05) {
        const rect = loop.minimapCanvas?.getBoundingClientRect?.() || { width: 180, height: 180 };
        const gridDeltaX = -((e.movementX || 0) / (rect.width || 1)) * (loop.level.dimensions.width / loop.minimap.zoom);
        const gridDeltaY = -((e.movementY || 0) / (rect.height || 1)) * (loop.level.dimensions.height / loop.minimap.zoom);
        loop.minimap.panBy(gridDeltaX, gridDeltaY, loop.level);
      } else {
        loop.panToMinimapClick(e);
      }
    }
  };

  loop.handleMinimapMouseUp = () => {
    loop.isDraggingMinimap = false;
  };

  loop.handleMinimapWheel = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    loop.minimap.zoomBy(delta);
  };

  loop.handleMinimapTouchStart = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (e.touches?.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      initialPinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      initialMinimapZoom = loop.minimap.zoom;
    } else if (e.touches?.length === 1) {
      touchMinimapStartX = e.touches[0].clientX;
      touchMinimapStartY = e.touches[0].clientY;

      const now = performance.now();
      if (lastMinimapTapTime > 0 && (now - lastMinimapTapTime) < 300) {
        if (loop.minimap.zoom > 1.05) {
          loop.minimap.resetView();
        } else {
          loop.minimap.setZoom(2.2);
        }
        lastMinimapTapTime = 0;
        return;
      }
      lastMinimapTapTime = now;

      loop.isDraggingMinimap = true;
      if (loop.minimap.zoom <= 1.05) {
        loop.panToMinimapClick(e.touches[0]);
      }
    }
  };

  loop.handleMinimapTouchMove = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (e.touches?.length === 2 && initialPinchDist > 0) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const scale = currentDist / (initialPinchDist || 1);
      loop.minimap.setZoom(initialMinimapZoom * scale);
    } else if (e.touches?.length === 1 && loop.isDraggingMinimap) {
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      const deltaPixelX = curX - touchMinimapStartX;
      const deltaPixelY = curY - touchMinimapStartY;
      touchMinimapStartX = curX;
      touchMinimapStartY = curY;

      if (loop.minimap.zoom > 1.05) {
        const rect = loop.minimapCanvas?.getBoundingClientRect?.() || { width: 180, height: 180 };
        const gridDeltaX = -(deltaPixelX / (rect.width || 1)) * (loop.level.dimensions.width / loop.minimap.zoom);
        const gridDeltaY = -(deltaPixelY / (rect.height || 1)) * (loop.level.dimensions.height / loop.minimap.zoom);
        loop.minimap.panBy(gridDeltaX, gridDeltaY, loop.level);
      } else {
        loop.panToMinimapClick(e.touches[0]);
      }
    }
  };

  loop.handleMinimapTouchEnd = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (!e.touches || e.touches.length < 2) {
      initialPinchDist = 0;
    }
    if (!e.touches || e.touches.length === 0) {
      loop.isDraggingMinimap = false;
    }
  };

  if (loop.minimapCanvas && typeof loop.minimapCanvas.addEventListener === 'function') {
    loop.minimapCanvas.addEventListener('mousedown', loop.handleMinimapMouseDown);
    loop.minimapCanvas.addEventListener('touchstart', loop.handleMinimapTouchStart, { passive: false });
    loop.minimapCanvas.addEventListener('touchmove', loop.handleMinimapTouchMove, { passive: false });
    loop.minimapCanvas.addEventListener('touchend', loop.handleMinimapTouchEnd, { passive: false });
    loop.minimapCanvas.addEventListener('touchcancel', loop.handleMinimapTouchEnd, { passive: false });
    loop.minimapCanvas.addEventListener('wheel', loop.handleMinimapWheel, { passive: false });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('mousemove', loop.handleMinimapMouseMove);
    window.addEventListener('mouseup', loop.handleMinimapMouseUp);
  }

  // Click / Tap to Move & Interact on Canvas
  loop.handleCanvasPointerDown = (e) => {
    if (e.pointerType === 'touch') return;
    if (loop.camera.mode === 'freepan' || (loop.camera?.isRotating?.() ?? false)) return;
    if (e.button !== undefined && e.button !== 0) return;

    if (!loop.canvas) return;
    const rect = loop.canvas.getBoundingClientRect();
    const scaleX = loop.canvas.width / (rect.width || 1);
    const scaleY = loop.canvas.height / (rect.height || 1);
    const canvasX = (e.clientX - rect.left) * scaleX;
    const canvasY = (e.clientY - rect.top) * scaleY;

    const worldPos = loop.camera.screenToWorld(canvasX, canvasY, true);
    const targetGridX = Math.floor(worldPos.x / loop.tileSize);
    const targetGridY = Math.floor(worldPos.y / loop.tileSize);

    if (targetGridX < 0 || targetGridX >= loop.level.dimensions.width || targetGridY < 0 || targetGridY >= loop.level.dimensions.height) {
      return;
    }

    // If clicking own tile: interact!
    if (targetGridX === loop.player.gridX && targetGridY === loop.player.gridY) {
      loop.handleManualInteract({ x: targetGridX, y: targetGridY });
      return;
    }

    // If clicking an adjacent interactable (lever, door, puzzle gate, pedestal, etc.): face it and interact
    const dist = Math.abs(targetGridX - loop.player.gridX) + Math.abs(targetGridY - loop.player.gridY);
    if (dist === 1) {
      const availableInteractions = loop.getAllAvailableInteractions();
      const candidate = availableInteractions.find(
        c => c.x === targetGridX && c.y === targetGridY && (c.elevation ?? ELEVATION.GROUND) === loop.player.elevation
      );
      if (candidate) {
        if (targetGridX > loop.player.gridX) loop.player.facing = 'east';
        else if (targetGridX < loop.player.gridX) loop.player.facing = 'west';
        else if (targetGridY > loop.player.gridY) loop.player.facing = 'south';
        else if (targetGridY < loop.player.gridY) loop.player.facing = 'north';
        loop.handleManualInteract(candidate);
        return;
      }
    }

    // Pointer navigation check (BL-100)
    if (loop.mouseMoveMode === MOUSE_MOVE_MODES.DISABLED) {
      return; // Movement via pointer is disabled
    }
    if (loop.mouseMoveMode === MOUSE_MOVE_MODES.DRAG_ONLY) {
      return; // Click-to-move pathfinding disabled; only drag/steering permitted
    }

    const path = loop.findPathTo(targetGridX, targetGridY);
    if (path && path.length > 0) {
      loop.autoMovePath = path;
      loop.clickTarget = {
        x: targetGridX,
        y: targetGridY,
        time: performance.now(),
        path: path.slice(0, 24),
        invalid: false,
      };
    } else {
      loop.clickTarget = {
        x: targetGridX,
        y: targetGridY,
        time: performance.now(),
        invalid: true,
      };
    }
  };

  // Main Canvas Mouse Wheel Zoom (BL-87, BL-116: discrete stepped zoom)
  loop.handleCanvasWheel = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (e.deltaY < 0) {
      loop.zoomIn();
    } else {
      loop.zoomOut();
    }
  };

  // Main Canvas Touch & Continuous Drag Steering Controls with 2-finger Pinch Zoom (BL-16, BL-67, BL-87, BL-116)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let touchHasMoved = false;
  let touchSteeringActive = false;
  let touchSteerDirection = null;
  let touchSteerInterval = null;
  let canvasPinchDist = 0;
  let canvasPinchStartZoom = 1.0;

  loop.stopTouchSteer = () => {
    if (touchSteerInterval) {
      clearInterval(touchSteerInterval);
      touchSteerInterval = null;
    }
    touchSteeringActive = false;
    touchSteerDirection = null;
  };

  loop.handleCanvasTouchStart = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    loop.stopTouchSteer();
    if (e.touches?.length === 2) {
      // Two-finger pinch to zoom
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      canvasPinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      canvasPinchStartZoom = loop.camera ? loop.camera.zoom : 1.0;
      return;
    }
    if (e.touches?.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartTime = performance.now();
      touchHasMoved = false;
    }
  };

  loop.handleCanvasTouchMove = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (e.touches?.length === 2 && canvasPinchDist > 0) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const scale = currentDist / (canvasPinchDist || 1);
      loop.setZoom(canvasPinchStartZoom * scale);
      return;
    }
    if (e.touches?.length === 1) {
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        touchHasMoved = true;
      }

      // In both modes, deliberate drag steering engages when distance exceeds 24px (BL-67)
      if (dist >= 24) {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        const direction = absX > absY ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');

        if (direction !== touchSteerDirection) {
          touchSteerDirection = direction;
          touchSteeringActive = true;
          loop.autoMovePath = null;
          loop.clickTarget = null;
          loop.tryMoveDirection(direction);

          if (touchSteerInterval) clearInterval(touchSteerInterval);
          touchSteerInterval = setInterval(() => {
            if (touchSteerDirection) {
              loop.tryMoveDirection(touchSteerDirection);
            }
          }, 120);
        }
      }
    }
  };

  loop.handleCanvasTouchEnd = (e) => {
    if (e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
    if (canvasPinchDist > 0) {
      canvasPinchDist = 0;
      loop.setZoom(loop.camera ? loop.camera.zoom : 1.0, true);
      return;
    }
    const hadSteering = touchSteeringActive;
    loop.stopTouchSteer();

    if (e.changedTouches?.length === 1) {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - touchStartX;
      const dy = endY - touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const elapsed = performance.now() - touchStartTime;

      // If continuous drag steering already executed, finish cleanly without initiating a tap move
      if (hadSteering) {
        return;
      }

      // Fast directional flick swipe in DRAG_ONLY mode
      if (loop.mouseMoveMode === MOUSE_MOVE_MODES.DRAG_ONLY && (absX >= 25 || absY >= 25) && elapsed < 400) {
        const direction = absX > absY ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        loop.autoMovePath = null;
        loop.clickTarget = null;
        loop.tryMoveDirection(direction);
        return;
      }

      // Tap detected: pathfind / interact!
      loop.handleCanvasPointerDown({
        clientX: endX,
        clientY: endY,
        button: 0,
      });
    }
  };

  if (loop.canvas && typeof loop.canvas.addEventListener === 'function') {
    loop.canvas.addEventListener('pointerdown', loop.handleCanvasPointerDown);
    loop.canvas.addEventListener('wheel', loop.handleCanvasWheel, { passive: false });
    loop.canvas.addEventListener('touchstart', loop.handleCanvasTouchStart, { passive: false });
    loop.canvas.addEventListener('touchmove', loop.handleCanvasTouchMove, { passive: false });
    loop.canvas.addEventListener('touchend', loop.handleCanvasTouchEnd, { passive: false });
    loop.canvas.addEventListener('touchcancel', loop.handleCanvasTouchEnd, { passive: false });
  }
}

/**
 * Cleanup listeners
 */
export function destroy(loop) {
  loop.stop();
  if (typeof loop.stopTouchSteer === 'function') {
    loop.stopTouchSteer();
  }
  if (loop.puzzleModal) {
    loop.puzzleModal.close();
  }
  if (loop.inputManager) {
    loop.inputManager.detach();
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', loop.handleKeyDown);
    window.removeEventListener('keyup', loop.handleKeyUp);
    window.removeEventListener('mousemove', loop.handleMinimapMouseMove);
    window.removeEventListener('mouseup', loop.handleMinimapMouseUp);
  }
  if (loop.minimapCanvas && typeof loop.minimapCanvas.removeEventListener === 'function') {
    loop.minimapCanvas.removeEventListener('mousedown', loop.handleMinimapMouseDown);
    loop.minimapCanvas.removeEventListener('touchstart', loop.handleMinimapTouchStart);
    loop.minimapCanvas.removeEventListener('touchmove', loop.handleMinimapTouchMove);
    loop.minimapCanvas.removeEventListener('touchend', loop.handleMinimapTouchEnd);
    loop.minimapCanvas.removeEventListener('touchcancel', loop.handleMinimapTouchEnd);
    loop.minimapCanvas.removeEventListener('wheel', loop.handleMinimapWheel);
  }
  if (loop.canvas && typeof loop.canvas.removeEventListener === 'function') {
    loop.canvas.removeEventListener('pointerdown', loop.handleCanvasPointerDown);
    loop.canvas.removeEventListener('wheel', loop.handleCanvasWheel);
    loop.canvas.removeEventListener('touchstart', loop.handleCanvasTouchStart);
    loop.canvas.removeEventListener('touchmove', loop.handleCanvasTouchMove);
    loop.canvas.removeEventListener('touchend', loop.handleCanvasTouchEnd);
    loop.canvas.removeEventListener('touchcancel', loop.handleCanvasTouchEnd);
  }
}
