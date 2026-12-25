/**
 * Casual Maze Game — Renderer Sub-module: blueprint-renderer
 * Extracted from js/engine/renderer.js (BL-131, ADR-0007).
 */

import { TILES, THEMES, ELEVATION, ENTITY_TYPES } from '../../core/constants.js';

/**
 * Distinct Architectural Blueprint Pipeline (Minimal Top-Down Technical Drafting Mode — BL-44)
 */
export function renderClassicPipeline(renderer, level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets = null) {
  const ctx = renderer.ctx;
  const blueprintTheme = THEMES.blueprint || theme;

  // 1. Technical blueprint background with precision drafting sub-grid and CAD markings
  renderer.renderBlueprintBackdrop(ctx, level, bounds, camera, blueprintTheme, tileSize);

  // 2. Blueprint ground corridors & technical wall drafting with 45° crosshatching
  renderer.renderBlueprintGroundLayer(ctx, level, bounds, camera, blueprintTheme, tileSize, revealedSecrets);

  // 3. Spawns, Exits, and Mechanisms
  if (level.spawn) renderer.renderSpawnEntrance(ctx, level, camera, blueprintTheme, fog);
  if (level.exit) renderer.renderExit(ctx, level, camera, blueprintTheme, fog);

  renderer.renderEntities(ctx, entities, ELEVATION.GROUND, camera, fog);
  renderer.renderBlueprintOverheadLayer(ctx, level, bounds, camera, blueprintTheme, tileSize);
  renderer.renderEntities(ctx, entities, ELEVATION.OVERHEAD, camera, fog);

  const playerScreen = camera.worldToScreen(player.worldX, player.worldY, true);
  if (player.hasTorch && player.hasTorch()) {
    ctx.save();
    const pulse = Math.sin(renderer.exitPulseTimer * 1.5) * 0.1 + 0.9;
    const torchRadius = tileSize * 1.5 * pulse;
    const grad = ctx.createRadialGradient(playerScreen.x, playerScreen.y, tileSize * 0.15, playerScreen.x, playerScreen.y, torchRadius);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.12)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(playerScreen.x, playerScreen.y, torchRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const angle = camera ? camera.getDiscreteRotation() : 0;
  player.render(ctx, playerScreen.x, playerScreen.y, tileSize, renderer.perspective, angle);
  renderer.renderPlayerHighContrastHalo(ctx, playerScreen.x, playerScreen.y, tileSize);

  if (level.config.fogOfWar && fog) {
    renderer.renderFogOfWar(ctx, fog, bounds, camera, blueprintTheme, player, entities, level);
  }
}

/**
 * Technical Blueprint Drafting Backdrop
 */
export function renderBlueprintBackdrop(renderer, ctx, level, bounds, camera, theme, tileSize) {
  ctx.save();
  ctx.fillStyle = theme.bg || '#0a192f';
  ctx.fillRect(0, 0, renderer.canvas.width, renderer.canvas.height);

  // Precision drafting sub-grid
  const subGrid = Math.max(8, tileSize / 4);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 0.5;
  if (ctx.beginPath && ctx.moveTo && ctx.lineTo) {
    ctx.beginPath();
    for (let x = 0; x <= renderer.canvas.width; x += subGrid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, renderer.canvas.height);
    }
    for (let y = 0; y <= renderer.canvas.height; y += subGrid) {
      ctx.moveTo(0, y);
      ctx.lineTo(renderer.canvas.width, y);
    }
    if (ctx.stroke) ctx.stroke();
  }

  // Blueprint schematic header
  if (ctx.fillText) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText('ARCHITECTURAL CAD BLUEPRINT // TOP-DOWN SCHEMATIC', 14, 20);
  }
  ctx.restore();
}

/**
 * Technical Blueprint Ground Layer with 45° crosshatch solid walls and schematic doorways
 */
