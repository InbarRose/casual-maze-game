/**
 * Casual Maze Game — Procedural Web Audio Sound FX & Environmental Ambience Engine
 * 
 * 100% pure static, zero external dependencies, zero audio files to download.
 * Generates crisp, responsive game sound effects and continuous biome ambient
 * soundscapes procedurally via the browser's native Web Audio API oscillators,
 * biquad filters, and hierarchical gain envelopes.
 */

import { StorageManager } from '../core/storage.js';
import { globalEvents } from '../core/events.js';
import {
  normalizeBiome,
  getActiveBiome as _getActiveBiome,
  startAmbience as _startAmbience,
  buildDungeonAmbience,
  buildJungleAmbience,
  buildMagmaAmbience,
  buildGlacialAmbience,
  buildTempleAmbience,
  stopAmbience as _stopAmbience,
  pauseAmbience as _pauseAmbience,
  resumeAmbience as _resumeAmbience,
} from './audio/audio-ambience.js';

const STORAGE_KEY_MUTED = 'casual_maze_sound_muted';

class SoundFXEngine {
  constructor() {
    this._audioCtx = null;
    this._muted = false;
    this._initialized = false;

    // Volume levels (0.0 to 1.0)
    this._masterVolume = 0.8;
    this._sfxVolume = 0.85;
    this._bgmVolume = 0.5;

    // Gain Nodes
    this._masterGain = null;
    this._sfxGain = null;
    this._bgmGain = null;

    // Continuous Environmental Ambience State
    this._currentAmbienceBiome = null;
    this._ambienceGain = null;
    this._ambienceNodes = [];
    this._ambienceIntervals = [];

    this._loadMutePreference();
    this._loadVolumePreferences();
    this._initGlobalEventListeners();
  }

