/**
 * 2D Canvas Game Renderer (Orchestrator)
 * Multi-layer rendering pipeline modularized under js/engine/render/ (BL-131, ADR-0007).
 */

import { TILES, THEMES, ELEVATION, FOG_STATE, ENTITY_TYPES } from '../core/constants.js';
import { assetLoader } from '../core/asset-loader.js';
import { StorageManager } from '../core/storage.js';
import { globalEvents } from '../core/events.js';
import { BiomeSurfaceShaders } from './biome-surface-shaders.js';
import { WeatherParticleSystem } from './render/weather-particles.js';
import {
  renderClassicPipeline,
  renderBlueprintBackdrop,
  renderBlueprintGroundLayer,
  renderBlueprintOverheadLayer,
  renderGroundLayer,
  renderOverheadLayer,
  renderBridgeSpan,
  renderRamp,
  renderEntities,
} from './render/blueprint-renderer.js';
import {
  getScreenRampTile,
  renderAngledOverheadLayer,
  renderAngledBridgeSpan,
  getOverheadBridgeDirection,
  isElevatedSurface,
  renderAngledPlatformSpan,
  renderPlatformSpan,
  renderAngledRamp,
} from './render/elevation-renderer.js';
import {
  detectAdjacentWall,
  renderWallIntegratedPortals,
  renderWallEntranceDoorway,
  renderWallExitDoorway,
} from './render/wall-portal-renderer.js';
import {
  renderSpawnEntrance,
  renderWallAdjacentEntranceFloor,
  renderFreestandingSpiralStairs,
  renderExit,
  renderWallAdjacentExitFloor,
  renderFreestandingExitStairs,
  renderExitStairs,
  renderExitArchway,
  renderExitPortal,
} from './render/stairwell-portal-renderer.js';
import {
  renderFogOfWar,
  renderFogLightingGradients,
  spawnParticles,
  spawnShockwave,
  spawnFloatingText,
  updateEffects,
  updateAmbientParticles,
  createAmbientParticle,
  renderWorldEffects,
  renderClickTarget,
} from './render/lighting-effects-renderer.js';
import {
  renderThematicBackdrop,
  renderThematicPerimeterDecorTile,
  renderThematicPerimeterDecor,
  getDecorHash,
  renderWallTorchSconce,
  renderDungeonSkeleton,
  renderIronChains,
  renderCobweb,
  renderJungleVines,
  renderFernPatch,
  renderTempleArch,
  renderTempleGlyph,
  renderCrystalGeode,
  renderStalactite,
  renderMagmaFissure,
  renderAstrolabeRings,
  renderIcicles,
} from './render/perimeter-decor-renderer.js';

