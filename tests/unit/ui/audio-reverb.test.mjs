import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import {
  BIOME_REVERB_PROFILES,
  getReverbProfileForBiome,
  createImpulseResponseBuffer,
  buildBiomeReverbChain,
} from '../../../js/ui/audio/audio-reverb.js';

function createMockAudioContext() {
  const connected = [];
  const makeNode = (type) => ({
    type,
    buffer: null,
    gain: { value: 1, setValueAtTime(v) { this.value = v; } },
    connect(dest) { connected.push([type, dest?.type || 'dest']); },
  });
  return {
    sampleRate: 24000,
    currentTime: 0,
    destination: { type: 'destination' },
    connected,
    createGain: () => makeNode('gain'),
    createConvolver: () => makeNode('convolver'),
    createBuffer(channels, length, sampleRate) {
      const chs = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData: (c) => chs[c],
      };
    },
  };
}

describe('UI Audio: Procedural Biome Reverb & Echo (BL-171)', () => {
  it('defines distinct acoustic profiles across biomes', () => {
    const temple = getReverbProfileForBiome('temple');
    const glacial = getReverbProfileForBiome('glacial');
    assert(temple.durationSec > glacial.durationSec, 'Temple echo longer than snow-muffled glacial');
    assert(temple.wet > glacial.wet, 'Temple wetter than snow-muffled glacial');
    assertEqual(getReverbProfileForBiome('unknown_biome').id, BIOME_REVERB_PROFILES.dungeon.id);
  });

  it('generates deterministic decaying stereo impulse response buffers', () => {
    const ctx = createMockAudioContext();
    const bufA = createImpulseResponseBuffer(ctx, 0.25, 2.5);
    const bufB = createImpulseResponseBuffer(ctx, 0.25, 2.5);
    assertEqual(bufA.numberOfChannels, 2);
    assertEqual(bufA.length, 6000);
    assertEqual(bufA.getChannelData(0)[10], bufB.getChannelData(0)[10], 'Deterministic impulse sample');
    const tailMag = Math.abs(bufA.getChannelData(0)[bufA.length - 1]);
    assert(tailMag < 0.001, 'Tail decays to near silence');
  });

  it('wires dry/wet convolver chain when supported and degrades cleanly without it', () => {
    const ctx = createMockAudioContext();
    const chain = buildBiomeReverbChain(ctx, 'temple', ctx.destination);
    assert(Boolean(chain.convolver), 'Convolver created');
    assert(Boolean(chain.convolver.buffer), 'Impulse buffer attached');
    assertEqual(chain.nodes.length, 4, 'Tracks input, dry, wet, convolver');
    assertEqual(chain.wetGain.gain.value, BIOME_REVERB_PROFILES.temple.wet);

    const minimalCtx = { destination: { type: 'destination' } };
    const fallback = buildBiomeReverbChain(minimalCtx, 'dungeon', minimalCtx.destination);
    assertEqual(fallback.input, minimalCtx.destination, 'Fallback passes directly through');
    assertEqual(fallback.convolver, null);
    assertEqual(fallback.nodes.length, 0);
  });
});
