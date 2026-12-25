/**
 * Casual Maze Game — Renderer Sub-module: perimeter-decor-renderer
 * Extracted from js/engine/renderer.js (BL-131, ADR-0007).
 */

import { TILES } from '../../core/constants.js';
import { BiomeSurfaceShaders } from '../biome-surface-shaders.js';

/**
 * Render ambient atmospheric backdrop and void silhouettes outside the maze bounds
 */
export function renderThematicBackdrop(renderer, ctx, level, bounds, camera, theme, tileSize) {
  const themeKey = level.config.theme || 'dungeon';
  ctx.save();

  // 1. Subtle radial ambient gradient from viewport center
  const cx = renderer.canvas.width / 2;
  const cy = renderer.canvas.height / 2;
  const maxDim = Math.max(renderer.canvas.width, renderer.canvas.height);
  if (ctx.createRadialGradient) {
    const grad = ctx.createRadialGradient(cx, cy, maxDim * 0.1, cx, cy, maxDim * 0.7);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, renderer.canvas.width, renderer.canvas.height);
  }

  // 2. Animated / deterministic atmospheric particles
  const time = renderer.exitPulseTimer;

  if (themeKey === 'lava') {
    ctx.fillStyle = '#f97316';
    for (let i = 0; i < 24; i++) {
      const px = ((i * 137.5 + time * 12) % renderer.canvas.width);
      const py = renderer.canvas.height - ((i * 83.1 + time * 35) % renderer.canvas.height);
      const sz = 1.5 + (i % 3) * 0.8;
      ctx.globalAlpha = 0.4 + Math.sin(time * 2 + i) * 0.3;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeKey === 'sunset' || themeKey === 'cave') {
    ctx.fillStyle = themeKey === 'cave' ? '#c084fc' : '#fde047';
    for (let i = 0; i < 30; i++) {
      const px = (i * 173.3) % renderer.canvas.width;
      const py = (i * 127.7) % renderer.canvas.height;
      const sz = 1 + (i % 2) * 0.8;
      ctx.globalAlpha = 0.3 + Math.sin(time * 1.5 + i * 2) * 0.25;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeKey === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 32; i++) {
      const px = ((i * 97.3 + Math.sin(time + i) * 20) % renderer.canvas.width);
      const py = ((i * 59.1 + time * 28) % renderer.canvas.height);
      const sz = 1.2 + (i % 3) * 0.7;
      ctx.globalAlpha = 0.4 + (i % 4) * 0.15;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeKey === 'jungle') {
    ctx.fillStyle = '#a3e635';
    for (let i = 0; i < 20; i++) {
      const px = ((i * 149.2 + Math.cos(time * 0.8 + i) * 15) % renderer.canvas.width);
      const py = ((i * 71.9 + time * 14) % renderer.canvas.height);
      ctx.globalAlpha = 0.35 + Math.sin(time + i) * 0.2;
      ctx.beginPath();
      ctx.arc(px, py, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Render theme-specific decorative art on a single wall tile
 */
export function renderThematicPerimeterDecorTile(renderer, ctx, x, y, screenX, sy, tileSize, themeKey, seed, ground, heightOffset = 0, level = null) {
  if (level) {
    if (level.spawn && level.spawn.x === x && level.spawn.y === y + 1) return;
    const exits = Array.isArray(level.exits) && level.exits.length > 0 ? level.exits : (level.exit ? [level.exit] : []);
    if (exits.some(e => e.x === x && e.y === y + 1)) return;
  }
  const hasSouthCorridor = ground[y + 1]?.[x] !== TILES.WALL && ground[y + 1]?.[x] !== undefined;
  const hash = renderer.getDecorHash(x, y, seed);

  if (themeKey === 'dungeon') {
    if (hasSouthCorridor && hash < 0.12) {
      renderer.renderDungeonSkeleton(ctx, screenX, sy, tileSize);
    } else if (hasSouthCorridor && hash >= 0.12 && hash < 0.24) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.24 && hash < 0.36) {
      renderer.renderIronChains(ctx, screenX, sy, tileSize, hash);
    } else if (hash >= 0.36 && hash < 0.48) {
      renderer.renderCobweb(ctx, screenX, sy, tileSize, hash);
    }
  } else if (themeKey === 'jungle') {
    if (hasSouthCorridor && hash < 0.15) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.15 && hash < 0.35) {
      renderer.renderJungleVines(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.35 && hash < 0.55) {
      renderer.renderFernPatch(ctx, screenX, sy, tileSize, hash);
    }
  } else if (themeKey === 'temple') {
    if (hasSouthCorridor && hash < 0.16) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.16 && hash < 0.32) {
      renderer.renderTempleArch(ctx, screenX, sy, tileSize);
    } else if (hasSouthCorridor && hash >= 0.32 && hash < 0.50) {
      renderer.renderTempleGlyph(ctx, screenX, sy, tileSize, hash);
    }
  } else if (themeKey === 'cave') {
    if (hasSouthCorridor && hash < 0.14) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hash >= 0.14 && hash < 0.32) {
      renderer.renderCrystalGeode(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.32 && hash < 0.50) {
      renderer.renderStalactite(ctx, screenX, sy, tileSize, hash);
    }
  } else if (themeKey === 'lava') {
    if (hash < 0.30) {
      renderer.renderMagmaFissure(ctx, screenX, sy, tileSize, hash);
    }
  } else if (themeKey === 'sunset') {
    if (hasSouthCorridor && hash < 0.16) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.16 && hash < 0.35) {
      renderer.renderAstrolabeRings(ctx, screenX, sy, tileSize);
    }
  } else if (themeKey === 'snow') {
    if (hasSouthCorridor && hash < 0.16) {
      renderer.renderWallTorchSconce(ctx, screenX, sy, tileSize, hash);
    } else if (hasSouthCorridor && hash >= 0.16 && hash < 0.42) {
      renderer.renderIcicles(ctx, screenX, sy, tileSize, hash);
    }
  }

  // Extended biome props (Aqueduct, Prismatic, Urns, Banners - BL-127)
  BiomeSurfaceShaders.renderPerimeterDecorTile(ctx, x, y, screenX, sy, tileSize, themeKey, seed, ground, renderer.exitPulseTimer || 0, level);
}

/**
 * Render theme-specific decorative art in non-playable areas & deep wall blocks
 */
export function renderThematicPerimeterDecor(renderer, ctx, level, bounds, camera, theme, tileSize, heightOffset = 0) {
  const ground = level.layers.ground;
  const themeKey = level.config.theme || 'dungeon';
  const seed = (level.id ? String(level.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42);

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      if (ground[y]?.[x] !== TILES.WALL) continue;
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);
      const sy = screen.y - heightOffset;
      renderer.renderThematicPerimeterDecorTile(ctx, x, y, screen.x, sy, tileSize, themeKey, seed, ground, heightOffset);
    }
  }
}

