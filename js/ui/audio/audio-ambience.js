/**
 * Procedural Biome Ambience Drone Engine (BL-138, ADR-007)
 * Synthesizes dungeon, jungle, magma, glacial, and temple ambience via Web Audio API.
 */

import { buildBiomeReverbChain, getReverbProfileForBiome } from './audio-reverb.js';

export function getReverbProfile(fx) {
  return fx._activeReverbProfile || getReverbProfileForBiome(fx._currentAmbienceBiome || 'dungeon');
}

export function normalizeBiome(fx, theme = 'dungeon') {
  const raw = String(theme || 'dungeon').toLowerCase().trim();
  if (raw.includes('lava') || raw.includes('magma') || raw.includes('volcan')) return 'magma';
  if (raw.includes('jungle') || raw.includes('forest') || raw.includes('swamp')) return 'jungle';
  if (raw.includes('snow') || raw.includes('ice') || raw.includes('glaci') || raw.includes('frost')) return 'glacial';
  if (raw.includes('temple') || raw.includes('cave') || raw.includes('amethyst') || raw.includes('ruin') || raw.includes('sunset')) return 'temple';
  return 'dungeon';
}

/**
 * Get currently active ambient biome soundscape
 * @returns {string|null}
 */

export function getActiveBiome(fx) {
  return fx._currentAmbienceBiome;
}

/**
 * Start or crossfade into procedural environmental ambience for the specified biome
 * @param {string} [theme='dungeon']
 */

export function startAmbience(fx, theme = 'dungeon') {
  const biome = fx._normalizeBiome(theme);
  if (fx._currentAmbienceBiome === biome && fx._ambienceGain) {
    fx.resumeAmbience();
    return;
  }

  const ctx = fx.getContext();
  if (!ctx) {
    fx._currentAmbienceBiome = biome;
    return;
  }

  // Stop or fade out previous ambience
  if (fx._ambienceGain || fx._ambienceNodes.length > 0) {
    fx.stopAmbience(0.6);
  }

  fx._currentAmbienceBiome = biome;

  try {
    const now = ctx.currentTime || 0;
    const targetBgm = fx._bgmGain || ctx.destination;

    // Master gain for this ambient soundscape instance
    const ambienceGain = ctx.createGain();
    if (ambienceGain.gain && typeof ambienceGain.gain.setValueAtTime === 'function') {
      ambienceGain.gain.setValueAtTime(0.0001, now);
      if (typeof ambienceGain.gain.linearRampToValueAtTime === 'function') {
        ambienceGain.gain.linearRampToValueAtTime(0.18, now + 0.8);
      }
    }
    if (typeof ambienceGain.connect === 'function') {
      ambienceGain.connect(targetBgm);
    }

    fx._ambienceGain = ambienceGain;
    fx._ambienceNodes.push(ambienceGain);

    // Route ambience through procedural biome convolution reverb (BL-171)
    const reverbChain = buildBiomeReverbChain(ctx, biome, ambienceGain);
    fx._activeReverbProfile = reverbChain.profile;
    if (reverbChain.nodes.length > 0) {
      fx._ambienceNodes.push(...reverbChain.nodes);
    }
    const synthDest = reverbChain.input || ambienceGain;

    // Procedural synthesizers per biome:
    if (biome === 'dungeon') {
      fx._buildDungeonAmbience(ctx, synthDest);
    } else if (biome === 'jungle') {
      fx._buildJungleAmbience(ctx, synthDest);
    } else if (biome === 'magma') {
      fx._buildMagmaAmbience(ctx, synthDest);
    } else if (biome === 'glacial') {
      fx._buildGlacialAmbience(ctx, synthDest);
    } else if (biome === 'temple') {
      fx._buildTempleAmbience(ctx, synthDest);
    }
  } catch {
    // Graceful fallback
  }
}

/**
 * Build Dungeon Ambience: Subterranean draft drone with breathing air pressure
 * @private
 */

export function buildDungeonAmbience(fx, ctx, dest) {
  const now = ctx.currentTime || 0;
  // 55Hz (A1) low stone corridor drone
  const drone = ctx.createOscillator();
  drone.type = 'sine';
  if (drone.frequency && typeof drone.frequency.setValueAtTime === 'function') {
    drone.frequency.setValueAtTime(55, now);
  }

  const filter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
  if (filter) {
    filter.type = 'lowpass';
    if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
      filter.frequency.setValueAtTime(130, now);
    }
    drone.connect(filter);
    filter.connect(dest);
    fx._ambienceNodes.push(filter);
  } else {
    drone.connect(dest);
  }

  if (typeof drone.start === 'function') drone.start(now);
  fx._ambienceNodes.push(drone);
}

