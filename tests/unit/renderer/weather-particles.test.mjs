import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import {
  MAX_WEATHER_PARTICLES,
  WeatherParticleSystem,
} from '../../../js/engine/render/weather-particles.js';

describe('Engine Renderer: Atmospheric Weather Particles (BL-172)', () => {
  it('caps particle count <= MAX_WEATHER_PARTICLES and adapts profile per biome', () => {
    const ws = new WeatherParticleSystem({ enabled: true, theme: 'snow' });
    ws.update(0.05, 800, 600, 'angled');
    assertEqual(ws.profile.kind, 'snow');
    assert(ws.particles.length > 0 && ws.particles.length <= MAX_WEATHER_PARTICLES, 'Snow count within cap');
    assert(ws.particles.every(p => p.alpha <= 0.38), 'Respects ADR-0064 low-alpha restraint');

    ws.setTheme('lava');
    ws.update(0.05, 800, 600, 'angled');
    assertEqual(ws.profile.kind, 'ember');
    assert(ws.particles.every(p => p.vy < 0), 'Embers rise upward');

    ws.setTheme('jungle');
    ws.update(0.05, 800, 600, 'angled');
    assertEqual(ws.profile.kind, 'spore');
  });

  it('suppresses rendering in topdown blueprint mode and when disabled', () => {
    const ws = new WeatherParticleSystem({ enabled: true, theme: 'glacial' });
    ws.update(0.05, 640, 480, 'angled');

    let drawCalls = 0;
    const mockCtx = {
      save() {},
      restore() {},
      beginPath() {},
      arc() { drawCalls++; },
      fill() {},
      fillStyle: '',
    };

    ws.render(mockCtx, 640, 480, 'topdown');
    assertEqual(drawCalls, 0, 'No weather particles drawn in topdown blueprint view');

    ws.render(mockCtx, 640, 480, 'angled');
    assert(drawCalls > 0, 'Weather particles drawn in angled 2.5D view');

    drawCalls = 0;
    ws.setEnabled(false);
    ws.render(mockCtx, 640, 480, 'angled');
    assertEqual(drawCalls, 0, 'No particles drawn when toggled off');
  });

  it('moves and wraps particles deterministically inside viewport bounds', () => {
    const ws = new WeatherParticleSystem({ enabled: true, theme: 'snow' });
    ws.update(0.016, 400, 300, 'angled');
    const firstY = ws.particles[0].y;
    ws.update(0.05, 400, 300, 'angled');
    assert(ws.particles[0].y !== firstY, 'Particle advances with dt');
    assert(ws.particles.every(p => p.x >= -5 && p.x <= 405 && p.y >= -5 && p.y <= 305), 'Particles stay wrapped');
  });
});
