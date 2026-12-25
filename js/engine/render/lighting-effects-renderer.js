/**
 * Casual Maze Game — Renderer Sub-module: lighting-effects-renderer
 * Extracted from js/engine/renderer.js (BL-131, ADR-0007).
 */

import { TILES, FOG_STATE, ENTITY_TYPES } from '../../core/constants.js';

/**
 * Render Fog-of-War overlay mask with dynamic radial lighting gradients (BL-12)
 */
export function renderFogOfWar(renderer, ctx, fog, bounds, camera, theme, player = null, entities = [], level = null) {
  const tileSize = camera.tileSize;

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      const vis = fog.getVisibility(x, y);
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

      if (vis === FOG_STATE.UNEXPLORED) {
        // Solid Black Mask
        ctx.fillStyle = theme.fogUnexplored;
        ctx.fillRect(screen.x, screen.y, tileSize, tileSize);
      } else if (vis === FOG_STATE.EXPLORED) {
        // Explored / Memory: Dimmed 65% dark overlay
        ctx.fillStyle = theme.fogMemory;
        ctx.fillRect(screen.x, screen.y, tileSize, tileSize);
      }
      // VISIBLE (2) has no mask, revealing full brightness
    }
  }

  // Dynamic Radial Lighting & Torch Glow (BL-12)
  renderer.renderFogLightingGradients(ctx, fog, camera, theme, player, entities, level, tileSize);
}

/**
 * Render soft radial lighting falloff and torch glow halos under Fog of War (BL-12)
 * @param {CanvasRenderingContext2D} ctx
 * @param {FogOfWar} fog
 * @param {Camera} camera
 * @param {object} theme
 * @param {Player|null} player
 * @param {Array<object>} entities
 * @param {object|null} level
 * @param {number} tileSize
 */