  /**
   * Load muted preference from localStorage if available
   * @private
   */
  _loadMutePreference() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY_MUTED);
        this._muted = stored === 'true';
      }
    } catch {
      this._muted = false;
    }
  }

  /**
   * Save muted preference to localStorage
   * @private
   */
  _saveMutePreference() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_MUTED, String(this._muted));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  /**
   * Load volume settings from storage
   * @private
   */
  _loadVolumePreferences() {
    try {
      this._masterVolume = StorageManager.getSetting('volume_master', 0.8);
      this._sfxVolume = StorageManager.getSetting('volume_sfx', 0.85);
      this._bgmVolume = StorageManager.getSetting('volume_bgm', 0.5);
    } catch {
      this._masterVolume = 0.8;
      this._sfxVolume = 0.85;
      this._bgmVolume = 0.5;
    }
  }

  /**
   * Set up hierarchical gain nodes:
   * destination <- masterGain <- (sfxGain + bgmGain)
   * @private
   */
  _initGainNodes() {
    if (!this._audioCtx || typeof this._audioCtx.createGain !== 'function') return;
    if (this._masterGain && this._sfxGain && this._bgmGain) return;

    try {
      this._masterGain = this._audioCtx.createGain();
      this._sfxGain = this._audioCtx.createGain();
      this._bgmGain = this._audioCtx.createGain();

      const currentTime = this._audioCtx.currentTime || 0;
      if (this._masterGain.gain && typeof this._masterGain.gain.setValueAtTime === 'function') {
        this._masterGain.gain.setValueAtTime(this._muted ? 0 : this._masterVolume, currentTime);
      }
      if (this._sfxGain.gain && typeof this._sfxGain.gain.setValueAtTime === 'function') {
        this._sfxGain.gain.setValueAtTime(this._sfxVolume, currentTime);
      }
      if (this._bgmGain.gain && typeof this._bgmGain.gain.setValueAtTime === 'function') {
        this._bgmGain.gain.setValueAtTime(this._bgmVolume, currentTime);
      }

      if (typeof this._sfxGain.connect === 'function') {
        this._sfxGain.connect(this._masterGain);
      }
      if (typeof this._bgmGain.connect === 'function') {
        this._bgmGain.connect(this._masterGain);
      }
      if (typeof this._masterGain.connect === 'function' && this._audioCtx.destination) {
        this._masterGain.connect(this._audioCtx.destination);
      }
    } catch {
      // Graceful fallback in environments with partial Web Audio API
    }
  }

  /**
   * Alias for _initGainNodes
   * @private
   */
  _initRouting() {
    this._initGainNodes();
  }

  /**
   * Lazily initialize or resume AudioContext upon first user interaction
   * @returns {AudioContext|null}
   */
  getContext() {
    if (this._audioCtx) {
      if (this._audioCtx.state === 'suspended' && typeof this._audioCtx.resume === 'function') {
        this._audioCtx.resume().catch(() => {});
      }
      this._initGainNodes();
      return this._audioCtx;
    }

    if (typeof window === 'undefined') return null;
    
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxClass) return null;

    try {
      this._audioCtx = new AudioCtxClass();
    } catch {
      return null;
    }

    if (this._audioCtx && this._audioCtx.state === 'suspended' && typeof this._audioCtx.resume === 'function') {
      this._audioCtx.resume().catch(() => {});
    }

    this._initialized = true;
    this._initGainNodes();
    return this._audioCtx;
  }

  /**
   * Returns whether sound effects are currently muted
   * @returns {boolean}
   */
  isMuted() {
    return this._muted;
  }

  /**
   * Set mute state
   * @param {boolean} muted
   */
  setMuted(muted) {
    this._muted = Boolean(muted);
    this._saveMutePreference();
    if (this._masterGain && this._audioCtx) {
      const target = this._muted ? 0 : this._masterVolume;
      const t = this._audioCtx.currentTime || 0;
      if (typeof this._masterGain.gain.setValueAtTime === 'function') {
        this._masterGain.gain.setValueAtTime(target, t);
      }
    }
  }

  /**
   * Toggle mute state
   * @returns {boolean} New mute state
   */
  toggleMute() {
    this.setMuted(!this._muted);
    return this._muted;
  }

  /**
   * Mute audio
   */
  mute() {
    this.setMuted(true);
  }

  /**
   * Unmute audio
   */
  unmute() {
    this.setMuted(false);
  }

  /**
   * Item collect chime (alias to playKeyPickup)
   */
  playCollect() {
    this.playKeyPickup();
  }

  /* =========================================================
   * REAL-TIME AUDIO GAIN SLIDERS (BL-25)
   * ========================================================= */

  /**
   * Set Master Volume level [0.0 to 1.0]
   * @param {number} volume
   * @returns {number} Clamped volume
   */
  setMasterVolume(volume) {
    const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
    this._masterVolume = clamped;
    try { StorageManager.setSetting('volume_master', clamped); } catch {}

    if (this._masterGain && this._audioCtx) {
      const target = this._muted ? 0 : clamped;
      const t = this._audioCtx.currentTime || 0;
      if (typeof this._masterGain.gain.setValueAtTime === 'function') {
        this._masterGain.gain.setValueAtTime(target, t);
      }
    }
    return this._masterVolume;
  }

  /**
   * Get Master Volume level [0.0 to 1.0]
   * @returns {number}
   */
  getMasterVolume() {
    return this._masterVolume;
  }

  /**
   * Set Sound Effects Volume level [0.0 to 1.0]
   * @param {number} volume
   * @returns {number} Clamped volume
   */
  setSfxVolume(volume) {
    const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
    this._sfxVolume = clamped;
    try { StorageManager.setSetting('volume_sfx', clamped); } catch {}

    if (this._sfxGain && this._audioCtx) {
      const t = this._audioCtx.currentTime || 0;
      if (typeof this._sfxGain.gain.setValueAtTime === 'function') {
        this._sfxGain.gain.setValueAtTime(clamped, t);
      }
    }
    return this._sfxVolume;
  }

  /**
   * Get Sound Effects Volume level [0.0 to 1.0]
   * @returns {number}
   */
  getSfxVolume() {
    return this._sfxVolume;
  }

  /**
   * Set Background Ambience / Music Volume level [0.0 to 1.0]
   * @param {number} volume
   * @returns {number} Clamped volume
   */
  setBgmVolume(volume) {
    const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
    this._bgmVolume = clamped;
    try { StorageManager.setSetting('volume_bgm', clamped); } catch {}

    if (this._bgmGain && this._audioCtx) {
      const t = this._audioCtx.currentTime || 0;
      if (typeof this._bgmGain.gain.setValueAtTime === 'function') {
        this._bgmGain.gain.setValueAtTime(clamped, t);
      }
    }
    return this._bgmVolume;
  }

  /**
   * Get Background Ambience / Music Volume level [0.0 to 1.0]
   * @returns {number}
   */
  getBgmVolume() {
    return this._bgmVolume;
  }

  /**
   * Helper to create and connect an oscillator with an envelope
   * @private
   */
  _playTone({ freq = 440, type = 'sine', duration = 0.1, gain = 0.1, freqEnd = null, delay = 0 }) {
    if (this._muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delay;
      const stopTime = startTime + duration;

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), stopTime);
      }

      gainNode.gain.setValueAtTime(0.001, startTime);
      gainNode.gain.linearRampToValueAtTime(gain, startTime + 0.005);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      osc.connect(gainNode);

      // Route through sfxGain if available, falling back to destination
      const targetNode = this._sfxGain || ctx.destination;
      gainNode.connect(targetNode);

      osc.start(startTime);
      osc.stop(stopTime);
    } catch {
      // Graceful fallback on audio glitch
    }
  }

  /**
   * Door / gate unlock chime (alias for settings preview)
   */
  playUnlock() {
    this.playDoorUnlock();
  }

  /**
   * Subtle high-frequency hover blip
   */
  playHover() {
    this._playTone({ freq: 520, freqEnd: 740, type: 'sine', duration: 0.025, gain: 0.035 });
  }

  /**
   * Tactile mechanical button click
   */
  playClick() {
    this._playTone({ freq: 880, freqEnd: 420, type: 'sine', duration: 0.035, gain: 0.07 });
  }

  /**
   * Crisp acoustic click for UI tabs and breadcrumbs (BL-35)
   */
  playTabClick() {
    this._playTone({ freq: 620, freqEnd: 780, type: 'sine', duration: 0.03, gain: 0.05 });
  }

  /**
   * Toggle switch tactile click (BL-35)
   * @param {boolean} [on=true]
   */
  playToggle(on = true) {
    if (on) {
      this._playTone({ freq: 520, freqEnd: 840, type: 'sine', duration: 0.04, gain: 0.06 });
    } else {
      this._playTone({ freq: 840, freqEnd: 480, type: 'sine', duration: 0.04, gain: 0.05 });
    }
  }

  /**
   * Footstep acoustic feedback with terrain timbre and pitch jitter (BL-35, BL-164)
   * @param {string} [terrain='stone'] Floor type ('stone', 'wood', 'water', 'carpet')
   */
  playFootstep(terrain = 'stone') {
    const jitter = 1 + (Math.random() * 0.08 - 0.04);
    if (terrain === 'wood' || terrain === 'bridge') {
      // Hollow resonant wood tap
      const baseFreq = 135 * jitter;
      const endFreq = 65 * jitter;
      this._playTone({ freq: baseFreq, freqEnd: endFreq, type: 'triangle', duration: 0.04, gain: 0.045 });
    } else if (terrain === 'water' || terrain === 'flume') {
      // Gentle wet splash transient
      const baseFreq = 260 * jitter;
      const endFreq = 110 * jitter;
      this._playTone({ freq: baseFreq, freqEnd: endFreq, type: 'sine', duration: 0.048, gain: 0.038 });
    } else {
      // Crisp stone transient
      const baseFreq = 95 * jitter;
      const endFreq = 45 * jitter;
      this._playTone({ freq: baseFreq, freqEnd: endFreq, type: 'triangle', duration: 0.045, gain: 0.04 });
    }
  }

  /**
   * Alias for player movement footstep
   * @param {string} [terrain='stone']
   */
  playMove(terrain = 'stone') {
    this.playFootstep(terrain);
  }

  /**
   * Sparkling key acquisition chime
   */
  playKeyPickup() {
    // 3-note ascending arpeggio (E5, G#5, B5)
    this._playTone({ freq: 659.25, type: 'sine', duration: 0.12, gain: 0.08, delay: 0 });
    this._playTone({ freq: 830.61, type: 'sine', duration: 0.14, gain: 0.09, delay: 0.04 });
    this._playTone({ freq: 987.77, type: 'sine', duration: 0.22, gain: 0.11, delay: 0.08 });
  }

  /**
   * Resonant heavy stone gate / door unseal thud
   */
  playDoorUnlock() {
    this._playTone({ freq: 160, freqEnd: 70, type: 'triangle', duration: 0.28, gain: 0.14 });
    this._playTone({ freq: 320, freqEnd: 120, type: 'sine', duration: 0.15, gain: 0.08, delay: 0.02 });
  }

  /**
   * Lever / mechanical switch toggle
   * @param {boolean} [state=true] ON (rising) or OFF (falling)
   */
  playLeverToggle(state = true) {
    if (state) {
      this._playTone({ freq: 440, freqEnd: 720, type: 'triangle', duration: 0.08, gain: 0.09 });
    } else {
      this._playTone({ freq: 720, freqEnd: 380, type: 'triangle', duration: 0.08, gain: 0.09 });
    }
  }

  /**
   * Teleportation wormhole shimmer sweep
   */
  playTeleport() {
    this._playTone({ freq: 280, freqEnd: 1100, type: 'sine', duration: 0.28, gain: 0.09 });
    this._playTone({ freq: 420, freqEnd: 880, type: 'triangle', duration: 0.22, gain: 0.06, delay: 0.05 });
  }

  /**
   * Triumphant victory fanfare chord
   */
  playVictory() {
    // 4-note royal fanfare (C5, E5, G5, C6)
    this._playTone({ freq: 523.25, type: 'triangle', duration: 0.22, gain: 0.1, delay: 0 });
    this._playTone({ freq: 659.25, type: 'triangle', duration: 0.25, gain: 0.11, delay: 0.08 });
    this._playTone({ freq: 783.99, type: 'triangle', duration: 0.32, gain: 0.12, delay: 0.16 });
    this._playTone({ freq: 1046.50, type: 'sine', duration: 0.6, gain: 0.14, delay: 0.24 });
  }

  /**
   * Secret chamber unveiled harp arpeggio
   */
  playSecretFound() {
    // 5-note shimmering celestial arpeggio (F#5, A#5, C#6, F6, G#6)
    this._playTone({ freq: 739.99, type: 'sine', duration: 0.28, gain: 0.08, delay: 0 });
    this._playTone({ freq: 932.33, type: 'sine', duration: 0.32, gain: 0.09, delay: 0.07 });
    this._playTone({ freq: 1108.73, type: 'sine', duration: 0.36, gain: 0.1, delay: 0.14 });
    this._playTone({ freq: 1396.91, type: 'sine', duration: 0.42, gain: 0.11, delay: 0.21 });
    this._playTone({ freq: 1661.22, type: 'triangle', duration: 0.65, gain: 0.12, delay: 0.28 });
  }

  /**
   * Hazard hit / warning buzz
   */
  playHazardHit() {
    this._playTone({ freq: 140, freqEnd: 90, type: 'sawtooth', duration: 0.25, gain: 0.1 });
  }

  /**
   * Vertical elevation transition chime (ascending/descending bridge or ramp) (BL-77)
   * @param {boolean} [ascending=true]
   */
  playElevationChange(ascending = true) {
    if (this._muted) return;
    if (ascending) {
      this._playTone({ freq: 320, freqEnd: 540, type: 'triangle', duration: 0.08, gain: 0.07, delay: 0 });
      this._playTone({ freq: 540, freqEnd: 720, type: 'sine', duration: 0.12, gain: 0.08, delay: 0.05 });
    } else {
      this._playTone({ freq: 720, freqEnd: 540, type: 'triangle', duration: 0.08, gain: 0.07, delay: 0 });
      this._playTone({ freq: 540, freqEnd: 320, type: 'sine', duration: 0.12, gain: 0.08, delay: 0.05 });
    }
  }

  /**
   * Editor diagnostic issue radar jump pip (BL-77)
   */
  playDiagnosticJump() {
    if (this._muted) return;
    this._playTone({ freq: 880, freqEnd: 1320, type: 'sine', duration: 0.06, gain: 0.08, delay: 0 });
    this._playTone({ freq: 1320, freqEnd: 1760, type: 'triangle', duration: 0.08, gain: 0.07, delay: 0.03 });
  }

  /**
   * Checkpoint / beacon activation chime
   */
  playCheckpoint() {
    this._playTone({ freq: 587.33, type: 'sine', duration: 0.18, gain: 0.08, delay: 0 });
    this._playTone({ freq: 880.00, type: 'sine', duration: 0.3, gain: 0.1, delay: 0.06 });
  }

  /**
   * Modal open whoosh
   */
  playModalOpen() {
    this._playTone({ freq: 220, freqEnd: 460, type: 'sine', duration: 0.12, gain: 0.05 });
  }

  /**
   * Modal close release
   */
  playModalClose() {
    this._playTone({ freq: 460, freqEnd: 220, type: 'sine', duration: 0.09, gain: 0.04 });
  }

  /* =========================================================
   * CONTINUOUS ENVIRONMENTAL AMBIENCE LOOPS (BL-28)
   * 100% Zero-Dependency Procedural Web Audio Synthesis
   * ========================================================= */

  /**
   * Normalize biome theme name to canonical set
   * @param {string} theme
   * @returns {string} 'dungeon' | 'jungle' | 'magma' | 'glacial' | 'temple'
   */
  _normalizeBiome(theme = 'dungeon') { return normalizeBiome(this, theme); }
  getActiveBiome() { return _getActiveBiome(this); }
  startAmbience(theme = 'dungeon') { return _startAmbience(this, theme); }
  _buildDungeonAmbience(ctx, dest) { return buildDungeonAmbience(this, ctx, dest); }
  _buildJungleAmbience(ctx, dest) { return buildJungleAmbience(this, ctx, dest); }
  _buildMagmaAmbience(ctx, dest) { return buildMagmaAmbience(this, ctx, dest); }
  _buildGlacialAmbience(ctx, dest) { return buildGlacialAmbience(this, ctx, dest); }
  _buildTempleAmbience(ctx, dest) { return buildTempleAmbience(this, ctx, dest); }
  stopAmbience(fadeDuration = 0.5) { return _stopAmbience(this, fadeDuration); }
  pauseAmbience() { return _pauseAmbience(this); }
  resumeAmbience() { return _resumeAmbience(this); }

  /**
   * Register global events listeners for automated sound triggering
   * @private
   */
  _initGlobalEventListeners() {
    if (typeof globalEvents === 'undefined' || !globalEvents.on) return;

    globalEvents.on('key:collected', () => this.playKeyPickup());
    globalEvents.on('door:unlocked', () => this.playDoorUnlock());
    globalEvents.on('lever:toggled', (e) => this.playLeverToggle(e?.state));
    globalEvents.on('hazard:hit', () => this.playHazardHit());
    globalEvents.on('player:step', (e) => this.playFootstep(e?.terrain || 'stone'));
    globalEvents.on('checkpoint:activated', () => this.playCheckpoint());
    globalEvents.on('player:elevation_changed', (e) => this.playElevationChange(e?.ascending));
    globalEvents.on('sound:toggled', (e) => this.setMuted(e?.muted));
    globalEvents.on('game:paused', () => this.pauseAmbience());
    globalEvents.on('game:resumed', () => this.resumeAmbience());
  }

  /**
   * Attach tactile hover & click sound FX to interactive buttons & links within a container
   * @param {HTMLElement|Document} [root=document]
   */
  attachToInteractiveElements(root = typeof document !== 'undefined' ? document : null) {
    if (!root || !root.querySelectorAll) return;

    const targets = root.querySelectorAll('button, .btn, .level-pill, .mode-tab, a.btn');
    targets.forEach((el) => {
      if (el.dataset.soundAttached === 'true') return;
      el.dataset.soundAttached = 'true';

      el.addEventListener('mouseenter', () => this.playHover(), { passive: true });
      el.addEventListener('click', () => this.playClick(), { passive: true });
    });
  }
}

// Exports
export const audioFX = new SoundFXEngine();
export { SoundFXEngine, SoundFXEngine as AudioFx };
