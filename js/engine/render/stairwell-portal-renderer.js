/**
 * Casual Maze Game — Renderer Sub-module: stairwell-portal-renderer
 * Extracted from js/engine/renderer.js (BL-131, ADR-0007).
 */

import { THEMES } from '../../core/constants.js';

/**
 * Render Entrance Marker on spawn tile (Wall threshold or Freestanding Spiral Staircase)
 */
export function renderSpawnEntrance(renderer, ctx, level, camera, theme, fog) {
  if (!level?.spawn) return;
  const { x, y, style = 'stairs_down', wallDirection = 'none' } = level.spawn;
  if (fog && !fog.isExplored(x, y)) return;

  const tileSize = camera.tileSize;
  const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);
  const effTheme = theme || THEMES.dungeon;
  const isWallDoorway = style === 'wall_doorway' || wallDirection !== 'none';

  if (isWallDoorway) {
    // Wall-integrated entrance floor threshold & ambient light spill
    const wallInfo = { dir: wallDirection !== 'none' ? wallDirection : 'north', wallX: x, wallY: y - 1 };
    renderer.renderWallAdjacentEntranceFloor(ctx, screen.x, screen.y, tileSize, effTheme, wallInfo);
  } else {
    // Freestanding 3D Spiral Staircase descent
    renderer.renderFreestandingSpiralStairs(ctx, screen.x, screen.y, tileSize, effTheme);
  }
}

/**
 * Render flagstone threshold & warm light spill on spawn floor tile in front of wall doorway
 */
