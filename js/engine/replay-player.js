/**
 * Casual Maze Game — Replay Player Engine
 * 
 * Provides an interactive visual playback controller for recorded sessions
 * and computed walkthroughs. Supports play, pause, step-by-step advance/rewind,
 * timeline seeking, and variable playback speeds.
 */

import { GameLoop } from './game-loop.js';
import { ENTITY_TYPES } from '../core/constants.js';
import {
  REPLAY_STATES,
  initReplayGameLoop,
  executeReplayAction,
  stepReplayForward,
  stepReplayBackward,
  seekReplayTo,
} from './replay/replay-action-executor.js';
export { REPLAY_STATES };
export class ReplayPlayer {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {HTMLCanvasElement} [options.minimapCanvas]
   * @param {object} [options.level]
   * @param {object} [options.replay]
   * @param {Function} [options.onStep]
   * @param {Function} [options.onStateChange]
   * @param {number} [options.baseStepDelay=280] Delay per step in ms at 1x speed
   */
  constructor(options = {}) {
    this.canvas = options.canvas || null;
    this.minimapCanvas = options.minimapCanvas || null;
    this.uiCallbacks = options.uiCallbacks || {};
    this.onStep = options.onStep || (() => {});
    this.onStateChange = options.onStateChange || (() => {});
    this.baseStepDelay = options.baseStepDelay || 280;
    this.isLooping = options.isLooping || false;
    this.isSeeking = false;

    this.level = null;
    this.replay = null;
    this.gameLoop = null;

    this.currentStep = 0;
    this.totalSteps = 0;
    this.state = REPLAY_STATES.IDLE;
    this.speed = 1.0;
    this._timer = null;
    this._loopTimer = null;

    if (options.level && options.replay) {
      this.load(options.level, options.replay);
    }
  }

  /**
   * Load level and replay payload
   * @param {object} level
   * @param {object} replay
   */
  load(level, replay) {
    this.pause();
    this.level = JSON.parse(JSON.stringify(level));
    this.replay = JSON.parse(JSON.stringify(replay));

    // Force map revealed for clear visual debugging and walkthrough inspection
    if (this.level.config) {
      this.level.config.mapRevealed = true;
    }

    const actions = this.replay?.actions || [];
    this.totalSteps = actions.length;
    this.currentStep = 0;

    this._initGameLoop();
    this._setState(REPLAY_STATES.PAUSED);
    this._notifyStep();
  }

  /**
   * Initialize internal GameLoop instance
   * @private
   */
  _initGameLoop() { return initReplayGameLoop(this); }
  /**
   * Transition playback state
   * @private
   * @param {string} newState
   */
  _setState(newState) {
    if (this.state === newState) return;
    this.state = newState;
    this.onStateChange(this.state);
  }

  /**
   * Notify step listener
   * @private
   */
  _notifyStep() {
    const action = this.replay?.actions?.[this.currentStep - 1] || null;
    this.onStep({
      currentStep: this.currentStep,
      totalSteps: this.totalSteps,
      action,
      timeMs: action ? action.elapsedMs : 0,
      isFinished: this.currentStep >= this.totalSteps,
    });
  }

  /**
   * Play replay continuously
   */
  play() {
    if (!this.replay || this.totalSteps === 0) return;

    if (this.currentStep >= this.totalSteps) {
      this.seekTo(0);
    }

    this._setState(REPLAY_STATES.PLAYING);
    this._scheduleNextTick();
  }