export function renderBlueprintGroundLayer(renderer, ctx, level, bounds, camera, theme, tileSize, revealedSecrets) {
  const ground = level.layers.ground;
  const isSecretRevealed = (x, y) => revealedSecrets && (
    (typeof revealedSecrets.has === 'function' && revealedSecrets.has(`${x},${y}`)) ||
    (Array.isArray(revealedSecrets) && revealedSecrets.includes(`${x},${y}`))
  );

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      const tile = ground[y]?.[x];
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

      if (tile === TILES.WALL || tile === TILES.SECRET_WALL) {
        const isSecret = tile === TILES.SECRET_WALL;
        const revealed = isSecret && isSecretRevealed(x, y);

        if (isSecret && revealed) {
          // Revealed Secret Passage: open dashed doorway
          ctx.fillStyle = '#0f2744';
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          if (ctx.setLineDash) ctx.setLineDash([3, 3]);
          if (ctx.strokeRect) ctx.strokeRect(screen.x + 2, screen.y + 2, tileSize - 4, tileSize - 4);
          if (ctx.setLineDash) ctx.setLineDash([]);

          if (ctx.fillText) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.font = `${Math.round(tileSize * 0.42)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✨', screen.x + tileSize / 2, screen.y + tileSize / 2);
          }
        } else {
          // Solid Masonry Wall with 45-degree Engineering Hatching
          ctx.fillStyle = '#0f223a';
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);

          ctx.save();
          if (ctx.beginPath && ctx.rect && ctx.clip) {
            ctx.beginPath();
            ctx.rect(screen.x, screen.y, tileSize, tileSize);
            ctx.clip();
          }

          ctx.strokeStyle = isSecret ? 'rgba(56, 189, 248, 0.32)' : 'rgba(56, 189, 248, 0.2)';
          ctx.lineWidth = 1;
          const step = Math.max(6, tileSize / 4);
          if (ctx.beginPath && ctx.moveTo && ctx.lineTo) {
            ctx.beginPath();
            for (let offset = -tileSize; offset <= tileSize * 2; offset += step) {
              ctx.moveTo(screen.x + offset, screen.y);
              ctx.lineTo(screen.x + offset + tileSize, screen.y + tileSize);
            }
            if (ctx.stroke) ctx.stroke();

            // Subtle telltale fracture on unrevealed secret wall
            if (isSecret) {
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(screen.x + tileSize * 0.42, screen.y + tileSize * 0.2);
              ctx.lineTo(screen.x + tileSize * 0.54, screen.y + tileSize * 0.52);
              ctx.lineTo(screen.x + tileSize * 0.45, screen.y + tileSize * 0.82);
              if (ctx.stroke) ctx.stroke();
            }
          }

          ctx.restore();

          // Crisp drafting outer line
          ctx.strokeStyle = isSecret ? 'rgba(56, 189, 248, 0.85)' : '#38bdf8';
          ctx.lineWidth = 1.2;
          if (ctx.strokeRect) ctx.strokeRect(screen.x, screen.y, tileSize, tileSize);
        }
      } else {
        // Corridor floor cell
        ctx.fillStyle = ((x + y) % 2 === 0) ? '#0a1d35' : '#08172c';
        ctx.fillRect(screen.x, screen.y, tileSize, tileSize);

        // Sub-grid outline
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 0.5;
        if (ctx.strokeRect) ctx.strokeRect(screen.x, screen.y, tileSize, tileSize);

        // Center coordinate tick mark '+'
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        const cx = screen.x + tileSize / 2;
        const cy = screen.y + tileSize / 2;
        const tick = Math.min(3, tileSize * 0.1);
        if (ctx.beginPath && ctx.moveTo && ctx.lineTo) {
          ctx.beginPath();
          ctx.moveTo(cx - tick, cy);
          ctx.lineTo(cx + tick, cy);
          ctx.moveTo(cx, cy - tick);
          ctx.lineTo(cx, cy + tick);
          if (ctx.stroke) ctx.stroke();
        }

        // Bridge underpass in blueprint mode
        if (tile === TILES.BRIDGE_EW || tile === TILES.BRIDGE_NS) {
          const angle = camera ? camera.getDiscreteRotation() : 0;
          const isRotated90or270 = angle === 90 || angle === 270;
          const isHoriz = (tile === TILES.BRIDGE_EW) ? !isRotated90or270 : isRotated90or270;

          ctx.fillStyle = '#061324';
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1;
          if (ctx.setLineDash) ctx.setLineDash([3, 2]);
          if (ctx.beginPath && ctx.moveTo && ctx.lineTo) {
            ctx.beginPath();
            if (isHoriz) {
              ctx.moveTo(screen.x, screen.y + tileSize * 0.2);
              ctx.lineTo(screen.x + tileSize, screen.y + tileSize * 0.2);
              ctx.moveTo(screen.x, screen.y + tileSize * 0.8);
              ctx.lineTo(screen.x + tileSize, screen.y + tileSize * 0.8);
            } else {
              ctx.moveTo(screen.x + tileSize * 0.2, screen.y);
              ctx.lineTo(screen.x + tileSize * 0.2, screen.y + tileSize);
              ctx.moveTo(screen.x + tileSize * 0.8, screen.y);
              ctx.lineTo(screen.x + tileSize * 0.8, screen.y + tileSize);
            }
            if (ctx.stroke) ctx.stroke();
          }
          if (ctx.setLineDash) ctx.setLineDash([]);
        }
      }
    }
  }
}

/**
 * Blueprint Overhead Layer (Bridges & Ramps)
 */
export function renderBlueprintOverheadLayer(renderer, ctx, level, bounds, camera, theme, tileSize) {
  const overhead = level.layers.overhead;
  const ground = level.layers.ground;
  if (!overhead && !ground) return;

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      const tile = overhead?.[y]?.[x] || ground?.[y]?.[x];
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

      if (tile === TILES.BRIDGE_EW || tile === TILES.BRIDGE_NS || tile === TILES.PLATFORM || tile === 'PL' || tile === TILES.WALL_WALK || tile === 'WW') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(screen.x + 2, screen.y + 2, tileSize - 4, tileSize - 4);

        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.5;
        if (ctx.strokeRect) ctx.strokeRect(screen.x + 2, screen.y + 2, tileSize - 4, tileSize - 4);

        if (ctx.fillText) {
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('L1', screen.x + tileSize / 2, screen.y + tileSize / 2);
        }
      } else if (renderer.isRampTile(tile)) {
        renderer.renderRamp(ctx, tile, screen.x, screen.y, tileSize, theme, camera);
      }
    }
  }
}

/**
 * Render Ground Layer (Floors, Walls, Bridge Underpasses)
 */
export function renderGroundLayer(renderer, ctx, level, bounds, camera, theme) {
  const ground = level.layers.ground;
  const tileSize = camera.tileSize;
  const themeKey = theme?.id || level.config?.theme || 'dungeon';
  const seed = (level.id ? String(level.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42);

  for (let y = bounds.startRow; y <= bounds.endRow; y++) {
    for (let x = bounds.startCol; x <= bounds.endCol; x++) {
      const tile = ground[y]?.[x];
      const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

      if (tile === TILES.WALL) {
        const wallImg = renderer.getWallAssetImage(themeKey, x, y, seed);
        if (wallImg) {
          ctx.drawImage(wallImg, screen.x, screen.y, tileSize, tileSize);
        } else {
          // Base wall block
          ctx.fillStyle = theme.wall;
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);

          // Top 3D cap / bevel highlight
          ctx.fillStyle = theme.wallTop;
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize * 0.22);

          // Thematic middle detail line / masonry brick pattern
          ctx.fillStyle = theme.wallDetail || 'rgba(0, 0, 0, 0.2)';
          ctx.fillRect(screen.x + tileSize * 0.1, screen.y + tileSize * 0.58, tileSize * 0.8, 1.5);
          ctx.fillRect(screen.x + tileSize * 0.5, screen.y + tileSize * 0.22, 1.5, tileSize * 0.36);

          // Dark outer edge stroke
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(screen.x, screen.y, tileSize, tileSize);
        }
      } else {
        // Multi-variant SVG floor asset selection (BL-178, ADR-0052)
        const floorImg = renderer.getFloorAssetImage(themeKey, x, y, seed);

        if (floorImg) {
          ctx.drawImage(floorImg, screen.x, screen.y, tileSize, tileSize);
        } else {
          // Floor tile (checkerboard subtle tint)
          const isAlt = (x + y) % 2 === 0;
          ctx.fillStyle = isAlt ? theme.floorAlt : theme.floor;
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);
        }

        // Apply procedural floor micro-textures and masonry variety (BL-178)
        renderer.renderProceduralFloorDetails(ctx, x, y, screen.x, screen.y, tileSize, themeKey, seed);

        // Floor grid outline
        ctx.strokeStyle = theme.floorGrid || 'rgba(255, 255, 255, 0.02)';
        ctx.lineWidth = 1;
        ctx.strokeRect(screen.x, screen.y, tileSize, tileSize);

        // Bridge underpass tunnel styling on ground layer
        if (tile === TILES.BRIDGE_EW || tile === TILES.BRIDGE_NS) {
          const angle = camera ? camera.getDiscreteRotation() : 0;
          const isRotated90or270 = angle === 90 || angle === 270;
          const isHorizUnderpass = (tile === TILES.BRIDGE_EW) ? !isRotated90or270 : isRotated90or270;
          ctx.fillStyle = theme.bridgeGround;

          if (isHorizUnderpass) {
            ctx.fillRect(screen.x, screen.y + tileSize * 0.12, tileSize, tileSize * 0.76);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.fillRect(screen.x, screen.y + tileSize * 0.12, tileSize, tileSize * 0.1);
            ctx.fillRect(screen.x, screen.y + tileSize * 0.78, tileSize, tileSize * 0.1);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.fillRect(screen.x + tileSize * 0.15, screen.y + tileSize * 0.48, tileSize * 0.7, 2);
          } else {
            ctx.fillRect(screen.x + tileSize * 0.12, screen.y, tileSize * 0.76, tileSize);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.fillRect(screen.x + tileSize * 0.12, screen.y, tileSize * 0.1, tileSize);
            ctx.fillRect(screen.x + tileSize * 0.78, screen.y, tileSize * 0.1, tileSize);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.fillRect(screen.x + tileSize * 0.48, screen.y + tileSize * 0.15, 2, tileSize * 0.7);
          }
        }
      }
    }
  }
}

/**
 * Render Overhead Layer (Elevated bridges and ramps)
 */
export function renderOverheadLayer(renderer, ctx, level, bounds, camera, theme) {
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

      // Render Ramps (checks ground and overhead) (BL-146)
      const rampTile = renderer.isRampTile(overTile) ? overTile : (renderer.isRampTile(gTile) ? gTile : null);
      if (rampTile) {
        const screenRamp = renderer.getScreenRampTile(rampTile, angle);
        renderer.renderRamp(ctx, screenRamp, screen.x, screen.y, tileSize, theme);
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
        renderer.renderPlatformSpan(ctx, screen.x, screen.y, tileSize, theme, neighbors, isWallWalk);
      } else if (overTile === TILES.BRIDGE_EW || overTile === TILES.BRIDGE_NS || gTile === TILES.BRIDGE_EW || gTile === TILES.BRIDGE_NS) {
        // Render Overhead Bridge (ADR-0041, BL-156)
        const dir = renderer.getOverheadBridgeDirection(overTile, gTile, isRotated90or270);
        renderer.renderBridgeSpan(ctx, dir, screen.x, screen.y, tileSize, theme);
      }
    }
  }
}

/**
 * Render bridge walkway with drop shadow and wooden/metal planks & railings
 */
export function renderBridgeSpan(renderer, ctx, direction, screenX, screenY, tileSize, theme) {
  ctx.save();

  // 1. Drop shadow onto ground below (BL-13)
  const shadowOffsetX = 4;
  const shadowOffsetY = 4;
  if (direction === 'NS') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(screenX + tileSize * 0.12 + shadowOffsetX - 2, screenY + shadowOffsetY - 2, tileSize * 0.76 + 4, tileSize + 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(screenX + tileSize * 0.12 + shadowOffsetX, screenY + shadowOffsetY, tileSize * 0.76, tileSize);
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(screenX + shadowOffsetX - 2, screenY + tileSize * 0.12 + shadowOffsetY - 2, tileSize + 4, tileSize * 0.76 + 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(screenX + shadowOffsetX, screenY + tileSize * 0.12 + shadowOffsetY, tileSize, tileSize * 0.76);
  }

  // Check for vector SVG bridge asset
  const themeKey = theme?.id || 'dungeon';
  const dirLower = direction.toLowerCase();
  const bridgeImg = renderer.getAssetImage(`tile_bridge_${themeKey}_${dirLower}`) || renderer.getAssetImage(`tile_bridge_generic_${dirLower}`);
  if (bridgeImg) {
    ctx.drawImage(bridgeImg, screenX, screenY, tileSize, tileSize);
    ctx.restore();
    return;
  }

  // 2. Bridge Deck
  ctx.fillStyle = theme.bridgeOverhead;
  if (direction === 'NS') {
    ctx.fillRect(screenX + tileSize * 0.12, screenY, tileSize * 0.76, tileSize);

    // Wooden / stone planks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const py = screenY + (tileSize / 5) * i;
      ctx.beginPath();
      ctx.moveTo(screenX + tileSize * 0.12, py);
      ctx.lineTo(screenX + tileSize * 0.88, py);
      ctx.stroke();
    }

    // Dual Railings (West and East edges)
    ctx.fillStyle = theme.bridgeRailing;
    ctx.fillRect(screenX + tileSize * 0.10, screenY, tileSize * 0.08, tileSize);
    ctx.fillRect(screenX + tileSize * 0.82, screenY, tileSize * 0.08, tileSize);

    // Support post studs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(screenX + tileSize * 0.11, screenY + tileSize * 0.1, tileSize * 0.06, tileSize * 0.15);
    ctx.fillRect(screenX + tileSize * 0.83, screenY + tileSize * 0.1, tileSize * 0.06, tileSize * 0.15);
    ctx.fillRect(screenX + tileSize * 0.11, screenY + tileSize * 0.75, tileSize * 0.06, tileSize * 0.15);
    ctx.fillRect(screenX + tileSize * 0.83, screenY + tileSize * 0.75, tileSize * 0.06, tileSize * 0.15);
  } else {
    ctx.fillRect(screenX, screenY + tileSize * 0.12, tileSize, tileSize * 0.76);

    // Wooden / stone planks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const px = screenX + (tileSize / 5) * i;
      ctx.beginPath();
      ctx.moveTo(px, screenY + tileSize * 0.12);
      ctx.lineTo(px, screenY + tileSize * 0.88);
      ctx.stroke();
    }

    // Dual Railings (North and South edges)
    ctx.fillStyle = theme.bridgeRailing;
    ctx.fillRect(screenX, screenY + tileSize * 0.10, tileSize, tileSize * 0.08);
    ctx.fillRect(screenX, screenY + tileSize * 0.82, tileSize, tileSize * 0.08);

    // Support post studs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(screenX + tileSize * 0.1, screenY + tileSize * 0.11, tileSize * 0.15, tileSize * 0.06);
    ctx.fillRect(screenX + tileSize * 0.1, screenY + tileSize * 0.83, tileSize * 0.15, tileSize * 0.06);
    ctx.fillRect(screenX + tileSize * 0.75, screenY + tileSize * 0.11, tileSize * 0.15, tileSize * 0.06);
    ctx.fillRect(screenX + tileSize * 0.75, screenY + tileSize * 0.83, tileSize * 0.15, tileSize * 0.06);
  }

  ctx.restore();
}

/**
 * Render Ramp with directional slope steps & glowing arrow
 */
export function renderRamp(renderer, ctx, rampTile, screenX, screenY, tileSize, theme) {
  ctx.save();

  const dirMap = {
    [TILES.RAMP_N]: 'north',
    [TILES.RAMP_S]: 'south',
    [TILES.RAMP_E]: 'east',
    [TILES.RAMP_W]: 'west',
  };
  const dir = dirMap[rampTile] || 'north';
  const themeKey = theme?.id || 'dungeon';
  const rampImg = renderer.getAssetImage(`tile_ramp_${themeKey}_${dir}`) || renderer.getAssetImage(`tile_ramp_${dir}`);
  if (rampImg) {
    ctx.drawImage(rampImg, screenX, screenY, tileSize, tileSize);
    ctx.restore();
    return;
  }

  // Seamless Architectural Stone Masonry Incline (BL-47)
  ctx.fillStyle = theme.ramp || '#334155';
  ctx.fillRect(screenX, screenY, tileSize, tileSize);

  const isNorth = rampTile === TILES.RAMP_N;
  const isSouth = rampTile === TILES.RAMP_S;
  const isEast = rampTile === TILES.RAMP_E;
  const isWest = rampTile === TILES.RAMP_W;
  const isVertical = isNorth || isSouth;

  // 1. Four graduated masonry stone tread slabs rising toward elevated bridge
  const numSteps = 4;
  const stepSize = tileSize / numSteps;

  for (let i = 0; i < numSteps; i++) {
    // Step index from 0 (lowest) to 3 (highest)
    let stepLevel = i;
    if (isNorth) stepLevel = (numSteps - 1) - i; // North is top: higher as Y decreases
    else if (isSouth) stepLevel = i;             // South is bottom: higher as Y increases
    else if (isEast) stepLevel = i;              // East is right: higher as X increases
    else if (isWest) stepLevel = (numSteps - 1) - i;

    // Tread color lightens progressively as elevation ascends toward bridge deck
    const elevationAlpha = 0.08 + stepLevel * 0.09;
    ctx.fillStyle = `rgba(255, 255, 255, ${elevationAlpha})`;

    if (isVertical) {
      const sy = screenY + i * stepSize;
      ctx.fillRect(screenX + tileSize * 0.12, sy, tileSize * 0.76, stepSize);

      // Riser shadow & highlight bevel
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(screenX + tileSize * 0.12, sy + stepSize);
      ctx.lineTo(screenX + tileSize * 0.88, sy + stepSize);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.moveTo(screenX + tileSize * 0.12, sy);
      ctx.lineTo(screenX + tileSize * 0.88, sy);
      ctx.stroke();
    } else {
      const sx = screenX + i * stepSize;
      ctx.fillRect(sx, screenY + tileSize * 0.12, stepSize, tileSize * 0.76);

      // Riser shadow & highlight bevel
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + stepSize, screenY + tileSize * 0.12);
      ctx.lineTo(sx + stepSize, screenY + tileSize * 0.88);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.moveTo(sx, screenY + tileSize * 0.12);
      ctx.lineTo(sx, screenY + tileSize * 0.88);
      ctx.stroke();
    }
  }

  // 2. Dual Side Masonry Curbs (Aligns seamlessly with bridge railings)
  const curbColor = theme.bridgeRailing || '#64748b';
  ctx.fillStyle = curbColor;
  if (isVertical) {
    ctx.fillRect(screenX + tileSize * 0.08, screenY, tileSize * 0.06, tileSize);
    ctx.fillRect(screenX + tileSize * 0.86, screenY, tileSize * 0.06, tileSize);
  } else {
    ctx.fillRect(screenX, screenY + tileSize * 0.08, tileSize, tileSize * 0.06);
    ctx.fillRect(screenX, screenY + tileSize * 0.86, tileSize, tileSize * 0.06);
  }

  // 3. Central Ascending Energy Glyphs / Chevron Studs (BL-147, ADR-0043)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const cx = screenX + tileSize / 2;
  const cy = screenY + tileSize / 2;
  const arrowS = tileSize * 0.15;
  if (isNorth) {
    ctx.moveTo(cx - arrowS, cy + arrowS * 0.6);
    ctx.lineTo(cx, cy - arrowS * 0.6);
    ctx.lineTo(cx + arrowS, cy + arrowS * 0.6);
  } else if (isSouth) {
    ctx.moveTo(cx - arrowS, cy - arrowS * 0.6);
    ctx.lineTo(cx, cy + arrowS * 0.6);
    ctx.lineTo(cx + arrowS, cy - arrowS * 0.6);
  } else if (isEast) {
    ctx.moveTo(cx - arrowS * 0.6, cy - arrowS);
    ctx.lineTo(cx + arrowS * 0.6, cy);
    ctx.lineTo(cx - arrowS * 0.6, cy + arrowS);
  } else if (isWest) {
    ctx.moveTo(cx + arrowS * 0.6, cy - arrowS);
    ctx.lineTo(cx - arrowS * 0.6, cy);
    ctx.lineTo(cx + arrowS * 0.6, cy + arrowS);
  }
  ctx.stroke();

  ctx.restore();
}

/**
 * Render entities for a specific elevation layer
 */
export function renderEntities(renderer, ctx, entities, elevation, camera, fog) {
  const tileSize = camera.tileSize;

  for (const entity of entities) {
    if ((entity.elevation ?? 0) !== elevation) continue;

    // Check fog visibility: dynamic entities are hidden unless active line of sight (VISIBLE = 2)
    if (fog) {
      let isEntityVisible = fog.isVisible(Math.round(entity.x), Math.round(entity.y));
      if (!isEntityVisible && entity.type === ENTITY_TYPES.WALL_DECOR) {
        const fx = entity.facing === 'east' ? 1 : (entity.facing === 'west' ? -1 : 0);
        const fy = entity.facing === 'south' ? 1 : (entity.facing === 'north' ? -1 : 0);
        const adjX = Math.round(entity.x) + fx;
        const adjY = Math.round(entity.y) + fy;
        if (fog.isVisible(adjX, adjY) || fog.isExplored(adjX, adjY)) {
          isEntityVisible = true;
        }
      }
      if (!isEntityVisible) continue;
    }

    const isContinuous = entity.worldX !== undefined && entity.worldY !== undefined;
    const screen = isContinuous
      ? camera.worldToScreen(entity.worldX, entity.worldY, true)
      : (camera.tileToScreen ? camera.tileToScreen(entity.x, entity.y) : camera.worldToScreen(entity.x * tileSize, entity.y * tileSize, true));
    entity.render(ctx, screen.x, screen.y, tileSize, renderer.perspective);
  }
}