export function renderWallAdjacentEntranceFloor(renderer, ctx, screenX, screenY, tileSize, theme, wallInfo) {
  const cx = screenX + tileSize / 2;
  const isNorth = !wallInfo || wallInfo.dir === 'north';
  ctx.save();

  // 1. Ambient lantern / light spill spreading forward from the door
  const lightY = isNorth ? screenY + 2 : screenY + tileSize * 0.5;
  if (typeof ctx.createRadialGradient === 'function') {
    const lightGrad = ctx.createRadialGradient(cx, lightY, 2, cx, lightY, tileSize * 0.7);
    lightGrad.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
    lightGrad.addColorStop(0.6, 'rgba(249, 115, 22, 0.12)');
    lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lightGrad;
  } else {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.2)';
  }
  ctx.beginPath();
  ctx.arc(cx, screenY + tileSize * 0.35, tileSize * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // 2. Entrance Threshold Flagstone pavers
  const stoneW = Math.round(tileSize * 0.72);
  const stoneH = Math.round(tileSize * 0.2);
  const stoneX = cx - stoneW / 2;
  const stoneY = isNorth ? screenY + 1 : screenY + tileSize - stoneH - 1;

  ctx.fillStyle = theme.wallTop || '#475569';
  ctx.fillRect(stoneX, stoneY, stoneW, stoneH);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(stoneX, stoneY, stoneW, stoneH);

  // Mortar lines across pavers
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.moveTo(stoneX + stoneW * 0.33, stoneY);
  ctx.lineTo(stoneX + stoneW * 0.33, stoneY + stoneH);
  ctx.moveTo(stoneX + stoneW * 0.66, stoneY);
  ctx.lineTo(stoneX + stoneW * 0.66, stoneY + stoneH);
  ctx.stroke();

  // Subtle arrival stone inlay (decorative geometric diamond / welcome motif)
  const diamondR = Math.max(2, Math.round(tileSize * 0.09));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(cx, screenY + tileSize * 0.60 - diamondR);
  ctx.lineTo(cx + diamondR, screenY + tileSize * 0.60);
  ctx.lineTo(cx, screenY + tileSize * 0.60 + diamondR);
  ctx.lineTo(cx - diamondR, screenY + tileSize * 0.60);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Render Freestanding 3D Spiral Staircase (Descending Well into dungeon)
 */
export function renderFreestandingSpiralStairs(renderer, ctx, screenX, screenY, tileSize, theme) {
  const cx = screenX + tileSize / 2;
  const cy = screenY + tileSize / 2;
  const r = tileSize * 0.44;

  ctx.save();

  // 1. Cast Floor Shadow under stairwell
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(cx, cy + r * 0.12, r * 1.08, r * 0.95, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(cx, cy + r * 0.12, r * 1.05, 0, Math.PI * 2);
  }
  ctx.fill();

  // 2. Outer Stone Well Curb / Rim
  ctx.fillStyle = theme.wallTop || '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = Math.max(1.5, Math.round(tileSize * 0.05));
  ctx.stroke();

  // 3. Abyssal Well Cavity
  const innerR = r * 0.88;
  if (typeof ctx.createRadialGradient === 'function') {
    const wellGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, innerR);
    wellGrad.addColorStop(0, '#020617'); // Pitch darkness at bottom
    wellGrad.addColorStop(0.7, '#0f172a');
    wellGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = wellGrad;
  } else {
    ctx.fillStyle = '#020617';
  }
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Winding Spiral Stone Steps (6 concentric winding treads counter-clockwise)
  const stepCount = 6;
  const newelR = r * 0.22;
  for (let i = 0; i < stepCount; i++) {
    const startAngle = (i * Math.PI * 2) / stepCount - Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2) / stepCount;
    const depth = i / stepCount;

    const shade = Math.floor(160 - depth * 110);
    ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.95)}, ${Math.floor(shade * 0.9)})`;

    ctx.beginPath();
    ctx.arc(cx, cy, newelR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR * (1 - depth * 0.15), endAngle, startAngle, true);
    ctx.closePath();
    ctx.fill();

    // Highlighted leading tread edge
    ctx.strokeStyle = i === 0 ? '#e2e8f0' : 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(startAngle) * newelR, cy + Math.sin(startAngle) * newelR);
    ctx.lineTo(cx + Math.cos(startAngle) * innerR * (1 - depth * 0.15), cy + Math.sin(startAngle) * innerR * (1 - depth * 0.15));
    ctx.stroke();
  }

  // 5. Central Stone Newel Post
  ctx.fillStyle = theme.wallTop || '#64748b';
  ctx.beginPath();
  ctx.arc(cx, cy, newelR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Newel cap highlight
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(cx - 1, cy - 1, newelR * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // 6. Curved Wrought-Iron Balustrade along rim (open at top step)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1, Math.round(tileSize * 0.04));
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, -Math.PI / 4, (Math.PI * 5) / 4);
  ctx.stroke();

  // Iron Balusters (vertical posts)
  for (let a = -Math.PI / 4; a <= (Math.PI * 5) / 4; a += Math.PI / 4) {
    const bx = cx + Math.cos(a) * r * 0.96;
    const by = cy + Math.sin(a) * r * 0.96;
    ctx.fillStyle = '#fbbf24'; // Brass finial
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.5, Math.round(tileSize * 0.035)), 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Ambient Descent Indicator
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = `bold ${Math.floor(tileSize * 0.24)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▼', cx, cy + r * 0.52);

  ctx.restore();
}

/**
 * Render Exit (Stairs up, Portal, Archway) supporting multiple exits & wall integration
 */