export function getDecorHash(renderer, x, y, seed = 42) {
  return BiomeSurfaceShaders.getDecorHash(x, y, seed);
}

/**
 * Render an animated wall torch sconce with flickering flame and radial ambient light cone (BL-101)
 */
export function renderWallTorchSconce(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const cx = screenX + tileSize * 0.5;
  const wallH = Math.round(tileSize * 0.38);
  const torchY = screenY + tileSize - Math.round(wallH * 0.45);
  const pulse = Math.sin(renderer.exitPulseTimer * 3.5 + hash * 20) * 0.18 + 0.82;

  // 1. Warm radial ambient light cast onto wall and floor
  if (typeof ctx.createRadialGradient === 'function') {
    const lightRadius = tileSize * 0.9 * pulse;
    const grad = ctx.createRadialGradient(cx, torchY - 2, 2, cx, torchY - 2, lightRadius);
    grad.addColorStop(0, 'rgba(251, 146, 60, 0.32)');
    grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, torchY - 2, lightRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Iron wall mount bracket & ring
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 2, torchY - 4, 4, Math.round(tileSize * 0.22));
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 3, torchY + Math.round(tileSize * 0.08), 6, 2);

  // 3. Wooden torch rod
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 1.5, torchY - 6, 3, 6);

  // 4. Flickering Flame (Dual-tone orange core and yellow tip)
  const flameH = Math.max(3, Math.round(tileSize * 0.14 * pulse));
  const flameW = Math.max(2, Math.round(tileSize * 0.09 * pulse));
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.ellipse(cx, torchY - 7, flameW, flameH, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(cx, torchY - 8, flameW * 0.6, flameH * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderDungeonSkeleton(renderer, ctx, screenX, screenY, tileSize) {
  ctx.save();
  const bx = screenX + tileSize * 0.48;
  const by = screenY + tileSize * 0.65;

  // Skull
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(bx, by, tileSize * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Eye sockets
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(bx - tileSize * 0.04, by - tileSize * 0.02, tileSize * 0.025, 0, Math.PI * 2);
  ctx.arc(bx + tileSize * 0.04, by - tileSize * 0.02, tileSize * 0.025, 0, Math.PI * 2);
  ctx.fill();

  // Ribs
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx - tileSize * 0.08, by + tileSize * 0.12);
  ctx.lineTo(bx + tileSize * 0.08, by + tileSize * 0.12);
  ctx.moveTo(bx - tileSize * 0.07, by + tileSize * 0.18);
  ctx.lineTo(bx + tileSize * 0.07, by + tileSize * 0.18);
  ctx.moveTo(bx - tileSize * 0.05, by + tileSize * 0.24);
  ctx.lineTo(bx + tileSize * 0.05, by + tileSize * 0.24);
  ctx.stroke();

  ctx.restore();
}

export function renderIronChains(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const cx = screenX + tileSize * (0.3 + (hash % 0.4));
  const cy = screenY + tileSize * 0.2;

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, tileSize * 0.06, 0, Math.PI * 2); // Mount ring
  ctx.stroke();

  // Dangling links
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 3; i++) {
    ctx.strokeRect(cx - 1.5, cy + i * 5, 3, 5);
  }
  ctx.restore();
}