/**
 * Build Jungle Ambience: Warm resonant canopy breeze & periodic chirps
 * @private
 */

export function buildJungleAmbience(fx, ctx, dest) {
  const now = ctx.currentTime || 0;
  // Dual soft warm breeze oscillators
  const breeze1 = ctx.createOscillator();
  breeze1.type = 'sine';
  if (breeze1.frequency && typeof breeze1.frequency.setValueAtTime === 'function') {
    breeze1.frequency.setValueAtTime(140, now);
  }
  breeze1.connect(dest);
  if (typeof breeze1.start === 'function') breeze1.start(now);
  fx._ambienceNodes.push(breeze1);

  const breeze2 = ctx.createOscillator();
  breeze2.type = 'sine';
  if (breeze2.frequency && typeof breeze2.frequency.setValueAtTime === 'function') {
    breeze2.frequency.setValueAtTime(210, now);
  }
  breeze2.connect(dest);
  if (typeof breeze2.start === 'function') breeze2.start(now);
  fx._ambienceNodes.push(breeze2);

  // Periodic canopy insect/frog chirps
  const chirpTimer = setInterval(() => {
    if (fx._muted || !fx._audioCtx || fx._currentAmbienceBiome !== 'jungle') return;
    try {
      const t = fx._audioCtx.currentTime || 0;
      const chirpOsc = fx._audioCtx.createOscillator();
      const chirpGain = fx._audioCtx.createGain();
      chirpOsc.type = 'sine';
      chirpOsc.frequency.setValueAtTime(2200, t);
      chirpOsc.frequency.exponentialRampToValueAtTime(1800, t + 0.05);

      chirpGain.gain.setValueAtTime(0.001, t);
      chirpGain.gain.linearRampToValueAtTime(0.04, t + 0.01);
      chirpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

      chirpOsc.connect(chirpGain);
      chirpGain.connect(dest);
      chirpOsc.start(t);
      chirpOsc.stop(t + 0.06);
    } catch {}
  }, 3500);
  fx._ambienceIntervals.push(chirpTimer);
}

/**
 * Build Magma Ambience: Sub-bass volcanic rumble & molten rock heat
 * @private
 */

export function buildMagmaAmbience(fx, ctx, dest) {
  const now = ctx.currentTime || 0;
  const rumble = ctx.createOscillator();
  rumble.type = 'triangle';
  if (rumble.frequency && typeof rumble.frequency.setValueAtTime === 'function') {
    rumble.frequency.setValueAtTime(42, now);
  }

  const rumbleFilter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
  if (rumbleFilter) {
    rumbleFilter.type = 'lowpass';
    if (rumbleFilter.frequency && typeof rumbleFilter.frequency.setValueAtTime === 'function') {
      rumbleFilter.frequency.setValueAtTime(95, now);
    }
    rumble.connect(rumbleFilter);
    rumbleFilter.connect(dest);
    fx._ambienceNodes.push(rumbleFilter);
  } else {
    rumble.connect(dest);
  }

  if (typeof rumble.start === 'function') rumble.start(now);
  fx._ambienceNodes.push(rumble);
}

/**
 * Build Glacial Ambience: High arctic wind whistle & crystalline harmonics
 * @private
 */

export function buildGlacialAmbience(fx, ctx, dest) {
  const now = ctx.currentTime || 0;
  const wind = ctx.createOscillator();
  wind.type = 'triangle';
  if (wind.frequency && typeof wind.frequency.setValueAtTime === 'function') {
    wind.frequency.setValueAtTime(320, now);
  }

  const windFilter = ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
  if (windFilter) {
    windFilter.type = 'bandpass';
    if (windFilter.frequency && typeof windFilter.frequency.setValueAtTime === 'function') {
      windFilter.frequency.setValueAtTime(650, now);
    }
    if (windFilter.Q && typeof windFilter.Q.setValueAtTime === 'function') {
      windFilter.Q.setValueAtTime(2.5, now);
    }
    wind.connect(windFilter);
    windFilter.connect(dest);
    fx._ambienceNodes.push(windFilter);
  } else {
    wind.connect(dest);
  }

  if (typeof wind.start === 'function') wind.start(now);
  fx._ambienceNodes.push(wind);

  // Periodic crystal chime harmonic (1760Hz)
  const crystalTimer = setInterval(() => {
    if (fx._muted || !fx._audioCtx || fx._currentAmbienceBiome !== 'glacial') return;
    try {
      const t = fx._audioCtx.currentTime || 0;
      const chime = fx._audioCtx.createOscillator();
      const chimeGain = fx._audioCtx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1760, t);

      chimeGain.gain.setValueAtTime(0.001, t);
      chimeGain.gain.linearRampToValueAtTime(0.035, t + 0.02);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);

      chime.connect(chimeGain);
      chimeGain.connect(dest);
      chime.start(t);
      chime.stop(t + 0.8);
    } catch {}
  }, 4200);
  fx._ambienceIntervals.push(crystalTimer);
}

