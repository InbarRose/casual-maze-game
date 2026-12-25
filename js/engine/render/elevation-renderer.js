/**
 * Casual Maze Game — Renderer Sub-module: elevation-renderer
 * Extracted from js/engine/renderer.js (BL-131, ADR-0007).
 */

import { TILES } from '../../core/constants.js';

/**
 * Translate ramp tile to screen orientation based on camera rotation
 * @param {string} rampTile
 * @param {number} angle
 * @returns {string}
 */
export function getScreenRampTile(renderer, rampTile, angle = 0) {
  if (angle === 0) return rampTile;
  const rampOrder = [TILES.RAMP_N, TILES.RAMP_E, TILES.RAMP_S, TILES.RAMP_W];
  const idx = rampOrder.indexOf(rampTile);
  if (idx === -1) return rampTile;
  const shift = (4 - (Math.round(angle / 90) % 4)) % 4;
  return rampOrder[(idx + shift) % 4];
}

/**
 * Render Overhead Layer in Angled 2.5D Mode with vertical lift and support pillars
 */
export function renderAngledOverheadLayer(renderer, ctx, level, bounds, camera, theme, heightOffset) {
  const overhead = level.layers.overhead;
  const ground = level.layers.ground;
  const tileSize = camera.tileSize;
  const angle = camera ? camera.getDiscreteRotation() : 0;
  const isRotated90or270 = angle === 90 || angle === 270;

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      const overTile = overhead?.[y]?.[x];
      const gTile = ground?.[y]?.[x];
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

      // Render Ramps connecting ground to elevated deck (checks ground and overhead) (BL-146)
      const rampTile = renderer.isRampTile(overTile) ? overTile : (renderer.isRampTile(gTile) ? gTile : null);
      if (rampTile) {
        const screenRamp = renderer.getScreenRampTile(rampTile, angle);
        renderer.renderAngledRamp(ctx, screenRamp, screen.x, screen.y, tileSize, theme, heightOffset);
      }

      // Render Platforms & Wall-Top Walkways (BL-146, BL-147)
      if (overTile === TILES.PLATFORM || overTile === 'PL' || overTile === TILES.WALL_WALK || overTile === 'WW') {
        const isWallWalk = overTile === TILES.WALL_WALK || overTile === 'WW' || gTile === TILES.WALL;
        const neighbors = {
          north: renderer.isElevatedSurface(level, x, y - 1),
          south: renderer.isElevatedSurface(level, x, y + 1),
          west: renderer.isElevatedSurface(level, x - 1, y),
          east: renderer.isElevatedSurface(level, x + 1, y),
        };
        renderer.renderAngledPlatformSpan(ctx, screen.x, screen.y, tileSize, theme, heightOffset, neighbors, isWallWalk);
      } else if (overTile === TILES.BRIDGE_EW || overTile === TILES.BRIDGE_NS || gTile === TILES.BRIDGE_EW || gTile === TILES.BRIDGE_NS) {
        // Render Overhead Bridges (ADR-0041, BL-156)
        const dir = renderer.getOverheadBridgeDirection(overTile, gTile, isRotated90or270);
        renderer.renderAngledBridgeSpan(ctx, dir, screen.x, screen.y, tileSize, theme, heightOffset);
      }
    }
  }
}

/**
 * Render elevated bridge span with support pillars anchored to the ground
 */
