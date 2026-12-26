/**
 * Atmospheric Weather Particle System (BL-172, ADR-0067)
 * Lightweight, toggleable Canvas 2D weather overlay honoring ADR-0064
 * visual-noise restraint (capped <= 28 low-alpha particles), top-down
 * blueprint suppression, and prefers-reduced-motion accessibility.
 */

export const MAX_WEATHER_PARTICLES = 28;

export const BIOME_WEATHER_PROFILES = Object.freeze({
  snow: Object.freeze({
    kind: 'snow',
    color: '226, 238, 255',
    count: 24,
    vxRange: [-10, 12],
    vyRange: [18, 38],
    sizeRange: [1.4, 3.0],
    alphaRange: [0.16, 0.36],
  }),
  glacial: Object.freeze({
    kind: 'snow',
    color: '226, 238, 255',
    count: 24,
    vxRange: [-10, 12],
    vyRange: [18, 38],
    sizeRange: [1.4, 3.0],
    alphaRange: [0.16, 0.36],
  }),
  lava: Object.freeze({
    kind: 'ember',
    color: '251, 146, 60',
    count: 20,
    vxRange: [-12, 12],
    vyRange: [-34, -14],
    sizeRange: [1.2, 2.5],
    alphaRange: [0.18, 0.36],
  }),
  magma: Object.freeze({
    kind: 'ember',
    color: '251, 146, 60',
    count: 20,
    vxRange: [-12, 12],
    vyRange: [-34, -14],
    sizeRange: [1.2, 2.5],
    alphaRange: [0.18, 0.36],
  }),
  jungle: Object.freeze({
    kind: 'spore',
    color: '163, 230, 53',
    count: 18,
    vxRange: [-9, 9],
    vyRange: [-12, 12],
    sizeRange: [1.3, 2.6],
    alphaRange: [0.14, 0.32],
  }),
  dungeon: Object.freeze({
    kind: 'dust',
    color: '203, 213, 225',
    count: 14,
    vxRange: [-6, 6],
    vyRange: [-6, 8],
    sizeRange: [1.0, 2.0],
    alphaRange: [0.08, 0.20],
  }),
});

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function prefersReducedMotion() {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;
    }
  } catch (_) {
    // Graceful fallback
  }
  return false;
}

export class WeatherParticleSystem {
  constructor(options = {}) {
    this.enabled = options.enabled !== undefined ? Boolean(options.enabled) : true;
    this.theme = 'dungeon';
    this.profile = BIOME_WEATHER_PROFILES.dungeon;
    this.particles = [];
    this._seed = 0x1337c0de;
    this._width = 0;
    this._height = 0;
    if (options.theme) this.setTheme(options.theme);
  }

  _rand() {
    this._seed = (Math.imul(this._seed, 1664525) + 1013904223) >>> 0;
    return this._seed / 0xffffffff;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  setTheme(theme = 'dungeon') {
    const raw = String(theme || 'dungeon').toLowerCase().trim();
    const resolved =
      raw.includes('snow') || raw.includes('ice') || raw.includes('glaci') ? 'glacial' :
      raw.includes('lava') || raw.includes('magma') ? 'magma' :
      raw.includes('jungle') || raw.includes('emerald') ? 'jungle' :
      'dungeon';

    if (this.theme === resolved && this.particles.length > 0) return;
    this.theme = resolved;
    this.profile = BIOME_WEATHER_PROFILES[resolved] || BIOME_WEATHER_PROFILES.dungeon;
    this.particles = [];
    if (this._width > 0 && this._height > 0) {
      this._populate(this._width, this._height);
    }
  }

  isActive(viewMode = 'angled') {
    if (!this.enabled) return false;
    if (viewMode === 'topdown') return false;
    if (prefersReducedMotion()) return false;
    return true;
  }

  _spawnParticle(width, height) {
    const p = this.profile;
    return {
      x: this._rand() * Math.max(1, width),
      y: this._rand() * Math.max(1, height),
      vx: lerp(p.vxRange[0], p.vxRange[1], this._rand()),
      vy: lerp(p.vyRange[0], p.vyRange[1], this._rand()),
      size: lerp(p.sizeRange[0], p.sizeRange[1], this._rand()),
      alpha: Math.min(0.38, lerp(p.alphaRange[0], p.alphaRange[1], this._rand())),
      phase: this._rand() * Math.PI * 2,
    };
  }

  _populate(width, height) {
    const targetCount = Math.min(MAX_WEATHER_PARTICLES, this.profile.count);
    while (this.particles.length < targetCount) {
      this.particles.push(this._spawnParticle(width, height));
    }
    if (this.particles.length > targetCount) {
      this.particles.length = targetCount;
    }
  }

  update(dt, width, height, viewMode = 'angled') {
    if (!width || !height) return;
    this._width = width;
    this._height = height;
    if (!this.isActive(viewMode)) return;

    const clampedDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
    this._populate(width, height);

    for (const pt of this.particles) {
      pt.phase += clampedDt * 1.4;
      pt.x += (pt.vx + Math.sin(pt.phase) * 4) * clampedDt;
      pt.y += pt.vy * clampedDt;

      if (pt.x < -4) pt.x = width + 4;
      if (pt.x > width + 4) pt.x = -4;
      if (pt.y < -4) pt.y = height + 4;
      if (pt.y > height + 4) pt.y = -4;
    }
  }

  render(ctx, width, height, viewMode = 'angled') {
    if (!ctx || !this.isActive(viewMode) || this.particles.length === 0) return;
    if (typeof ctx.save !== 'function' || typeof ctx.arc !== 'function') return;

    const rgb = this.profile.color;
    ctx.save();
    for (const pt of this.particles) {
      ctx.fillStyle = `rgba(${rgb}, ${pt.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