export function renderCobweb(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
  ctx.lineWidth = 1;
  const cornerRight = (hash > 0.33);
  const ox = cornerRight ? screenX + tileSize : screenX;
  const dir = cornerRight ? -1 : 1;

  ctx.beginPath();
  ctx.moveTo(ox, screenY);
  ctx.lineTo(ox + dir * tileSize * 0.35, screenY);
  ctx.moveTo(ox, screenY);
  ctx.lineTo(ox, screenY + tileSize * 0.35);
  ctx.moveTo(ox + dir * tileSize * 0.25, screenY);
  ctx.lineTo(ox, screenY + tileSize * 0.25);
  ctx.stroke();
  ctx.restore();
}

export function renderJungleVines(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const vx = screenX + tileSize * (0.2 + (hash % 0.6));
  const vy = screenY + tileSize * 0.1;

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(vx, vy);
  ctx.bezierCurveTo(vx - 4, vy + 8, vx + 4, vy + 16, vx, vy + 24);
  ctx.stroke();

  // Leaves
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.ellipse(vx - 3, vy + 10, 3, 1.5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(vx + 3, vy + 18, 3, 1.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderFernPatch(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const fx = screenX + tileSize * 0.5;
  const fy = screenY + tileSize * 0.85;

  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.ellipse(fx - 4, fy, 5, 2, -0.5, 0, Math.PI * 2);
  ctx.ellipse(fx + 4, fy, 5, 2, 0.5, 0, Math.PI * 2);
  ctx.ellipse(fx, fy - 3, 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderTempleArch(renderer, ctx, screenX, screenY, tileSize) {
  ctx.save();
  const cx = screenX + tileSize / 2;
  const cy = screenY + tileSize * 0.35;

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, tileSize * 0.3, Math.PI, 0);
  ctx.stroke();

  // Keystone
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - 2, cy - tileSize * 0.33, 4, 5);
  ctx.restore();
}

export function renderTempleGlyph(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const gx = screenX + tileSize / 2;
  const gy = screenY + tileSize * 0.5;

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(gx, gy, tileSize * 0.12, 0, Math.PI * 2);
  ctx.moveTo(gx - tileSize * 0.2, gy);
  ctx.lineTo(gx + tileSize * 0.2, gy);
  ctx.stroke();
  ctx.restore();
}

export function renderCrystalGeode(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const gx = screenX + tileSize * 0.5;
  const gy = screenY + tileSize * 0.5;

  const pulse = Math.sin(renderer.exitPulseTimer * 2 + hash * 10) * 0.2 + 0.8;
  ctx.fillStyle = '#c084fc';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(gx, gy - 6 * pulse);
  ctx.lineTo(gx + 4 * pulse, gy);
  ctx.lineTo(gx, gy + 6 * pulse);
  ctx.lineTo(gx - 4 * pulse, gy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderStalactite(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const sx = screenX + tileSize * (0.3 + (hash % 0.4));
  const sy = screenY + tileSize * 0.2;

  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(sx - 3, sy);
  ctx.lineTo(sx + 3, sy);
  ctx.lineTo(sx, sy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderMagmaFissure(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const mx = screenX + tileSize * 0.5;
  const my = screenY + tileSize * 0.5;

  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mx - 8, my - 6);
  ctx.lineTo(mx - 2, my + 1);
  ctx.lineTo(mx + 8, my + 5);
  ctx.stroke();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function renderAstrolabeRings(renderer, ctx, screenX, screenY, tileSize) {
  ctx.save();
  const ax = screenX + tileSize / 2;
  const ay = screenY + tileSize * 0.5;

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ax, ay, tileSize * 0.22, 0, Math.PI * 2);
  ctx.arc(ax, ay, tileSize * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function renderIcicles(renderer, ctx, screenX, screenY, tileSize, hash) {
  ctx.save();
  const ix = screenX + tileSize * 0.2;
  const iy = screenY + tileSize * 0.25;

  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.beginPath();
  ctx.moveTo(ix, iy);
  ctx.lineTo(ix + 4, iy);
  ctx.lineTo(ix + 2, iy + 8);
  ctx.moveTo(ix + 8, iy);
  ctx.lineTo(ix + 12, iy);
  ctx.lineTo(ix + 10, iy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