export function renderAngledBridgeSpan(renderer, ctx, direction, screenX, screenY, tileSize, theme, heightOffset) {
  ctx.save();
  const elevatedY = screenY - heightOffset;

  // 1. Directional drop shadow onto ground below (BL-13)
  // Elevated bridge deck at Z=1 casts angled shadow with umbra and penumbra
  const shadowOffsetX = Math.round(tileSize * 0.08);
  const shadowOffsetY = Math.round(heightOffset * 0.42);

  if (direction === 'NS') {
    // Soft ambient penumbra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(
      screenX + tileSize * 0.12 + shadowOffsetX - 2,
      screenY + shadowOffsetY - 2,
      tileSize * 0.76 + 4,
      tileSize + 4
    );
    // Core directional umbra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(
      screenX + tileSize * 0.12 + shadowOffsetX,
      screenY + shadowOffsetY,
      tileSize * 0.76,
      tileSize
    );
  } else {
    // Soft ambient penumbra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(
      screenX + shadowOffsetX - 2,
      screenY + tileSize * 0.12 + shadowOffsetY - 2,
      tileSize + 4,
      tileSize * 0.76 + 4
    );
    // Core directional umbra
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(
      screenX + shadowOffsetX,
      screenY + tileSize * 0.12 + shadowOffsetY,
      tileSize,
      tileSize * 0.76
    );
  }

  // 2. Vertical Support Piers & Vaulted Masonry Underpass Arch
  const pierColor = theme.bridgeGround || theme.wall || '#1e293b';
  ctx.fillStyle = pierColor;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1;
  const pillarW = Math.max(3, Math.round(tileSize * 0.14));
  const pillarH = heightOffset + Math.round(tileSize * 0.15);

  if (direction === 'NS') {
    const p1x = screenX + Math.round(tileSize * 0.12);
    const p2x = screenX + Math.round(tileSize * 0.74);
    const py = elevatedY + Math.round(tileSize * 0.85);

    // Support Piers
    ctx.fillRect(p1x, py, pillarW, pillarH);
    ctx.strokeRect(p1x, py, pillarW, pillarH);
    ctx.fillRect(p2x, py, pillarW, pillarH);
    ctx.strokeRect(p2x, py, pillarW, pillarH);

    // Horizontal masonry joints on piers
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    for (let j = 1; j < 3; j++) {
      const jy = py + (pillarH / 3) * j;
      ctx.beginPath();
      ctx.moveTo(p1x, jy); ctx.lineTo(p1x + pillarW, jy);
      ctx.moveTo(p2x, jy); ctx.lineTo(p2x + pillarW, jy);
      ctx.stroke();
    }

    // Vaulted Arch Tunnel Mouth between piers
    const archStartX = p1x + pillarW;
    const archEndX = p2x;
    const archW = archEndX - archStartX;
    if (archW > 4) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(archStartX, py + pillarH);
      ctx.lineTo(archStartX, py + pillarH * 0.35);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(archStartX + archW / 2, py - 4, archEndX, py + pillarH * 0.35);
      } else {
        ctx.lineTo(archStartX + archW / 2, py - 4);
        ctx.lineTo(archEndX, py + pillarH * 0.35);
      }
      ctx.lineTo(archEndX, py + pillarH);
      ctx.closePath();

      // Dark tunnel depth gradient
      if (typeof ctx.createLinearGradient === 'function') {
        const tunnelGrad = ctx.createLinearGradient(0, py - 6, 0, py + pillarH);
        tunnelGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
        tunnelGrad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
        ctx.fillStyle = tunnelGrad;
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      }
      ctx.fill();

      // Arch voussoir stones & keystone
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(archStartX, py + pillarH * 0.35);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(archStartX + archW / 2, py - 4, archEndX, py + pillarH * 0.35);
      } else {
        ctx.lineTo(archStartX + archW / 2, py - 4);
        ctx.lineTo(archEndX, py + pillarH * 0.35);
      }
      ctx.stroke();

      // Keystone at crown of arch
      const midX = archStartX + archW / 2;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(midX - 3.5, py);
      ctx.lineTo(midX + 3.5, py);
      ctx.lineTo(midX + 2, py + 6);
      ctx.lineTo(midX - 2, py + 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    const p1y = elevatedY + Math.round(tileSize * 0.12);
    const p2y = elevatedY + Math.round(tileSize * 0.74);
    const px = screenX + Math.round(tileSize * 0.85);

    // Support Piers
    ctx.fillRect(px, p1y, pillarW, pillarH);
    ctx.strokeRect(px, p1y, pillarW, pillarH);
    ctx.fillRect(px, p2y, pillarW, pillarH);
    ctx.strokeRect(px, p2y, pillarW, pillarH);

    // Horizontal masonry joints on piers
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    for (let j = 1; j < 3; j++) {
      const jy = p1y + (pillarH / 3) * j;
      ctx.beginPath();
      ctx.moveTo(px, jy); ctx.lineTo(px + pillarW, jy);
      ctx.moveTo(px, jy + (p2y - p1y)); ctx.lineTo(px + pillarW, jy + (p2y - p1y));
      ctx.stroke();
    }

    // Vaulted Arch Tunnel Mouth between piers for EW bridge
    const archStartY = p1y + pillarW;
    const archEndY = p2y;
    const archH = archEndY - archStartY;
    if (archH > 4) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px + pillarW, archStartY);
      ctx.lineTo(px, archStartY);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(px - 5, archStartY + archH / 2, px, archEndY);
      } else {
        ctx.lineTo(px - 5, archStartY + archH / 2);
        ctx.lineTo(px, archEndY);
      }
      ctx.lineTo(px + pillarW, archEndY);
      ctx.closePath();

      if (typeof ctx.createLinearGradient === 'function') {
        const tunnelGrad = ctx.createLinearGradient(px - 8, 0, px + pillarW, 0);
        tunnelGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
        tunnelGrad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
        ctx.fillStyle = tunnelGrad;
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      }
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, archStartY);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(px - 5, archStartY + archH / 2, px, archEndY);
      } else {
        ctx.lineTo(px - 5, archStartY + archH / 2);
        ctx.lineTo(px, archEndY);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Render bridge deck at elevated Y
  renderer.renderBridgeSpan(ctx, direction, screenX, elevatedY, tileSize, theme);

  ctx.restore();
}