export class GameRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.perspective = 'angled'; // 'angled' | 'topdown'
    this.particles = [];
    this.ambientParticles = [];
    this.maxAmbientParticles = 35;
    this.floatingTexts = [];
    this.shockwaves = [];
    this.exitPulseTimer = 0;

    // Atmospheric weather particle overlay (BL-172)
    let weatherEnabled = true;
    try {
      weatherEnabled = StorageManager.getSetting('weatherParticles', true) !== false;
    } catch (_) {
      weatherEnabled = true;
    }
    this.weather = new WeatherParticleSystem({ enabled: weatherEnabled });
    this._unsubWeather = globalEvents.on('weather:toggled', ({ enabled } = {}) => {
      this.weather.setEnabled(enabled !== false);
    });
  }

  /**
   * Helper to check if high contrast accessibility mode is enabled (BL-26, BL-66)
   * @returns {boolean}
   */
  isHighContrast() {
    try {
      if (typeof document !== 'undefined' && document.body?.classList?.contains('high-contrast-mode')) {
        return true;
      }
      return StorageManager.getSetting('high_contrast', false) === true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Render high-visibility neon outline around player in high contrast mode (BL-66)
   */
  renderPlayerHighContrastHalo(ctx, screenX, screenY, tileSize) {
    if (!this.isHighContrast() || typeof ctx?.beginPath !== 'function') return;
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (typeof ctx.arc === 'function') ctx.arc(screenX, screenY, tileSize * 0.46, 0, Math.PI * 2);
    if (typeof ctx.stroke === 'function') ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.arc === 'function') ctx.arc(screenX, screenY, tileSize * 0.52, 0, Math.PI * 2);
    if (typeof ctx.stroke === 'function') ctx.stroke();
    ctx.restore();
  }

  /**
   * Helper to retrieve cached vector asset image from AssetLoader
   * @param {string} idOrPath
   * @returns {HTMLImageElement|null}
   */
  getAssetImage(idOrPath) {
    return assetLoader.getImage(idOrPath);
  }

  /**
   * Helper to resolve multi-variant floor asset image based on deterministic spatial hash (BL-178, ADR-0052)
   * @param {string} themeKey
   * @param {number} x
   * @param {number} y
   * @param {number} seed
   * @returns {HTMLImageElement|null}
   */
  getFloorAssetImage(themeKey, x, y, seed = 42) {
    const themeAliases = {
      lava: 'magma',
      snow: 'glacial',
      sunset: 'temple',
      emerald: 'jungle',
      sanctuary: 'dungeon',
    };
    const baseKey = themeAliases[themeKey] || themeKey;
    const h = BiomeSurfaceShaders.getDecorHash(x, y, seed + 101);

    // BL-189: Visual noise attenuation — keep carved floor variants sparse (~4% total)
    // so corridors are clean, serene, and never overbearing or confusing.
    let candidate = null;
    if (h > 0.96) {
      candidate = this.getAssetImage(`tile_floor_${baseKey}_runic`);
    } else if (h > 0.88) {
      candidate = this.getAssetImage(`tile_floor_${baseKey}_cracked`);
    }

    return candidate ||
      this.getAssetImage(`tile_floor_${baseKey}`) ||
      this.getAssetImage(`tile_floor_${themeKey}`) ||
      this.getAssetImage('tile_floor_generic');
  }

  /**
   * Helper to resolve multi-variant wall asset image based on deterministic spatial hash (BL-178, ADR-0052, BL-189)
   * @param {string} themeKey
   * @param {number} x
   * @param {number} y
   * @param {number} seed
   * @returns {HTMLImageElement|null}
   */
  getWallAssetImage(themeKey, x, y, seed = 42) {
    const themeAliases = {
      lava: 'magma',
      snow: 'glacial',
      sunset: 'temple',
      emerald: 'jungle',
      sanctuary: 'dungeon',
    };
    const baseKey = themeAliases[themeKey] || themeKey;
    const h = BiomeSurfaceShaders.getDecorHash(x, y, seed + 307);

    // BL-189: Sconces and grates are sparse accents (~6% torches, ~4% grates)
    let candidate = null;
    if (h > 0.94) {
      candidate = this.getAssetImage(`tile_wall_${baseKey}_torch`);
    } else if (h > 0.90) {
      candidate = this.getAssetImage(`tile_wall_${baseKey}_grate`);
    } else if (h > 0.84 && baseKey === 'jungle') {
      candidate = this.getAssetImage('tile_wall_overgrowth');
    }

    return candidate ||
      this.getAssetImage(`tile_wall_${baseKey}`) ||
      this.getAssetImage(`tile_wall_${themeKey}`) ||
      this.getAssetImage('tile_wall_dungeon');
  }

  /**
   * Switch perspective mode ('angled' | 'topdown')
   * @param {'angled'|'topdown'} mode
   */
  setPerspective(mode) {
    if (mode === 'angled' || mode === 'topdown') {
      this.perspective = mode;
    }
  }

  /**
   * Main render method
   * @param {object} level
   * @param {Player} player
   * @param {Array<Key|Door|Lever|Teleporter|TimedHazard|Patroller|PuzzleGate>} entities
   * @param {Camera} camera
   * @param {FogOfWar} fog
   * @param {number} dt
   * @param {{ x: number, y: number, time: number }|null} [clickTarget=null]
   * @param {Set<string>|Array<string>} [revealedSecrets=null]
   */
  render(level, player, entities, camera, fog, dt = 0, clickTarget = null, revealedSecrets = null) {
    const ctx = this.ctx;
    const tileSize = camera.tileSize;
    const { width: mazeW, height: mazeH } = level.dimensions;
    const theme = THEMES[level.config.theme] || THEMES.dungeon;
    if (!this.perspective) {
      this.perspective = level.config.viewPerspective || 'angled';
    }

    this.exitPulseTimer += dt * 3;
    this.updateEffects(dt, level, camera);

    // 1. Clear background
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Viewport bounds (performance budget optimization: only iterate visible tiles)
    const bounds = camera.getViewportBounds(mazeW, mazeH, 2);

    // Apply smooth unified canvas rotation during camera rotation transition
    const isRotating = camera && typeof camera.isRotating === 'function' && camera.isRotating();
    if (isRotating) {
      let deltaDeg = (camera.rotation - camera.targetRotation) % 360;
      if (deltaDeg > 180) deltaDeg -= 360;
      if (deltaDeg < -180) deltaDeg += 360;
      const deltaRad = (deltaDeg * Math.PI) / 180;

      ctx.save();
      ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
      ctx.rotate(-deltaRad);
      ctx.translate(-this.canvas.width / 2, -this.canvas.height / 2);
    }

    if (this.perspective === 'angled') {
      this.renderAngledPipeline(level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets);
    } else {
      this.renderClassicPipeline(level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets);
    }

    // Render Destination Click Ring
    if (clickTarget && clickTarget.time) {
      this.renderClickTarget(ctx, camera, clickTarget, tileSize);
    }

    // Render Particle Effects, Shockwaves, and In-World Floating Text
    this.renderWorldEffects(ctx, camera);

    // Atmospheric weather overlay (BL-172; suppressed in topdown & prefers-reduced-motion)
    if (this.weather) {
      this.weather.setTheme(level.config?.theme || 'dungeon');
      this.weather.update(dt, this.canvas.width, this.canvas.height, this.perspective);
      this.weather.render(ctx, this.canvas.width, this.canvas.height, this.perspective);
    }

    if (isRotating) {
      ctx.restore();
    }
  }

  renderClassicPipeline(level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets = null) { return renderClassicPipeline(this, level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets); }

  renderBlueprintBackdrop(ctx, level, bounds, camera, theme, tileSize) { return renderBlueprintBackdrop(this, ctx, level, bounds, camera, theme, tileSize); }

  renderBlueprintGroundLayer(ctx, level, bounds, camera, theme, tileSize, revealedSecrets) { return renderBlueprintGroundLayer(this, ctx, level, bounds, camera, theme, tileSize, revealedSecrets); }

  renderBlueprintOverheadLayer(ctx, level, bounds, camera, theme, tileSize) { return renderBlueprintOverheadLayer(this, ctx, level, bounds, camera, theme, tileSize); }

  /**
   * Angled 2.5D Top-Down Sprite Pipeline with depth wall faces, pillars, and height lift
   */
  renderAngledPipeline(level, player, entities, camera, fog, bounds, theme, tileSize, revealedSecrets = null) {
    const ctx = this.ctx;
    const heightOffset = Math.round(tileSize * 0.45);

    // 1. Thematic Ambient Backdrop
    this.renderThematicBackdrop(ctx, level, bounds, camera, theme, tileSize);

    // 2. Ground Floors
    this.renderAngledFloors(ctx, level, bounds, camera, theme);

    // 2b. Dynamic Radial Floor Lighting & Paver Glow Pass (BL-164, ADR-0047)
    BiomeSurfaceShaders.renderDynamicFloorLightingPass(ctx, level, bounds, camera, theme, entities, player, tileSize, this.exitPulseTimer || 0);

    // 3. Spawn Entrance & Exit Markers
    if (level.spawn) this.renderSpawnEntrance(ctx, level, camera, theme, fog);
    if (level.exit) this.renderExit(ctx, level, camera, theme, fog);

    // 4. Ground Layer Unified Interleaved Y-Sorted Pass (Walls, Entities, Player)
    // Resolves BL-33: character and moving entities are correctly occluded by walls to their south.
    this.renderAngledGroundLayerInterleaved(ctx, level, bounds, camera, theme, entities, player, fog, tileSize, revealedSecrets);

    // 5. Overhead Bridges & Ramps with vertical lift and support pillars
    this.renderAngledOverheadLayer(ctx, level, bounds, camera, theme, heightOffset);

    // 6. Overhead Entities & Player (if player overhead) with Y-sorting
    this.renderYSortedEntities(ctx, entities, player, ELEVATION.OVERHEAD, camera, fog, tileSize, heightOffset);

    // 9. Fog-of-War Mask with dynamic lighting gradients (BL-12)
    if (level.config.fogOfWar && fog) {
      this.renderFogOfWar(ctx, fog, bounds, camera, theme, player, entities, level);
    }
  }

  /**
   * Render ground floor tiles only in angled mode
   */
  renderAngledFloors(ctx, level, bounds, camera, theme) {
    const ground = level.layers.ground;
    const tileSize = camera.tileSize;
    const angle = camera ? camera.getDiscreteRotation() : 0;
    const isRotated90or270 = angle === 90 || angle === 270;
    const themeKey = theme.id || level.config?.theme || 'dungeon';
    const seed = (level.id ? String(level.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42);

    for (let y = bounds.startRow; y <= bounds.endRow; y++) {
      for (let x = bounds.startCol; x <= bounds.endCol; x++) {
        const tile = ground[y]?.[x];
        if (tile === TILES.WALL) continue; // Walls drawn in wall pass

        const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);

        // Multi-variant SVG floor asset selection (BL-178, ADR-0052)
        const floorImg = this.getFloorAssetImage(themeKey, x, y, seed);

        if (floorImg) {
          ctx.drawImage(floorImg, screen.x, screen.y, tileSize, tileSize);
        } else {
          const isAlt = (x + y) % 2 === 0;
          ctx.fillStyle = isAlt ? theme.floorAlt : theme.floor;
          ctx.fillRect(screen.x, screen.y, tileSize, tileSize);
        }

        // Apply procedural floor micro-textures and masonry variety across all floors (BL-178)
        this.renderProceduralFloorDetails(ctx, x, y, screen.x, screen.y, tileSize, themeKey, seed);

        // Ambient Occlusion / Corner drop shadows from adjacent walls (BL-101)
        this.renderFloorAmbientOcclusion(ctx, x, y, screen.x, screen.y, tileSize, ground);

        ctx.strokeStyle = theme.floorGrid || 'rgba(255, 255, 255, 0.02)';
        ctx.lineWidth = 1;
        ctx.strokeRect(screen.x, screen.y, tileSize, tileSize);

        // Bridge underpass tunnels (ground underpass tiles or ground beneath overhead bridges/platforms)
        const overTile = level.layers.overhead?.[y]?.[x];
        const isUnderpass = (tile === TILES.BRIDGE_EW || tile === TILES.BRIDGE_NS) ||
          ((tile === 0 || tile === TILES.FLOOR) && (overTile === TILES.BRIDGE_EW || overTile === TILES.BRIDGE_NS || overTile === TILES.PLATFORM));

        if (isUnderpass) {
          let isHorizUnderpass = false;
          if (tile === TILES.BRIDGE_EW) isHorizUnderpass = true;
          else if (tile === TILES.BRIDGE_NS) isHorizUnderpass = false;
          else if (overTile === TILES.BRIDGE_NS) isHorizUnderpass = true; // overhead bridge runs NS, so underpass below runs EW
          else if (overTile === TILES.BRIDGE_EW) isHorizUnderpass = false; // overhead bridge runs EW, so underpass below runs NS
          else isHorizUnderpass = true; // default platform/viaduct

          if (isRotated90or270) isHorizUnderpass = !isHorizUnderpass;

          ctx.fillStyle = theme.bridgeGround || '#1e293b';
          if (isHorizUnderpass) {
            ctx.fillRect(screen.x, screen.y + tileSize * 0.12, tileSize, tileSize * 0.76);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(screen.x, screen.y + tileSize * 0.12, tileSize, tileSize * 0.12);
            ctx.fillRect(screen.x, screen.y + tileSize * 0.76, tileSize, tileSize * 0.12);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            ctx.fillRect(screen.x, screen.y + tileSize * 0.24, tileSize, tileSize * 0.52);
          } else {
            ctx.fillRect(screen.x + tileSize * 0.12, screen.y, tileSize * 0.76, tileSize);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(screen.x + tileSize * 0.12, screen.y, tileSize * 0.12, tileSize);
            ctx.fillRect(screen.x + tileSize * 0.76, screen.y, tileSize * 0.12, tileSize);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            ctx.fillRect(screen.x + tileSize * 0.24, screen.y, tileSize * 0.52, tileSize);
          }
        }
      }
    }
  }

  /**
   * Render rich procedural floor tile details based on deterministic hash (BL-101, BL-127)
   */
  renderProceduralFloorDetails(ctx, x, y, sx, sy, tileSize, themeKey, seed) {
    BiomeSurfaceShaders.renderFloorDetails(ctx, x, y, sx, sy, tileSize, themeKey, seed, this.exitPulseTimer || 0);
  }

  /**
   * Render soft ambient occlusion contact shadows on floor tiles adjacent to walls (BL-101)
   */
  renderFloorAmbientOcclusion(ctx, x, y, sx, sy, tileSize, ground) {
    const isWall = (gx, gy) => ground[gy]?.[gx] === TILES.WALL || ground[gy]?.[gx] === TILES.SECRET_WALL;
    const hasNorth = isWall(x, y - 1);
    const hasWest = isWall(x - 1, y);
    const hasEast = isWall(x + 1, y);

    ctx.save();
    if (hasNorth) {
      // Soft drop shadow cast from northern wall
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(sx, sy, tileSize, Math.round(tileSize * 0.16));
    }
    if (hasWest) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.fillRect(sx, sy, Math.round(tileSize * 0.12), tileSize);
    }
    if (hasEast) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.fillRect(sx + tileSize - Math.round(tileSize * 0.12), sy, Math.round(tileSize * 0.12), tileSize);
    }
    ctx.restore();
  }

  /**
   * Unified Y-sorted rendering pass for ground layer walls, entities, and player
   * Resolves BL-33: character and moving entities are correctly occluded by walls to their south.
   */
  renderAngledGroundLayerInterleaved(ctx, level, bounds, camera, theme, entities, player, fog, tileSize, revealedSecrets = null) {
    const ground = level.layers.ground;
    const drawables = [];
    const themeKey = level.config.theme || 'dungeon';
    const seed = (level.id ? String(level.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42);

    // 1. Collect all visible ground walls (and secret walls)
    const halfTile = tileSize / 2;
    for (let y = bounds.startRow; y <= bounds.endRow; y++) {
      for (let x = bounds.startCol; x <= bounds.endCol; x++) {
        const tile = ground[y]?.[x];
        if (tile === TILES.WALL || tile === TILES.SECRET_WALL) {
          const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);
          const center = camera.worldToScreen(x * tileSize + halfTile, y * tileSize + halfTile, true);
          drawables.push({
            type: 'wall',
            x,
            y,
            screen,
            isSecret: tile === TILES.SECRET_WALL,
            sortY: center.y + halfTile,
            sortX: center.x,
          });
        }
      }
    }

    // 2. Collect visible ground entities
    for (const entity of entities) {
      if ((entity.elevation ?? 0) !== ELEVATION.GROUND) continue;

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
      const worldX = isContinuous ? entity.worldX : (entity.x * tileSize + tileSize / 2);
      const worldY = isContinuous ? entity.worldY : (entity.y * tileSize + tileSize / 2);
      const screen = camera.worldToScreen(worldX, worldY, true);

      // Foot anchor in screen space:
      const sortY = screen.y + tileSize * 0.35;

      drawables.push({
        type: 'entity',
        ref: entity,
        screen,
        sortY,
        sortX: screen.x,
      });
    }

    // 3. Include player if on ground elevation and not ascending to overhead (BL-156, ADR-0041)
    const isPlayerGrounded = player.elevation === ELEVATION.GROUND && (player.targetElevation ?? ELEVATION.GROUND) === ELEVATION.GROUND;
    if (isPlayerGrounded) {
      const screen = camera.worldToScreen(player.worldX, player.worldY, true);
      // Player center is at screen.y; feet baseline is at screen.y + 11 * (tileSize / 32) ~= screen.y + tileSize * 0.344
      const sortY = screen.y + tileSize * 0.344;
      drawables.push({
        type: 'player',
        ref: player,
        screen,
        sortY,
        sortX: screen.x,
      });
    }

    // 4. Sort ascending by sortY (back to front in screen space)
    drawables.sort((a, b) => {
      if (Math.abs(a.sortY - b.sortY) > 0.01) {
        return a.sortY - b.sortY;
      }
      return a.sortX - b.sortX;
    });

    // 5. Render sorted items
    for (const item of drawables) {
      if (item.type === 'wall') {
        this.renderAngledWall(ctx, item.x, item.y, item.screen.x, item.screen.y, tileSize, theme, ground, camera, item.isSecret, revealedSecrets, seed);
        this.renderThematicPerimeterDecorTile(ctx, item.x, item.y, item.screen.x, item.screen.y, tileSize, themeKey, seed, ground, 0, level);
        this.renderWallIntegratedPortals(ctx, item.x, item.y, item.screen.x, item.screen.y, tileSize, theme, level, camera);
      } else if (item.type === 'player') {
        const screen = item.screen;
        if (player.hasTorch && player.hasTorch()) {
          ctx.save();
          const pulse = Math.sin(this.exitPulseTimer * 1.5) * 0.1 + 0.9;
          const torchRadius = tileSize * 1.5 * pulse;
          const grad = ctx.createRadialGradient(screen.x, screen.y, tileSize * 0.15, screen.x, screen.y, torchRadius);
          grad.addColorStop(0, 'rgba(251, 146, 60, 0.4)');
          grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.15)');
          grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, torchRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const angle = camera ? camera.getDiscreteRotation() : 0;
        player.render(ctx, screen.x, screen.y, tileSize, this.perspective, angle);
        this.renderPlayerHighContrastHalo(ctx, screen.x, screen.y, tileSize);
      } else {
        const entity = item.ref;
        const isContinuous = entity.worldX !== undefined && entity.worldY !== undefined;
        const screen = isContinuous ? item.screen : (camera.tileToScreen ? camera.tileToScreen(entity.x, entity.y) : camera.worldToScreen(entity.x * tileSize, entity.y * tileSize, true));
        entity.render(ctx, screen.x, screen.y, tileSize, this.perspective);
      }
    }
  }

  /**
   * Render walls with 2.5D top cap, front vertical drop face, and masonry relief
   */
  renderAngledWalls(ctx, level, bounds, camera, theme) {
    const ground = level.layers.ground;
    const tileSize = camera.tileSize;
    const seed = (level.id ? String(level.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42);

    for (let y = bounds.startRow; y <= bounds.endRow; y++) {
      for (let x = bounds.startCol; x <= bounds.endCol; x++) {
        if (ground[y]?.[x] === TILES.WALL) {
          const screen = camera.tileToScreen ? camera.tileToScreen(x, y) : camera.worldToScreen(x * tileSize, y * tileSize, true);
          this.renderAngledWall(ctx, x, y, screen.x, screen.y, tileSize, theme, ground, camera, false, null, seed);
        }
      }
    }
  }

  /**
   * Render single 2.5D wall block with front drop face and bevels relative to active camera rotation
   */
  renderAngledWall(ctx, x, y, screenX, screenY, tileSize, theme, ground, camera, isSecret = false, revealedSecrets = null, seed = 42) {
    const wallH = Math.round(tileSize * 0.38); // e.g. 12px for 32px tile
    const angle = camera ? camera.getDiscreteRotation() : 0;
    const themeKey = theme?.id || 'dungeon';
    const wallImg = this.getWallAssetImage(themeKey, x, y, seed);

    const isSecretRevealed = isSecret && revealedSecrets && (
      (typeof revealedSecrets.has === 'function' && revealedSecrets.has(`${x},${y}`)) ||
      (Array.isArray(revealedSecrets) && revealedSecrets.includes(`${x},${y}`))
    );

    if (isSecret && isSecretRevealed) {
      // Ethereal translucent secret archway
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillRect(screenX, screenY - wallH, tileSize, tileSize + wallH);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(screenX + 1, screenY - wallH + 1, tileSize - 2, tileSize + wallH - 2);
      ctx.setLineDash([]);

      ctx.fillStyle = '#38bdf8';
      ctx.font = `${Math.round(tileSize * 0.45)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨', screenX + tileSize / 2, screenY + (tileSize - wallH) / 2);
      ctx.restore();
      return;
    }

    const isWallTile = (tile) => tile === TILES.WALL || tile === TILES.SECRET_WALL;

    let hasFrontWall, hasLeftWall, hasRightWall;
    if (angle === 90) {
      // East is UP, West is DOWN (Front)
      hasFrontWall = isWallTile(ground[y]?.[x - 1]);
      hasLeftWall = isWallTile(ground[y - 1]?.[x]);
      hasRightWall = isWallTile(ground[y + 1]?.[x]);
    } else if (angle === 180) {
      // South is UP, North is DOWN (Front)
      hasFrontWall = isWallTile(ground[y - 1]?.[x]);
      hasLeftWall = isWallTile(ground[y]?.[x + 1]);
      hasRightWall = isWallTile(ground[y]?.[x - 1]);
    } else if (angle === 270) {
      // West is UP, East is DOWN (Front)
      hasFrontWall = isWallTile(ground[y]?.[x + 1]);
      hasLeftWall = isWallTile(ground[y + 1]?.[x]);
      hasRightWall = isWallTile(ground[y - 1]?.[x]);
    } else {
      // 0 deg: North is UP, South is DOWN (Front)
      hasFrontWall = isWallTile(ground[y + 1]?.[x]);
      hasLeftWall = isWallTile(ground[y]?.[x - 1]);
      hasRightWall = isWallTile(ground[y]?.[x + 1]);
    }

    // 1. Top Cap Face (Elevated by wallH)
    if (wallImg) {
      ctx.drawImage(wallImg, 0, 0, 64, 18, screenX, screenY - wallH, tileSize, tileSize);
    } else {
      ctx.fillStyle = theme.wallTop;
      ctx.fillRect(screenX, screenY - wallH, tileSize, tileSize);

      // Top highlight rim
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fillRect(screenX, screenY - wallH, tileSize, 2);
    }

    // Top cap masonry details (BL-178, ADR-0052)
    BiomeSurfaceShaders.renderWallTopDetails(ctx, screenX, screenY, tileSize, wallH, themeKey, seed, x, y);

    // 2. Front Face (Facing downward towards camera view)
    if (!hasFrontWall) {
      if (wallImg) {
        ctx.drawImage(wallImg, 0, 18, 64, 42, screenX, screenY - wallH + tileSize, tileSize, wallH);
      } else {
        // Main vertical front face
        ctx.fillStyle = theme.wall;
        ctx.fillRect(screenX, screenY - wallH + tileSize, tileSize, wallH);

        // Horizontal masonry mortar line
        ctx.fillStyle = theme.wallDetail || 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(screenX, screenY - wallH + tileSize + wallH * 0.5, tileSize, 1.5);

        // Vertical brick divider
        const brickSplit = (x % 2 === 0) ? 0.35 : 0.65;
        ctx.fillRect(screenX + tileSize * brickSplit, screenY - wallH + tileSize, 1.5, wallH * 0.5);
        ctx.fillRect(screenX + tileSize * (1 - brickSplit), screenY - wallH + tileSize + wallH * 0.5, 1.5, wallH * 0.5);
      }

      // Architectural wall face relief and biome details (BL-178, ADR-0052)
      BiomeSurfaceShaders.renderWallFaceDetails(ctx, screenX, screenY, tileSize, wallH, themeKey, seed, x, y, this.exitPulseTimer || 0);

      // Shadow cast onto floor beneath
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(screenX, screenY + tileSize, tileSize, wallH * 0.35);
    }

    // 3. Side vertical depth bevels
    if (!hasRightWall) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(screenX + tileSize - 2, screenY - wallH, 2, tileSize + (hasFrontWall ? 0 : wallH));
    }
    if (!hasLeftWall) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(screenX, screenY - wallH, 2, tileSize + (hasFrontWall ? 0 : wallH));
    }

    // Top border stroke / High-Contrast wall contour (BL-26, BL-66)
    if (this.isHighContrast()) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX, screenY - wallH, tileSize, tileSize + (hasFrontWall ? wallH : 0));
    } else {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(screenX, screenY - wallH, tileSize, tileSize);
    }

    // Subtle telltale fracture & faint shimmering particle on unrevealed secret wall
    if (isSecret && !isSecretRevealed) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(screenX + tileSize * 0.45, screenY - wallH + tileSize * 0.2);
      ctx.lineTo(screenX + tileSize * 0.55, screenY - wallH + tileSize * 0.55);
      ctx.lineTo(screenX + tileSize * 0.48, screenY - wallH + tileSize * 0.85);
      ctx.stroke();

      const pulse = Math.sin(this.exitPulseTimer * 2) * 0.15 + 0.25;
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.beginPath();
      ctx.arc(screenX + tileSize * 0.55, screenY - wallH + tileSize * 0.55, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  getScreenRampTile(rampTile, angle = 0) { return getScreenRampTile(this, rampTile, angle); }

  renderAngledOverheadLayer(ctx, level, bounds, camera, theme, heightOffset) { return renderAngledOverheadLayer(this, ctx, level, bounds, camera, theme, heightOffset); }

  renderAngledBridgeSpan(ctx, direction, screenX, screenY, tileSize, theme, heightOffset) { return renderAngledBridgeSpan(this, ctx, direction, screenX, screenY, tileSize, theme, heightOffset); }

  getOverheadBridgeDirection(overTile, gTile, isRotated90or270 = false) { return getOverheadBridgeDirection(this, overTile, gTile, isRotated90or270); }

  isElevatedSurface(level, x, y) { return isElevatedSurface(this, level, x, y); }

  renderAngledPlatformSpan(ctx, screenX, screenY, tileSize, theme, heightOffset, neighbors, isWallWalk) { return renderAngledPlatformSpan(this, ctx, screenX, screenY, tileSize, theme, heightOffset, neighbors, isWallWalk); }

  renderPlatformSpan(ctx, screenX, screenY, tileSize, theme, neighbors = {}, isWallWalk = false) { return renderPlatformSpan(this, ctx, screenX, screenY, tileSize, theme, neighbors, isWallWalk); }

  renderAngledRamp(ctx, rampTile, screenX, screenY, tileSize, theme, heightOffset) { return renderAngledRamp(this, ctx, rampTile, screenX, screenY, tileSize, theme, heightOffset); }

  /**
   * Unified Y-sorted rendering pass for entities and player
   */
  renderYSortedEntities(ctx, entities, player, elevation, camera, fog, tileSize, heightOffset) {
    const drawables = [];

    // Collect entities on this elevation
    for (const entity of entities) {
      if ((entity.elevation ?? 0) !== elevation) continue;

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
      const worldX = isContinuous ? entity.worldX : (entity.x * tileSize + tileSize / 2);
      const worldY = isContinuous ? entity.worldY : (entity.y * tileSize + tileSize / 2);

      drawables.push({
        type: 'entity',
        ref: entity,
        worldX,
        worldY,
        bottomY: worldY + tileSize * 0.4,
      });
    }

    // Include player if matching elevation or transitioning to/from overhead (ADR-0041, BL-156)
    const isPlayerAtElevation = (elevation === ELEVATION.OVERHEAD)
      ? (player.elevation === ELEVATION.OVERHEAD || player.targetElevation === ELEVATION.OVERHEAD)
      : (player.elevation === elevation);

    if (isPlayerAtElevation) {
      drawables.push({
        type: 'player',
        ref: player,
        worldX: player.worldX,
        worldY: player.worldY,
        bottomY: player.worldY + tileSize * 0.4,
      });
    }

    // Compute screen coordinates and sort ascending by screen.y (back to front in screen space)
    for (const item of drawables) {
      item.screen = camera.worldToScreen(item.worldX, item.worldY, true);
    }
    drawables.sort((a, b) => a.screen.y - b.screen.y);

    // Render sorted
    for (const item of drawables) {
      if (item.type === 'player') {
        const screen = item.screen;
        const effectiveZ = typeof player.getEffectiveElevation === 'function' ? player.getEffectiveElevation() : (player.elevation ?? 0);
        const playerHeightOffset = Math.round(heightOffset * effectiveZ);
        if (player.hasTorch && player.hasTorch()) {
          ctx.save();
          const pulse = Math.sin(this.exitPulseTimer * 1.5) * 0.1 + 0.9;
          const torchRadius = tileSize * 1.5 * pulse;
          const grad = ctx.createRadialGradient(screen.x, screen.y - playerHeightOffset, tileSize * 0.15, screen.x, screen.y - playerHeightOffset, torchRadius);
          grad.addColorStop(0, 'rgba(251, 146, 60, 0.4)');
          grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.15)');
          grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y - playerHeightOffset, torchRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const angle = camera ? camera.getDiscreteRotation() : 0;
        player.render(ctx, screen.x, screen.y - playerHeightOffset, tileSize, this.perspective, angle);
        this.renderPlayerHighContrastHalo(ctx, screen.x, screen.y - playerHeightOffset, tileSize);
      } else {
        const entity = item.ref;
        const isContinuous = entity.worldX !== undefined && entity.worldY !== undefined;
        const screen = isContinuous ? item.screen : camera.worldToScreen(entity.x * tileSize, entity.y * tileSize, true);
        entity.render(ctx, screen.x, screen.y - heightOffset, tileSize, this.perspective);
      }
    }
  }

  renderGroundLayer(ctx, level, bounds, camera, theme) { return renderGroundLayer(this, ctx, level, bounds, camera, theme); }

  renderOverheadLayer(ctx, level, bounds, camera, theme) { return renderOverheadLayer(this, ctx, level, bounds, camera, theme); }

  renderBridgeSpan(ctx, direction, screenX, screenY, tileSize, theme) { return renderBridgeSpan(this, ctx, direction, screenX, screenY, tileSize, theme); }

  renderRamp(ctx, rampTile, screenX, screenY, tileSize, theme) { return renderRamp(this, ctx, rampTile, screenX, screenY, tileSize, theme); }

  renderEntities(ctx, entities, elevation, camera, fog) { return renderEntities(this, ctx, entities, elevation, camera, fog); }

  detectAdjacentWall(level, x, y, angle = 0) { return detectAdjacentWall(this, level, x, y, angle); }

  renderWallIntegratedPortals(ctx, wallX, wallY, screenX, screenY, tileSize, theme, level, camera) { return renderWallIntegratedPortals(this, ctx, wallX, wallY, screenX, screenY, tileSize, theme, level, camera); }

  renderWallEntranceDoorway(ctx, screenX, screenY, tileSize, theme, style) { return renderWallEntranceDoorway(this, ctx, screenX, screenY, tileSize, theme, style); }

  renderWallExitDoorway(ctx, screenX, screenY, tileSize, theme, exit) { return renderWallExitDoorway(this, ctx, screenX, screenY, tileSize, theme, exit); }

  renderSpawnEntrance(ctx, level, camera, theme, fog) { return renderSpawnEntrance(this, ctx, level, camera, theme, fog); }

  renderWallAdjacentEntranceFloor(ctx, screenX, screenY, tileSize, theme, wallInfo) { return renderWallAdjacentEntranceFloor(this, ctx, screenX, screenY, tileSize, theme, wallInfo); }

  renderFreestandingSpiralStairs(ctx, screenX, screenY, tileSize, theme) { return renderFreestandingSpiralStairs(this, ctx, screenX, screenY, tileSize, theme); }

  renderExit(ctx, level, camera, theme, fog) { return renderExit(this, ctx, level, camera, theme, fog); }

  renderWallAdjacentExitFloor(ctx, screenX, screenY, tileSize, theme, exit, wallInfo) { return renderWallAdjacentExitFloor(this, ctx, screenX, screenY, tileSize, theme, exit, wallInfo); }

  renderFreestandingExitStairs(ctx, screenX, screenY, tileSize, theme) { return renderFreestandingExitStairs(this, ctx, screenX, screenY, tileSize, theme); }

  renderExitStairs(ctx, exitX, exitY, camera, theme) { return renderExitStairs(this, ctx, exitX, exitY, camera, theme); }

  renderExitArchway(ctx, exitX, exitY, camera, theme) { return renderExitArchway(this, ctx, exitX, exitY, camera, theme); }

  renderExitPortal(ctx, exitX, exitY, camera, theme, fog) { return renderExitPortal(this, ctx, exitX, exitY, camera, theme, fog); }

  renderFogOfWar(ctx, fog, bounds, camera, theme, player = null, entities = [], level = null) { return renderFogOfWar(this, ctx, fog, bounds, camera, theme, player, entities, level); }

  renderFogLightingGradients(ctx, fog, camera, theme, player, entities = [], level = null, tileSize = 32) { return renderFogLightingGradients(this, ctx, fog, camera, theme, player, entities, level, tileSize); }

  spawnParticles(worldX, worldY, color = '#fbbf24', count = 20) { return spawnParticles(this, worldX, worldY, color, count); }

  spawnShockwave(worldX, worldY, color = '#34d399', maxRadius = 36) { return spawnShockwave(this, worldX, worldY, color, maxRadius); }

  spawnFloatingText(worldX, worldY, text, color = '#ffffff') { return spawnFloatingText(this, worldX, worldY, text, color); }

  updateEffects(dt, level = null, camera = null) { return updateEffects(this, dt, level, camera); }

  updateAmbientParticles(dt, level, camera) { return updateAmbientParticles(this, dt, level, camera); }

  createAmbientParticle(themeKey, minX, maxX, minY, maxY) { return createAmbientParticle(this, themeKey, minX, maxX, minY, maxY); }

  renderWorldEffects(ctx, camera) { return renderWorldEffects(this, ctx, camera); }

  /**
   * Helper to check if tile is a ramp
   */
  isRampTile(tile) {
    return (
      tile === TILES.RAMP_N ||
      tile === TILES.RAMP_S ||
      tile === TILES.RAMP_E ||
      tile === TILES.RAMP_W
    );
  }

  renderThematicBackdrop(ctx, level, bounds, camera, theme, tileSize) { return renderThematicBackdrop(this, ctx, level, bounds, camera, theme, tileSize); }

  renderThematicPerimeterDecorTile(ctx, x, y, screenX, sy, tileSize, themeKey, seed, ground, heightOffset = 0, level = null) { return renderThematicPerimeterDecorTile(this, ctx, x, y, screenX, sy, tileSize, themeKey, seed, ground, heightOffset, level); }

  renderThematicPerimeterDecor(ctx, level, bounds, camera, theme, tileSize, heightOffset = 0) { return renderThematicPerimeterDecor(this, ctx, level, bounds, camera, theme, tileSize, heightOffset); }

  getDecorHash(x, y, seed = 42) { return getDecorHash(this, x, y, seed); }

  renderWallTorchSconce(ctx, screenX, screenY, tileSize, hash) { return renderWallTorchSconce(this, ctx, screenX, screenY, tileSize, hash); }

  renderDungeonSkeleton(ctx, screenX, screenY, tileSize) { return renderDungeonSkeleton(this, ctx, screenX, screenY, tileSize); }

  renderIronChains(ctx, screenX, screenY, tileSize, hash) { return renderIronChains(this, ctx, screenX, screenY, tileSize, hash); }

  renderCobweb(ctx, screenX, screenY, tileSize, hash) { return renderCobweb(this, ctx, screenX, screenY, tileSize, hash); }

  renderJungleVines(ctx, screenX, screenY, tileSize, hash) { return renderJungleVines(this, ctx, screenX, screenY, tileSize, hash); }

  renderFernPatch(ctx, screenX, screenY, tileSize, hash) { return renderFernPatch(this, ctx, screenX, screenY, tileSize, hash); }

  renderTempleArch(ctx, screenX, screenY, tileSize) { return renderTempleArch(this, ctx, screenX, screenY, tileSize); }

  renderTempleGlyph(ctx, screenX, screenY, tileSize, hash) { return renderTempleGlyph(this, ctx, screenX, screenY, tileSize, hash); }

  renderCrystalGeode(ctx, screenX, screenY, tileSize, hash) { return renderCrystalGeode(this, ctx, screenX, screenY, tileSize, hash); }

  renderStalactite(ctx, screenX, screenY, tileSize, hash) { return renderStalactite(this, ctx, screenX, screenY, tileSize, hash); }

  renderMagmaFissure(ctx, screenX, screenY, tileSize, hash) { return renderMagmaFissure(this, ctx, screenX, screenY, tileSize, hash); }

  renderAstrolabeRings(ctx, screenX, screenY, tileSize) { return renderAstrolabeRings(this, ctx, screenX, screenY, tileSize); }

  renderIcicles(ctx, screenX, screenY, tileSize, hash) { return renderIcicles(this, ctx, screenX, screenY, tileSize, hash); }

  renderClickTarget(ctx, camera, clickTarget, tileSize) { return renderClickTarget(this, ctx, camera, clickTarget, tileSize); }
}