/**
 * Build Temple Ambience: Sacred singing bowl binaural beating & mineral droplet ping
 * @private
 */

export function buildTempleAmbience(fx, ctx, dest) {
  const now = ctx.currentTime || 0;
  // Dual binaural oscillators creating 2.5Hz sacred beating drone
  const bowl1 = ctx.createOscillator();
  bowl1.type = 'sine';
  if (bowl1.frequency && typeof bowl1.frequency.setValueAtTime === 'function') {
    bowl1.frequency.setValueAtTime(216, now);
  }
  bowl1.connect(dest);
  if (typeof bowl1.start === 'function') bowl1.start(now);
  fx._ambienceNodes.push(bowl1);

  const bowl2 = ctx.createOscillator();
  bowl2.type = 'sine';
  if (bowl2.frequency && typeof bowl2.frequency.setValueAtTime === 'function') {
    bowl2.frequency.setValueAtTime(218.5, now);
  }
  bowl2.connect(dest);
  if (typeof bowl2.start === 'function') bowl2.start(now);
  fx._ambienceNodes.push(bowl2);

  // Periodic subterranean water droplet ping
  const dropletTimer = setInterval(() => {
    if (fx._muted || !fx._audioCtx || fx._currentAmbienceBiome !== 'temple') return;
    try {
      const t = fx._audioCtx.currentTime || 0;
      const drop = fx._audioCtx.createOscillator();
      const dropGain = fx._audioCtx.createGain();
      drop.type = 'sine';
      drop.frequency.setValueAtTime(1200, t);
      drop.frequency.exponentialRampToValueAtTime(650, t + 0.08);

      dropGain.gain.setValueAtTime(0.001, t);
      dropGain.gain.linearRampToValueAtTime(0.045, t + 0.01);
      dropGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

      drop.connect(dropGain);
      dropGain.connect(dest);
      drop.start(t);
      drop.stop(t + 0.12);
    } catch {}
  }, 5000);
  fx._ambienceIntervals.push(dropletTimer);
}

/**
 * Stop active environmental ambience loops and clean up nodes
 * @param {number} [fadeDuration=0.5]
 */

export function stopAmbience(fx, fadeDuration = 0.5) {
  for (const timer of fx._ambienceIntervals) {
    clearInterval(timer);
  }
  fx._ambienceIntervals = [];

  const gain = fx._ambienceGain;
  const nodes = [...fx._ambienceNodes];
  fx._ambienceGain = null;
  fx._ambienceNodes = [];
  fx._currentAmbienceBiome = null;

  if (gain && fx._audioCtx && gain.gain && typeof gain.gain.linearRampToValueAtTime === 'function') {
    const now = fx._audioCtx.currentTime || 0;
    gain.gain.setValueAtTime(gain.gain.value || 0.18, now);
    gain.gain.linearRampToValueAtTime(0.0001, now + fadeDuration);
  }

  setTimeout(() => {
    for (const node of nodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {}
    }
  }, Math.max(50, fadeDuration * 1000));
}

/**
 * Temporarily pause or mute ambience without destroying nodes
 */

export function pauseAmbience(fx) {
  if (fx._ambienceGain && fx._audioCtx && fx._ambienceGain.gain && typeof fx._ambienceGain.gain.linearRampToValueAtTime === 'function') {
    const now = fx._audioCtx.currentTime || 0;
    fx._ambienceGain.gain.setValueAtTime(fx._ambienceGain.gain.value || 0.18, now);
    fx._ambienceGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
  }
}

/**
 * Resume paused ambience to active volume
 */

export function resumeAmbience(fx) {
  if (fx._ambienceGain && fx._audioCtx && fx._ambienceGain.gain && typeof fx._ambienceGain.gain.linearRampToValueAtTime === 'function') {
    const now = fx._audioCtx.currentTime || 0;
    fx._ambienceGain.gain.setValueAtTime(0.0001, now);
    fx._ambienceGain.gain.linearRampToValueAtTime(0.18, now + 0.5);
  }
}