/**
 * Determine directional orientation ('EW' or 'NS') of overhead bridge span (BL-156, ADR-0041)
 * @param {string} overTile
 * @param {string} gTile
 * @param {boolean} isRotated90or270
 * @returns {'EW'|'NS'}
 */
export function getOverheadBridgeDirection(renderer, overTile, gTile, isRotated90or270 = false) {
  let dir = 'EW';
  if (overTile === TILES.BRIDGE_NS || (!overTile && gTile === TILES.BRIDGE_EW)) {
    dir = 'NS';
  } else if (overTile === TILES.BRIDGE_EW || (!overTile && gTile === TILES.BRIDGE_NS)) {
    dir = 'EW';
  }
  if (isRotated90or270) {
    dir = dir === 'EW' ? 'NS' : 'EW';
  }
  return dir;
}

/**
 * Helper to determine if a tile code at (x, y) represents an elevated overhead surface (BL-146, BL-147)
 */
export function isElevatedSurface(renderer, level, x, y) {
  if (!level?.layers) return false;
  const overTile = level.layers.overhead?.[y]?.[x];
  const gTile = level.layers.ground?.[y]?.[x];
  return (
    overTile === TILES.PLATFORM || overTile === 'PL' ||
    overTile === TILES.WALL_WALK || overTile === 'WW' ||
    overTile === TILES.BRIDGE_EW || overTile === TILES.BRIDGE_NS ||
    renderer.isRampTile(overTile) ||
    gTile === TILES.BRIDGE_EW || gTile === TILES.BRIDGE_NS ||
    renderer.isRampTile(gTile)
  );
}

/**
 * Render elevated 2D platform or wall-top battlement in angled 2.5D mode (BL-147)
 */
export function renderAngledPlatformSpan(renderer, ctx, screenX, screenY, tileSize, theme, heightOffset, neighbors, isWallWalk) {
  ctx.save();
  const elevatedY = screenY - heightOffset;
  const shadowOffsetX = Math.round(tileSize * 0.08);
  const shadowOffsetY = Math.round(heightOffset * 0.42);

  // 1. Drop shadow onto ground below (only if not built on solid wall foundation)
  if (!isWallWalk) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(screenX + shadowOffsetX, screenY + shadowOffsetY, tileSize, tileSize);
  }

  // 2. Structural supports / Pillars or Masonry Corbel
  if (!isWallWalk) {
    ctx.fillStyle = theme.bridgeGround || '#1e293b';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 1;
    const pillarW = Math.max(3, Math.round(tileSize * 0.12));
    const pillarH = heightOffset + Math.round(tileSize * 0.15);

    if (!neighbors.west && !neighbors.south) {
      ctx.fillRect(screenX + 2, elevatedY + tileSize * 0.85, pillarW, pillarH);
      ctx.strokeRect(screenX + 2, elevatedY + tileSize * 0.85, pillarW, pillarH);
    }
    if (!neighbors.east && !neighbors.south) {
      ctx.fillRect(screenX + tileSize - pillarW - 2, elevatedY + tileSize * 0.85, pillarW, pillarH);
      ctx.strokeRect(screenX + tileSize - pillarW - 2, elevatedY + tileSize * 0.85, pillarW, pillarH);
    }
  } else {
    // Wall-top corbel rim
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(screenX, screenY - heightOffset + tileSize * 0.9, tileSize, Math.round(tileSize * 0.1));
  }

  // 3. Platform Deck Surface at elevated Y
  renderer.renderPlatformSpan(ctx, screenX, elevatedY, tileSize, theme, neighbors, isWallWalk);

  ctx.restore();
}

/**
 * Render platform or wall-walk deck surface with perimeter railings / battlements (BL-147)
 */
