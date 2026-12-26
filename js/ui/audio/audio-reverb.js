/**
 * Procedural Web Audio Biome Reverberation & Echo Acoustics (BL-171, ADR-0067)
 * Generates stereo exponentially decaying noise impulse responses purely
 * in-memory (zero external audio files) tailored to each biome's acoustics.
 */

export const BIOME_REVERB_PROFILES = Object.freeze({
  dungeon: Object.freeze({
    id: 'dungeon',
    label: 'Gothic Stone Vault',
    durationSec: 1.8,
    decayRate: 2.6,
    wet: 0.24,
    dry: 0.86,
  }),
  temple: Object.freeze({
    id: 'temple',
    label: 'Cathedral Resonance',
    durationSec: 2.3,
    decayRate: 2.1,
    wet: 0.30,
    dry: 0.82,
  }),
  glacial: Object.freeze({
    id: 'glacial',
    label: 'Snow-Muffled Absorption',
    durationSec: 0.45,
    decayRate: 4.8,
    wet: 0.08,
    dry: 0.94,
  }),
  jungle: Object.freeze({
    id: 'jungle',
    label: 'Foliage Canopy Diffusion',
    durationSec: 0.9,
    decayRate: 3.6,
    wet: 0.14,
    dry: 0.90,
  }),
  magma: Object.freeze({
    id: 'magma',
    label: 'Cavernous Caldera Rumble',
    durationSec: 1.5,
    decayRate: 2.8,
    wet: 0.20,
    dry: 0.86,
  }),
});

/**
 * Look up the acoustic reverb profile for a normalized biome key.
 * @param {string} [biome='dungeon']
 * @returns {object}
 */
export function getReverbProfileForBiome(biome = 'dungeon') {
  const key = String(biome || 'dungeon').toLowerCase().trim();
  return BIOME_REVERB_PROFILES[key] || BIOME_REVERB_PROFILES.dungeon;
}

/**
 * Synthesize a deterministic stereo impulse response AudioBuffer.
 * Gracefully returns null if the AudioContext does not implement createBuffer.
 * @param {AudioContext} ctx
 * @param {number} durationSec
 * @param {number} decayRate
 * @returns {AudioBuffer|null}
 */
export function createImpulseResponseBuffer(ctx, durationSec = 1.5, decayRate = 2.5) {
  if (!ctx || typeof ctx.createBuffer !== 'function') return null;

  const sampleRate = Math.max(8000, Number(ctx.sampleRate) || 44100);
  const length = Math.max(1, Math.floor(sampleRate * Math.max(0.05, Number(durationSec) || 1.0)));
  const decay = Math.max(0.5, Number(decayRate) || 2.5);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = typeof buffer.getChannelData === 'function' ? buffer.getChannelData(ch) : null;
    if (!channelData) continue;

    // Deterministic LCG seeded per channel for reproducible noise tails
    let seed = ch === 0 ? 0x51a7c3 : 0x9b2f17;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const envelope = Math.pow(1 - i / length, decay);
      channelData[i] = white * envelope * 0.5;
    }
  }

  return buffer;
}

/**
 * Build a dry/wet Web Audio convolution reverb chain feeding `destination`.
 * Falls back transparently to `{ input: destination, ... }` when headless or
 * mocked AudioContexts lack `createConvolver` or `createBuffer`.
 * @param {AudioContext} ctx
 * @param {string} biome
 * @param {AudioNode} destination
 */
export function buildBiomeReverbChain(ctx, biome, destination) {
  const profile = getReverbProfileForBiome(biome);
  if (!ctx || !destination || typeof ctx.createConvolver !== 'function' || typeof ctx.createGain !== 'function') {
    return {
      input: destination,
      wetGain: null,
      dryGain: null,
      convolver: null,
      profile,
      nodes: [],
    };
  }

  const impulse = createImpulseResponseBuffer(ctx, profile.durationSec, profile.decayRate);
  if (!impulse) {
    return {
      input: destination,
      wetGain: null,
      dryGain: null,
      convolver: null,
      profile,
      nodes: [],
    };
  }

  const now = ctx.currentTime || 0;
  const input = ctx.createGain();
  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  const convolver = ctx.createConvolver();

  convolver.buffer = impulse;
  if (dryGain.gain && typeof dryGain.gain.setValueAtTime === 'function') {
    dryGain.gain.setValueAtTime(profile.dry, now);
  }
  if (wetGain.gain && typeof wetGain.gain.setValueAtTime === 'function') {
    wetGain.gain.setValueAtTime(profile.wet, now);
  }

  input.connect(dryGain);
  dryGain.connect(destination);

  input.connect(convolver);
  convolver.connect(wetGain);
  wetGain.connect(destination);

  return {
    input,
    dryGain,
    wetGain,
    convolver,
    profile,
    nodes: [input, dryGain, wetGain, convolver],
  };
}