  /**
   * Pause playback
   */
  pause() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    if (this._loopTimer) {
      clearTimeout(this._loopTimer);
      this._loopTimer = null;
    }
    if (this.gameLoop?.player) {
      this.gameLoop.player.isMoving = false;
      this.gameLoop.player.moveProgress = 0;
    }
    if (this.state === REPLAY_STATES.PLAYING) {
      this._setState(REPLAY_STATES.PAUSED);
    }
  }

  /**
   * Set discrete zoom level in Replay Theatre (BL-116)
   * @param {number} level
   * @param {boolean} [snap=false]
   * @returns {number}
   */
  setZoom(level, snap = false) {
    if (this.gameLoop && typeof this.gameLoop.setZoom === 'function') {
      const zoom = this.gameLoop.setZoom(level, snap);
      if (this.gameLoop.render) this.gameLoop.render();
      return zoom;
    }
    return 1.0;
  }

  /**
   * Zoom in to next discrete step in Replay Theatre
   * @returns {number}
   */
  zoomIn() {
    if (this.gameLoop && typeof this.gameLoop.zoomIn === 'function') {
      const zoom = this.gameLoop.zoomIn();
      if (this.gameLoop.render) this.gameLoop.render();
      return zoom;
    }
    return 1.0;
  }

  /**
   * Zoom out to previous discrete step in Replay Theatre
   * @returns {number}
   */
  zoomOut() {
    if (this.gameLoop && typeof this.gameLoop.zoomOut === 'function') {
      const zoom = this.gameLoop.zoomOut();
      if (this.gameLoop.render) this.gameLoop.render();
      return zoom;
    }
    return 1.0;
  }

  /**
   * Reset zoom to default 1.0x in Replay Theatre
   * @returns {number}
   */
  resetZoom() {
    if (this.gameLoop && typeof this.gameLoop.resetZoom === 'function') {
      const zoom = this.gameLoop.resetZoom();
      if (this.gameLoop.render) this.gameLoop.render();
      return zoom;
    }
    return 1.0;
  }

  /**
   * Get active viewport zoom level in Replay Theatre
   * @returns {number}
   */
  get zoom() {
    return this.gameLoop?.camera?.zoom ?? 1.0;
  }

  /**
   * Toggle between play and pause
   */
  togglePlay() {
    if (this.state === REPLAY_STATES.PLAYING) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Schedule the next replay step
   * @private
   */
  _scheduleNextTick() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }

    if (this.state !== REPLAY_STATES.PLAYING) return;

    const delay = Math.max(20, Math.round(this.baseStepDelay / this.speed));
    this._timer = setTimeout(() => {
      const advanced = this.stepForward();
      if (advanced && this.state === REPLAY_STATES.PLAYING) {
        this._scheduleNextTick();
      }
    }, delay);
  }

  /**
   * Execute single action
   * @private
   * @param {object} action
   */
  _executeAction(action) { return executeReplayAction(this, action); }

  /**
   * Set perspective mode ('angled' | 'topdown')
   * @param {'angled'|'topdown'} mode
   */
  setPerspective(mode) {
    if (this.gameLoop?.renderer) {
      this.gameLoop.renderer.setPerspective(mode);
      if (this.gameLoop.render) {
        this.gameLoop.render();
      }
    }
  }

  /**
   * Get current perspective mode
   * @returns {'angled'|'topdown'}
   */
  getPerspective() {
    return this.gameLoop?.renderer?.perspective || 'angled';
  }

  /**
   * Advance one step forward
   * @returns {boolean} Whether step was executed
   */
  stepForward() { return stepReplayForward(this); }

  /**
   * Step backward one step
   */
  stepBackward() { return stepReplayBackward(this); }

  /**
   * Seek to arbitrary step index
   * @param {number} targetIndex
   */
  seekTo(targetIndex) { return seekReplayTo(this, targetIndex); }

  /**
   * Jump directly to final step
   */
  jumpToEnd() {
    this.seekTo(this.totalSteps);
  }

  /**
   * Set continuous looping
   * @param {boolean} val
   */
  setLooping(val) {
    this.isLooping = Boolean(val);
  }

  /**
   * Toggle continuous looping
   * @returns {boolean}
   */
  toggleLoop() {
    this.isLooping = !this.isLooping;
    return this.isLooping;
  }

  /**
   * Toggle camera perspective between 2.5D and top-down
   * @returns {'angled'|'topdown'}
   */
  togglePerspective() {
    if (this.gameLoop) {
      this.gameLoop.togglePerspective();
      return this.gameLoop.renderer?.perspective || 'angled';
    }
    return 'angled';
  }

  /**
   * Rotate camera 90° CCW
   */
  rotateLeft() {
    if (this.gameLoop) {
      this.gameLoop.rotateLeft();
    }
  }

  /**
   * Rotate camera 90° CW
   */
  rotateRight() {
    if (this.gameLoop) {
      this.gameLoop.rotateRight();
    }
  }

  /**
   * Resize viewport canvas and camera
   * @param {number} width
   * @param {number} height
   */
  resize(width, height) {
    if (this.canvas) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    if (this.gameLoop?.camera) {
      this.gameLoop.camera.resize(width, height);
    }
    if (this.gameLoop?.render) {
      this.gameLoop.render();
    }
  }

  /**
   * Return metadata for current loaded level
   * @returns {object|null}
   */
  getLevelInfo() {
    if (!this.level) return null;
    return {
      id: this.level.id,
      title: this.level.title || `Level ${this.level.id}`,
      theme: this.level.config?.theme || 'dungeon',
      dimensions: this.level.dimensions || { width: 0, height: 0 },
      parSteps: this.level.parSteps || 0,
      parTime: this.level.parTime || 0,
    };
  }

  /**
   * Restart replay from beginning
   */
  restart() {
    this.seekTo(0);
  }

  /**
   * Set playback speed multiplier (e.g. 0.5, 1.0, 2.0, 4.0)
   * @param {number} speed
   */
  setSpeed(speed) {
    this.speed = Math.max(0.1, Math.min(10.0, Number(speed) || 1.0));
  }

  /**
   * Teardown and clean up resources
   */
  destroy() {
    this.pause();
    if (this.gameLoop) {
      this.gameLoop.destroy();
      this.gameLoop = null;
    }
  }
}