export function renderPlatformSpan(renderer, ctx, screenX, screenY, tileSize, theme, neighbors = {}, isWallWalk = false) {
  ctx.save();

  // Base Deck Surface
  const deckColor = isWallWalk
    ? (theme.wall || '#475569')
    : (theme.bridgeDeck || theme.floor || '#334155');
  ctx.fillStyle = deckColor;
  ctx.fillRect(screenX, screenY, tileSize, tileSize);

  // Architectural Texture: Flagstone pavers / ashlar masonry
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1;
  const half = Math.round(tileSize / 2);

  if (isWallWalk) {
    // Interlocking fortress flagstones with alternating stagger
    ctx.strokeRect(screenX + 1, screenY + 1, half - 1, half - 1);
    ctx.strokeRect(screenX + half, screenY + 1, tileSize - half - 1, half - 1);
    ctx.strokeRect(screenX + 1, screenY + half, half - 1, tileSize - half - 1);
    ctx.strokeRect(screenX + half, screenY + half, tileSize - half - 1, tileSize - half - 1);

    // Subtle masonry surface flecks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(screenX + 2, screenY + 2, tileSize - 4, tileSize - 4);
  } else {
    // Wood plank / boardwalk decking
    ctx.strokeRect(screenX + 1, screenY + 1, half - 1, half - 1);
    ctx.strokeRect(screenX + half, screenY + 1, half - 1, half - 1);
    ctx.strokeRect(screenX + 1, screenY + half, half - 1, half - 1);
    ctx.strokeRect(screenX + half, screenY + half, half - 1, half - 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(screenX + 2, screenY + 2, tileSize - 4, tileSize - 4);
  }

  // Perimeter Railings or Parapets (only on exposed edges where neighbor is open air)
  const railingColor = isWallWalk ? 'rgba(30, 41, 59, 0.95)' : (theme.bridgeRailing || '#f59e0b');
  const railThick = Math.max(2, Math.round(tileSize * 0.1));

  if (isWallWalk) {
    // CASTELLATED FORTRESS BATTLEMENTS (Merlons, Crenels, Coping Caps, Arrow Slits)
    const merlonCount = 3;
    const merlonWidth = tileSize / (merlonCount * 2 - 1);
    const merlonHeight = Math.max(3, Math.round(railThick * 1.5));

    const drawCrenellations = (edge) => {
      // Base parapet wall
      ctx.fillStyle = railingColor;
      if (edge === 'north') ctx.fillRect(screenX, screenY, tileSize, railThick);
      else if (edge === 'south') ctx.fillRect(screenX, screenY + tileSize - railThick, tileSize, railThick);
      else if (edge === 'west') ctx.fillRect(screenX, screenY, railThick, tileSize);
      else if (edge === 'east') ctx.fillRect(screenX + tileSize - railThick, screenY, railThick, tileSize);

      // Merlon teeth along the edge
      for (let m = 0; m < merlonCount; m++) {
        const mOffset = m * 2 * merlonWidth;
        let mx = screenX, my = screenY, mw = merlonWidth, mh = merlonHeight;

        if (edge === 'north') {
          mx = screenX + mOffset;
          my = screenY - 2;
          mw = merlonWidth;
          mh = merlonHeight;
        } else if (edge === 'south') {
          mx = screenX + mOffset;
          my = screenY + tileSize - railThick + 2;
          mw = merlonWidth;
          mh = merlonHeight;
        } else if (edge === 'west') {
          mx = screenX - 2;
          my = screenY + mOffset;
          mw = merlonHeight;
          mh = merlonWidth;
        } else if (edge === 'east') {
          mx = screenX + tileSize - railThick + 2;
          my = screenY + mOffset;
          mw = merlonHeight;
          mh = merlonWidth;
        }

        // Merlon body
        ctx.fillStyle = railingColor;
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(mx, my, mw, mh);

        // Stone Coping Cap (Highlight)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        if (edge === 'north' || edge === 'south') {
          ctx.fillRect(mx, my, mw, 1.2);
        } else {
          ctx.fillRect(mx, my, 1.2, mh);
        }

        // Center Merlon Arrow Slit
        if (m === 1) {
          ctx.fillStyle = '#0f172a';
          if (edge === 'north' || edge === 'south') {
            ctx.fillRect(mx + mw / 2 - 0.7, my + 1, 1.4, mh - 2);
          } else {
            ctx.fillRect(mx + 1, my + mh / 2 - 0.7, mw - 2, 1.4);
          }
        }
      }
    };

    if (!neighbors.north) drawCrenellations('north');
    if (!neighbors.south) drawCrenellations('south');
    if (!neighbors.west) drawCrenellations('west');
    if (!neighbors.east) drawCrenellations('east');

    // Corner bastion quoin stones
    ctx.fillStyle = '#94a3b8';
    const studSize = Math.max(3, Math.round(tileSize * 0.12));
    if (!neighbors.north && !neighbors.west) ctx.fillRect(screenX, screenY, studSize, studSize);
    if (!neighbors.north && !neighbors.east) ctx.fillRect(screenX + tileSize - studSize, screenY, studSize, studSize);
    if (!neighbors.south && !neighbors.west) ctx.fillRect(screenX, screenY + tileSize - studSize, studSize, studSize);
    if (!neighbors.south && !neighbors.east) ctx.fillRect(screenX + tileSize - studSize, screenY + tileSize - studSize, studSize, studSize);
  } else {
    // TIMBER / STONE PLATFORM BALUSTRADE
    ctx.fillStyle = railingColor;
    if (!neighbors.north) ctx.fillRect(screenX, screenY, tileSize, railThick);
    if (!neighbors.south) ctx.fillRect(screenX, screenY + tileSize - railThick, tileSize, railThick);
    if (!neighbors.west) ctx.fillRect(screenX, screenY, railThick, tileSize);
    if (!neighbors.east) ctx.fillRect(screenX + tileSize - railThick, screenY, railThick, tileSize);

    // Balustrade support studs
    ctx.fillStyle = '#ffffff';
    const studSize = Math.max(3, Math.round(tileSize * 0.1));
    if (!neighbors.north && !neighbors.west) ctx.fillRect(screenX, screenY, studSize, studSize);
    if (!neighbors.north && !neighbors.east) ctx.fillRect(screenX + tileSize - studSize, screenY, studSize, studSize);
    if (!neighbors.south && !neighbors.west) ctx.fillRect(screenX, screenY + tileSize - studSize, studSize, studSize);
    if (!neighbors.south && !neighbors.east) ctx.fillRect(screenX + tileSize - studSize, screenY + tileSize - studSize, studSize, studSize);
  }

  ctx.restore();
}