export function renderExit(renderer, ctx, level, camera, theme, fog) {
  const exitList = Array.isArray(level?.exits) && level.exits.length > 0 ? level.exits : (level?.exit ? [level.exit] : []);

  const effTheme = theme || THEMES.dungeon;
  for (const exit of exitList) {
    const { x, y, style = 'portal', wallDirection = 'none', label } = exit;
    if (fog && !fog.isExplored(x, y)) continue;

    const tileSize = camera.tileSize;
    const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);
    const isWallArchway = style === 'wall_archway' || wallDirection !== 'none';

    if (isWallArchway) {
      // Explicit wall-integrated exit floor apron & daylight spill
      const wallInfo = { dir: wallDirection !== 'none' ? wallDirection : 'north', wallX: x, wallY: y - 1 };
      renderer.renderWallAdjacentExitFloor(ctx, screen.x, screen.y, tileSize, effTheme, exit, wallInfo);
    } else {
      if (style === 'portal') {
        renderer.renderExitPortal(ctx, x, y, camera, effTheme, fog);
      } else {
        // Freestanding 3D Ascending Spiral Staircase
        renderer.renderFreestandingExitStairs(ctx, screen.x, screen.y, tileSize, effTheme);
      }
    }

    // If exit has a destination label (e.g. "To Catacombs"), render tooltip badge
    if (label) {
      const screenLabel = camera.worldToScreen(x * tileSize + tileSize / 2, y * tileSize - 8, true);
      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      const textWidth = ctx.measureText(label).width;
      ctx.fillRect(screenLabel.x - textWidth / 2 - 5, screenLabel.y - 13, textWidth + 10, 16);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.strokeRect(screenLabel.x - textWidth / 2 - 5, screenLabel.y - 13, textWidth + 10, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(label, screenLabel.x, screenLabel.y - 1);
      ctx.restore();
    }
  }
}

/**
 * Render flagstone threshold apron & daylight/portal radiance in front of wall exit doorway
 */