export function renderFogLightingGradients(renderer, ctx, fog, camera, theme, player, entities = [], level = null, tileSize = 32) {
  ctx.save();

  // 1. Explorer Radial Lighting Aura
  if (player && typeof player.worldX === 'number' && typeof player.worldY === 'number') {
    const hasTorch = typeof player.hasTorch === 'function' && player.hasTorch();
    const baseRadius = hasTorch ? tileSize * 3.8 : tileSize * 2.6;
    const flicker = 0.94 + Math.sin(renderer.exitPulseTimer * 2.5) * 0.06;
    const radius = baseRadius * flicker;

    const playerScreen = camera.worldToScreen(player.worldX, player.worldY, true);

    if (typeof ctx.createRadialGradient === 'function') {
      const lightGrad = ctx.createRadialGradient(
        playerScreen.x,
        playerScreen.y,
        tileSize * 0.2,
        playerScreen.x,
        playerScreen.y,
        radius
      );

      if (hasTorch) {
        lightGrad.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
        lightGrad.addColorStop(0.4, 'rgba(249, 115, 22, 0.2)');
        lightGrad.addColorStop(0.75, 'rgba(249, 115, 22, 0.08)');
        lightGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      } else {
        lightGrad.addColorStop(0, 'rgba(254, 240, 138, 0.3)');
        lightGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.1)');
        lightGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      }

      ctx.fillStyle = lightGrad;
      ctx.beginPath();
      ctx.arc(playerScreen.x, playerScreen.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Placed Wall Torches & Carriable Torches
  if (entities && entities.length > 0) {
    for (const ent of entities) {
      const isTorch = (ent.type === ENTITY_TYPES.WALL_DECOR && ent.decorType === 'torch') ||
                      (ent.type === ENTITY_TYPES.COLLECTIBLE && ent.itemId === 'torch');
      if (!isTorch) continue;

      const ex = Math.round(ent.x);
      const ey = Math.round(ent.y);
      // Only glow if tile is visible or explored
      if (fog && !fog.isExplored(ex, ey) && !fog.isVisible(ex, ey)) continue;

      const screen = camera.worldToScreen(ent.x * tileSize + tileSize / 2, ent.y * tileSize + tileSize / 2, true);
      const seed = (ex * 17 + ey * 31);
      const flicker = 0.9 + Math.sin(renderer.exitPulseTimer * 3.2 + seed) * 0.1;
      const torchRadius = tileSize * 2.2 * flicker;

      if (typeof ctx.createRadialGradient === 'function') {
        const torchGrad = ctx.createRadialGradient(
          screen.x,
          screen.y,
          tileSize * 0.1,
          screen.x,
          screen.y,
          torchRadius
        );
        torchGrad.addColorStop(0, 'rgba(254, 215, 170, 0.5)');
        torchGrad.addColorStop(0.4, 'rgba(249, 115, 22, 0.25)');
        torchGrad.addColorStop(0.8, 'rgba(249, 115, 22, 0.08)');
        torchGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');

        ctx.fillStyle = torchGrad;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, torchRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Wall Sconce Variations in bounds (tile_wall_*_torch)
  if (level && level.layers && level.layers.ground) {
    const bounds = camera.getViewportBounds(level.dimensions.width, level.dimensions.height, 1);
    const ground = level.layers.ground;
    for (let y = bounds.startRow; y <= bounds.endRow; y++) {
      for (let x = bounds.startCol; x <= bounds.endCol; x++) {
        if (ground[y]?.[x] !== TILES.WALL) continue;
        const isTorchSconce = ((x * 19 + y * 29) % 23 === 0);
        if (!isTorchSconce) continue;

        if (fog && !fog.isExplored(x, y) && !fog.isVisible(x, y)) continue;

        const screen = camera.worldToScreen(x * tileSize + tileSize / 2, y * tileSize + tileSize / 2, true);
        const flicker = 0.91 + Math.sin(renderer.exitPulseTimer * 2.8 + x + y) * 0.09;
        const sconceRadius = tileSize * 1.8 * flicker;

        if (typeof ctx.createRadialGradient === 'function') {
          const sconceGrad = ctx.createRadialGradient(
            screen.x,
            screen.y,
            tileSize * 0.1,
            screen.x,
            screen.y,
            sconceRadius
          );
          sconceGrad.addColorStop(0, 'rgba(254, 215, 170, 0.42)');
          sconceGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.18)');
          sconceGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');

          ctx.fillStyle = sconceGrad;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, sconceRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

/**
 * Spawn particle effects (e.g. key collect or level victory)
 * @param {number} worldX
 * @param {number} worldY
 * @param {string} color
 * @param {number} [count=20]
 */
export function spawnParticles(renderer, worldX, worldY, color = '#fbbf24', count = 20) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 80 + 30;
    renderer.particles.push({
      x: worldX,
      y: worldY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: Math.random() * 4 + 2,
      life: 1.0,
      decay: Math.random() * 1.5 + 0.8,
    });
  }
}

/**
 * Spawn expanding shockwave ring (e.g. lever activation or door unlock)
 * @param {number} worldX
 * @param {number} worldY
 * @param {string} [color='#34d399']
 * @param {number} [maxRadius=36]
 */
export function spawnShockwave(renderer, worldX, worldY, color = '#34d399', maxRadius = 36) {
  renderer.shockwaves.push({
    x: worldX,
    y: worldY,
    color,
    radius: 4,
    maxRadius,
    life: 1.0,
  });
}

/**
 * Spawn floating text rising above a tile/entity
 * @param {number} worldX
 * @param {number} worldY
 * @param {string} text
 * @param {string} [color='#ffffff']
 */
export function spawnFloatingText(renderer, worldX, worldY, text, color = '#ffffff') {
  renderer.floatingTexts.push({
    x: worldX,
    y: worldY - 8,
    text,
    color,
    life: 1.0,
    vy: -28,
  });
}

/**
 * Update all particle, shockwave, floating text, and ambient particle lifetimes
 * @param {number} dt
 * @param {object|null} [level=null]
 * @param {Camera|null} [camera=null]
 */
export function updateEffects(renderer, dt, level = null, camera = null) {
  // 1. Burst Particles
  for (let i = renderer.particles.length - 1; i >= 0; i--) {
    const p = renderer.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= p.decay * dt;
    if (p.life <= 0) renderer.particles.splice(i, 1);
  }

  // 2. Shockwaves
  for (let i = renderer.shockwaves.length - 1; i >= 0; i--) {
    const sw = renderer.shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 8);
    sw.life -= dt * 2.2;
    if (sw.life <= 0) renderer.shockwaves.splice(i, 1);
  }

  // 3. Floating Texts
  for (let i = renderer.floatingTexts.length - 1; i >= 0; i--) {
    const ft = renderer.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt * 0.9;
    if (ft.life <= 0) renderer.floatingTexts.splice(i, 1);
  }

  // 4. Dynamic Atmospheric Particles (BL-11)
  if (level && camera) {
    renderer.updateAmbientParticles(dt, level, camera);
  }
}

/**
 * Update biome-specific ambient particle simulation (BL-11)
 * @param {number} dt
 * @param {object} level
 * @param {Camera} camera
 */
export function updateAmbientParticles(renderer, dt, level, camera) {
  const themeKey = level?.config?.theme || 'dungeon';
  const tileSize = camera.tileSize || 32;
  const { width: mazeW, height: mazeH } = level.dimensions || { width: 20, height: 20 };
  const bounds = camera.getViewportBounds
    ? camera.getViewportBounds(mazeW, mazeH, 2)
    : { startCol: 0, endCol: mazeW - 1, startRow: 0, endRow: mazeH - 1 };

  const minX = bounds.startCol * tileSize;
  const maxX = (bounds.endCol + 1) * tileSize;
  const minY = bounds.startRow * tileSize;
  const maxY = (bounds.endRow + 1) * tileSize;

  // 1. Update existing ambient particles
  for (let i = renderer.ambientParticles.length - 1; i >= 0; i--) {
    const p = renderer.ambientParticles[i];
    p.life -= dt;
    const sway = Math.sin(renderer.exitPulseTimer * p.swayFreq + p.seed) * p.swayAmp;
    p.x += (p.vx + sway) * dt;
    p.y += p.vy * dt;

    // Cull if lifetime expired or wandered too far outside active viewport
    if (p.life <= 0 || p.x < minX - 60 || p.x > maxX + 60 || p.y < minY - 60 || p.y > maxY + 60) {
      renderer.ambientParticles.splice(i, 1);
    }
  }

  // 2. Replenish ambient particles up to budget (max 35)
  while (renderer.ambientParticles.length < renderer.maxAmbientParticles) {
    const p = renderer.createAmbientParticle(themeKey, minX, maxX, minY, maxY);
    renderer.ambientParticles.push(p);
  }
}

/**
 * Spawn a new ambient particle tailored to the active biome (BL-11)
 * @param {string} themeKey
 * @param {number} minX
 * @param {number} maxX
 * @param {number} minY
 * @param {number} maxY
 * @returns {object}
 */
export function createAmbientParticle(renderer, themeKey, minX, maxX, minY, maxY) {
  const x = minX + Math.random() * (maxX - minX);
  const y = minY + Math.random() * (maxY - minY);
  const seed = Math.random() * 1000;

  switch (themeKey) {
    case 'magma': {
      // Rising glowing embers / fiery sparks
      const colors = ['#f97316', '#ef4444', '#fbbf24', '#f59e0b'];
      const maxLife = 1.4 + Math.random() * 1.0;
      return {
        x, y,
        vx: (Math.random() - 0.5) * 20,
        vy: -(35 + Math.random() * 45), // Rises upward
        swayAmp: 18,
        swayFreq: 2.8,
        seed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 1.5 + Math.random() * 2.0,
        life: maxLife,
        maxLife,
        baseAlpha: 0.85,
      };
    }
    case 'jungle': {
      // Floating emerald spores / glowing pollen
      const colors = ['#22c55e', '#86efac', '#4ade80', '#a7f3d0'];
      const maxLife = 2.2 + Math.random() * 1.4;
      return {
        x, y,
        vx: (Math.random() - 0.5) * 16,
        vy: 10 + Math.random() * 18, // Gently drifting downward
        swayAmp: 22,
        swayFreq: 1.6,
        seed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 1.8 + Math.random() * 1.8,
        life: maxLife,
        maxLife,
        baseAlpha: 0.75,
      };
    }
    case 'glacial': {
      // Falling snowflakes / frost sparkles
      const colors = ['#e0f2fe', '#38bdf8', '#ffffff', '#bae6fd'];
      const maxLife = 2.0 + Math.random() * 1.2;
      return {
        x, y,
        vx: (Math.random() - 0.5) * 12,
        vy: 28 + Math.random() * 32, // Falls like snow
        swayAmp: 14,
        swayFreq: 2.0,
        seed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 1.5 + Math.random() * 1.8,
        life: maxLife,
        maxLife,
        baseAlpha: 0.8,
      };
    }
    case 'temple': {
      // Floating golden dust / mystic glitter
      const colors = ['#fbbf24', '#fde047', '#d97706', '#fef08a'];
      const maxLife = 1.8 + Math.random() * 1.4;
      return {
        x, y,
        vx: 16 + Math.random() * 20, // Diagonal breeze
        vy: 8 + Math.random() * 14,
        swayAmp: 12,
        swayFreq: 2.2,
        seed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 1.4 + Math.random() * 1.8,
        life: maxLife,
        maxLife,
        baseAlpha: 0.8,
      };
    }
    case 'dungeon':
    default: {
      // Floating subterranean dust motes
      const colors = ['rgba(226, 232, 240, 0.45)', 'rgba(203, 213, 225, 0.4)', 'rgba(255, 255, 255, 0.35)'];
      const maxLife = 2.5 + Math.random() * 1.5;
      return {
        x, y,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14, // Omnidirectional lazy drift
        swayAmp: 8,
        swayFreq: 1.2,
        seed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 1.2 + Math.random() * 1.4,
        life: maxLife,
        maxLife,
        baseAlpha: 0.65,
      };
    }
  }
}

/**
 * Render all world effects (particles, shockwaves, floating text, ambient particles)
 * @param {CanvasRenderingContext2D} ctx
 * @param {Camera} camera
 */
export function renderWorldEffects(renderer, ctx, camera) {
  // 1. Shockwaves
  if (renderer.shockwaves.length > 0) {
    ctx.save();
    for (const sw of renderer.shockwaves) {
      const screen = camera.worldToScreen(sw.x, sw.y, true);
      ctx.globalAlpha = Math.max(0, sw.life * 0.85);
      ctx.strokeStyle = sw.color;
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = Math.max(2, sw.life * 3.5);
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Burst Particles
  if (renderer.particles.length > 0) {
    ctx.save();
    for (const p of renderer.particles) {
      const screen = camera.worldToScreen(p.x, p.y, true);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Dynamic Atmospheric Particles (BL-11)
  if (renderer.ambientParticles && renderer.ambientParticles.length > 0) {
    ctx.save();
    for (const p of renderer.ambientParticles) {
      const screen = camera.worldToScreen(p.x, p.y, true);
      const progress = Math.max(0, Math.min(1, p.life / p.maxLife));
      const alpha = Math.sin(progress * Math.PI) * (p.baseAlpha || 0.75);

      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Floating In-World Text
  if (renderer.floatingTexts.length > 0) {
    ctx.save();
    for (const ft of renderer.floatingTexts) {
      const screen = camera.worldToScreen(ft.x, ft.y, true);
      const alpha = Math.min(1, ft.life * 1.5);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = 'bold 12px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      // Dark text outline for readability against bright tiles
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, screen.x, screen.y);

      // Bright fill color
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, screen.x, screen.y);
    }
    ctx.restore();
  }
}

/**
 * Render pulsing destination ring at clicked/tapped target
 * @param {CanvasRenderingContext2D} ctx
 * @param {Camera} camera
 * @param {{ x: number, y: number, time: number }} clickTarget
 * @param {number} tileSize
 */
export function renderClickTarget(renderer, ctx, camera, clickTarget, tileSize) {
  const age = performance.now() - clickTarget.time;
  if (age > 1200) return;

  const t = age / 1200;
  const alpha = Math.max(0, 1 - t);
  const radius = (tileSize * 0.35) + (t * tileSize * 0.25);

  const worldX = clickTarget.x * tileSize + tileSize / 2;
  const worldY = clickTarget.y * tileSize + tileSize / 2;
  const screen = camera.worldToScreen(worldX, worldY, true);

  const color = clickTarget.invalid ? '244, 63, 94' : '56, 189, 248';
  ctx.save();
  ctx.strokeStyle = `rgba(${color}, ${alpha * 0.85})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(screen.x, screen.y, Math.max(2, radius), 0, Math.PI * 2);
  ctx.stroke();

  // Inner core dot
  ctx.fillStyle = `rgba(${color}, ${alpha * 0.7})`;
  ctx.beginPath();
  ctx.arc(screen.x, screen.y, Math.max(1, 3 * (1 - t)), 0, Math.PI * 2);
  ctx.fill();

  // Crosshairs
  const arm = Math.max(2, 6 * (1 - t));
  ctx.beginPath();
  ctx.moveTo(screen.x - arm, screen.y);
  ctx.lineTo(screen.x + arm, screen.y);
  ctx.moveTo(screen.x, screen.y - arm);
  ctx.lineTo(screen.x, screen.y + arm);
  ctx.stroke();

  // Render path trail waypoint pips (BL-67)
  if (clickTarget.path && Array.isArray(clickTarget.path) && clickTarget.path.length > 0 && typeof ctx.arc === 'function') {
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.45})`;
    for (let i = 0; i < clickTarget.path.length; i++) {
      const step = clickTarget.path[i];
      const stepWorldX = step.x * tileSize + tileSize / 2;
      const stepWorldY = step.y * tileSize + tileSize / 2;
      const stepScreen = camera.worldToScreen(stepWorldX, stepWorldY, true);
      ctx.beginPath();
      ctx.arc(stepScreen.x, stepScreen.y, Math.max(1.5, tileSize * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