/**
 * Render Ramp in angled mode with incline slope and elevation drop shadow (BL-13)
 */
export function renderAngledRamp(renderer, ctx, rampTile, screenX, screenY, tileSize, theme, heightOffset) {
  ctx.save();

  // 1. Incline elevation shadow cast by rising ramp deck (BL-13)
  const shadowOffsetX = Math.round(tileSize * 0.08);
  const shadowOffsetY = Math.round(heightOffset * 0.35);

  if (typeof ctx.createLinearGradient === 'function') {
    let grad;
    if (rampTile === TILES.RAMP_N) {
      grad = ctx.createLinearGradient(screenX, screenY + tileSize, screenX, screenY);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    } else if (rampTile === TILES.RAMP_S) {
      grad = ctx.createLinearGradient(screenX, screenY, screenX, screenY + tileSize);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    } else if (rampTile === TILES.RAMP_E) {
      grad = ctx.createLinearGradient(screenX, screenY, screenX + tileSize, screenY);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    } else {
      grad = ctx.createLinearGradient(screenX + tileSize, screenY, screenX, screenY);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(screenX + shadowOffsetX, screenY + shadowOffsetY, tileSize, tileSize);
  }

  renderer.renderRamp(ctx, rampTile, screenX, screenY, tileSize, theme);

  // Side railing slope
  ctx.strokeStyle = theme.bridgeRailing || '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (rampTile === TILES.RAMP_N) {
    ctx.moveTo(screenX + tileSize * 0.1, screenY + tileSize);
    ctx.lineTo(screenX + tileSize * 0.1, screenY - heightOffset);
    ctx.moveTo(screenX + tileSize * 0.9, screenY + tileSize);
    ctx.lineTo(screenX + tileSize * 0.9, screenY - heightOffset);
  } else if (rampTile === TILES.RAMP_S) {
    ctx.moveTo(screenX + tileSize * 0.1, screenY);
    ctx.lineTo(screenX + tileSize * 0.1, screenY + tileSize - heightOffset);
    ctx.moveTo(screenX + tileSize * 0.9, screenY);
    ctx.lineTo(screenX + tileSize * 0.9, screenY + tileSize - heightOffset);
  }
  ctx.stroke();
  ctx.restore();
}