export function renderWallAdjacentExitFloor(renderer, ctx, screenX, screenY, tileSize, theme, exit, wallInfo) {
  const cx = screenX + tileSize / 2;
  const pulse = Math.sin(renderer.exitPulseTimer) * 0.15 + 0.85;
  ctx.save();

  const isNorth = !wallInfo || wallInfo.dir === 'north';

  // 1. Radiant daylight or portal glow pool on floor
  const isPortal = exit.style === 'portal';
  const lightY = isNorth ? screenY + 2 : screenY + tileSize * 0.5;

  if (typeof ctx.createRadialGradient === 'function') {
    const lightGrad = ctx.createRadialGradient(cx, lightY, 2, cx, lightY, tileSize * 0.75);
    lightGrad.addColorStop(0, isPortal ? 'rgba(56, 189, 248, 0.45)' : 'rgba(254, 240, 138, 0.5)');
    lightGrad.addColorStop(0.5, isPortal ? 'rgba(168, 85, 247, 0.2)' : 'rgba(251, 191, 36, 0.22)');
    lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lightGrad;
  } else {
    ctx.fillStyle = isPortal ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 191, 36, 0.25)';
  }
  ctx.beginPath();
  ctx.arc(cx, screenY + tileSize * 0.4, tileSize * 0.7 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 2. Ascending Stone Threshold Apron
  const stepCount = 3;
  const apronW = Math.round(tileSize * 0.76);
  const stepH = Math.round(tileSize * 0.12);

  for (let i = 0; i < stepCount; i++) {
    const stepW = Math.round(apronW * (0.9 - i * 0.08));
    const stepX = cx - stepW / 2;
    const stepY = isNorth ? (screenY + i * stepH) : (screenY + tileSize - (i + 1) * stepH);
    const bright = Math.floor(130 + (stepCount - 1 - i) * 28);
    ctx.fillStyle = `rgb(${bright}, ${Math.floor(bright * 0.95)}, ${Math.floor(bright * 0.8)})`;
    ctx.fillRect(stepX, stepY, stepW, stepH);
    ctx.strokeStyle = isPortal ? (theme.accent || '#38bdf8') : '#fbbf24';
    ctx.lineWidth = 1;
    ctx.strokeRect(stepX, stepY, stepW, stepH);
  }

  // 3. Exit Chevron / Indicator
  ctx.fillStyle = isPortal ? (theme.accent || '#38bdf8') : '#ffffff';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 3;
  ctx.font = `bold ${Math.floor(tileSize * 0.26)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▲', cx, screenY + tileSize * 0.65);

  ctx.restore();
}

/**
 * Render Freestanding 3D Ascending Spiral Staircase / Celestial Dais
 */
export function renderFreestandingExitStairs(renderer, ctx, screenX, screenY, tileSize, theme) {
  const cx = screenX + tileSize / 2;
  const cy = screenY + tileSize / 2;
  const r = tileSize * 0.44;
  const pulse = Math.sin(renderer.exitPulseTimer) * 0.15 + 0.85;

  ctx.save();

  // 1. Ambient Golden Daylight Aura
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 16 * pulse;

  // 2. Tiered Octagonal Stone Platform / Dais
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(cx, cy + r * 0.15, r * 1.08, r * 0.95, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(cx, cy + r * 0.15, r * 1.05, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = theme.wallTop || '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. Ascending Spiral Steps (getting brighter towards top)
  const stepCount = 6;
  const newelR = r * 0.22;
  for (let i = 0; i < stepCount; i++) {
    const startAngle = (i * Math.PI * 2) / stepCount - Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2) / stepCount;
    const elevation = i / stepCount;

    const bright = Math.floor(130 + elevation * 110);
    ctx.fillStyle = `rgb(${bright}, ${Math.floor(bright * 0.95)}, ${Math.floor(bright * 0.75)})`;

    ctx.beginPath();
    ctx.arc(cx, cy, newelR, startAngle, endAngle);
    ctx.arc(cx, cy, r * (0.55 + elevation * 0.35), endAngle, startAngle, true);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 4. Central Pillar Capital
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx, cy, newelR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 5. Golden Daylight Shaft beaming down from above
  if (typeof ctx.createRadialGradient === 'function') {
    const sunGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 0.9);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.4, 'rgba(254, 240, 138, 0.85)');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
  } else {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.6)';
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.85 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 6. Upward exit indicator
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 4;
  ctx.font = `bold ${Math.floor(tileSize * 0.32)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▲', cx, cy);

  ctx.restore();
}

/**
 * Render Ascending Exit Stairs with Golden Daylight Beam
 */
export function renderExitStairs(renderer, ctx, exitX, exitY, camera, theme) {
  const tileSize = camera.tileSize;
  const screen = camera.tileToScreen ? camera.tileToScreen(exitX, exitY) : camera.worldToScreen(exitX * tileSize, exitY * tileSize, true);
  const cx = screen.x + tileSize / 2;
  const cy = screen.y + tileSize / 2;
  const pulse = Math.sin(renderer.exitPulseTimer) * 0.15 + 0.85;

  ctx.save();

  // Golden ambient daylight aura
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 16 * pulse;

  // Dark well base
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(screen.x + tileSize * 0.05, screen.y + tileSize * 0.05, tileSize * 0.9, tileSize * 0.9);

  // Stone Steps ascending upwards
  for (let i = 0; i < 4; i++) {
    const stepY = screen.y + tileSize * (0.65 - i * 0.16);
    const stepW = tileSize * (0.8 - i * 0.06);
    const stepX = cx - stepW / 2;
    const stepH = tileSize * 0.14;

    // Tread color getting brighter near the top exit
    const brightness = Math.floor(130 + i * 35);
    ctx.fillStyle = `rgb(${brightness}, ${Math.floor(brightness * 0.9)}, ${Math.floor(brightness * 0.7)})`;
    ctx.fillRect(stepX, stepY, stepW, stepH);

    // Tread edge
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.strokeRect(stepX, stepY, stepW, stepH);
  }

  // Top Daylight Gateway / Sunbeams
  const sunGrad = ctx.createRadialGradient(cx, screen.y + tileSize * 0.15, 2, cx, screen.y + tileSize * 0.15, tileSize * 0.45);
  sunGrad.addColorStop(0, '#ffffff');
  sunGrad.addColorStop(0.5, '#fef08a');
  sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(cx, screen.y + tileSize * 0.18, tileSize * 0.4 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Exit badge / upward chevron
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 4;
  ctx.font = `bold ${Math.floor(tileSize * 0.35)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▲', cx, screen.y + tileSize * 0.2);

  ctx.restore();
}

/**
 * Render Archway Exit
 */
export function renderExitArchway(renderer, ctx, exitX, exitY, camera, theme) {
  const tileSize = camera.tileSize;
  const screen = camera.tileToScreen ? camera.tileToScreen(exitX, exitY) : camera.worldToScreen(exitX * tileSize, exitY * tileSize, true);
  const cx = screen.x + tileSize / 2;
  const cy = screen.y + tileSize / 2;
  const pulse = Math.sin(renderer.exitPulseTimer) * 0.15 + 0.85;

  ctx.save();

  // Glowing arch threshold
  ctx.shadowColor = theme.accent || '#38bdf8';
  ctx.shadowBlur = 14 * pulse;

  // Stone pillars
  ctx.fillStyle = theme.wallTop || '#475569';
  ctx.fillRect(screen.x + tileSize * 0.1, screen.y + tileSize * 0.15, tileSize * 0.18, tileSize * 0.75);
  ctx.fillRect(screen.x + tileSize * 0.72, screen.y + tileSize * 0.15, tileSize * 0.18, tileSize * 0.75);

  // Arch keystone top
  ctx.fillStyle = theme.wall || '#334155';
  ctx.fillRect(screen.x + tileSize * 0.08, screen.y + tileSize * 0.08, tileSize * 0.84, tileSize * 0.2);

  // Luminous doorway
  const portalGrad = ctx.createLinearGradient(cx, screen.y + tileSize * 0.28, cx, screen.y + tileSize * 0.9);
  portalGrad.addColorStop(0, '#ffffff');
  portalGrad.addColorStop(0.5, theme.accent || '#38bdf8');
  portalGrad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  ctx.fillStyle = portalGrad;
  ctx.fillRect(screen.x + tileSize * 0.28, screen.y + tileSize * 0.28, tileSize * 0.44, tileSize * 0.62);

  ctx.restore();
}

/**
 * Render Animated Exit Portal with thematic swirling vortex
 */
export function renderExitPortal(renderer, ctx, exitX, exitY, camera, theme, fog) {
  if (fog && !fog.isExplored(exitX, exitY)) return;

  const tileSize = camera.tileSize;
  const screen = camera.tileToScreen ? camera.tileToScreen(exitX, exitY) : camera.worldToScreen(exitX * tileSize, exitY * tileSize, true);
  const cx = screen.x + tileSize / 2;
  const cy = screen.y + tileSize / 2;
  const radius = tileSize * 0.4;
  const pulse = Math.sin(renderer.exitPulseTimer) * 0.18 + 0.88;

  const effTheme = theme || THEMES.dungeon;
  const outerColor = effTheme.portalOuter || effTheme.accent || '#0284c7';
  const innerColor = effTheme.portalInner || '#ffffff';

  ctx.save();

  // Portal Glow Aura
  ctx.shadowColor = innerColor;
  ctx.shadowBlur = 18 * pulse;

  // Outer spinning dashed glyph ring
  ctx.save();
  if (typeof ctx.translate === 'function') ctx.translate(cx, cy);
  if (typeof ctx.rotate === 'function') ctx.rotate(renderer.exitPulseTimer * 0.8);
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = Math.max(2, tileSize * 0.07);
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([tileSize * 0.15, tileSize * 0.1]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner counter-rotating ring
  ctx.save();
  if (typeof ctx.translate === 'function') ctx.translate(cx, cy);
  if (typeof ctx.rotate === 'function') ctx.rotate(-renderer.exitPulseTimer * 1.2);
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = Math.max(1.5, tileSize * 0.05);
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([tileSize * 0.1, tileSize * 0.08]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Dimensional Core gradient
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.65);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, innerColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = outerColor;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.58 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
