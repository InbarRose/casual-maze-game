/**
 * Editor Canvas Main Viewport Renderer (BL-132, ADR-007)
 * Renders blueprint/2.5D angled tiles, entities, overlays, ghosts, and diagnostic pins.
 */

import { TILES, LAYERS, THEMES, ENTITY_TYPES } from '../../core/constants.js';
import { PREFABS, getCustomPrefab } from '../prefabs.js';

export function renderEditorCanvas(canvas) {
  const ctx = canvas.ctx;
  const { width: mazeW, height: mazeH } = canvas.level.dimensions;
  const effTile = canvas.getEffectiveTileSize();
  const theme = THEMES[canvas.level.config.theme] || THEMES.dungeon;

  // 1. Clear Canvas with Theme Background
  ctx.fillStyle = theme.bg || '#090d13';
  ctx.fillRect(0, 0, canvas.canvas.width, canvas.canvas.height);

  ctx.save();
  ctx.translate(canvas.panX, canvas.panY);

  // 2. Render Ground Layer
  const ground = canvas.level.layers.ground;
  const overhead = canvas.level.layers.overhead;

  const isEditingOverhead = canvas.activeLayer === LAYERS.OVERHEAD;
  const groundAlpha = isEditingOverhead
    ? (canvas.layerViewMode === 'solo' ? 0.0 : (canvas.layerViewMode === 'all' ? 1.0 : canvas.layerOpacity))
    : 1.0;

  const isEditingGround = canvas.activeLayer === LAYERS.GROUND;
  const overheadAlpha = isEditingGround
    ? (canvas.layerViewMode === 'solo' ? 0.0 : (canvas.layerViewMode === 'all' ? 1.0 : canvas.layerOpacity))
    : 1.0;

  const is25D = canvas.perspective === '2.5d';
  const wallH = is25D ? Math.max(3, Math.round(effTile * 0.38)) : Math.round(effTile * 0.22);

  for (let y = 0; y < mazeH; y++) {
    for (let x = 0; x < mazeW; x++) {
      const px = x * effTile;
      const py = y * effTile;
      const gTile = ground[y]?.[x];

      // Draw ground tile
      if (groundAlpha > 0) {
        ctx.save();
        if (groundAlpha < 1.0) {
          ctx.globalAlpha = groundAlpha;
        }

        if (gTile === TILES.WALL) {
          if (is25D) {
            // 2.5D Isometric / Oblique Extruded Wall (BL-110)
            ctx.fillStyle = theme.wallTop || '#64748b';
            ctx.fillRect(px, py, effTile, effTile);
            // Top cap highlight edges
            ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.fillRect(px, py, effTile, Math.max(1, effTile * 0.08));
            ctx.fillRect(px, py, Math.max(1, effTile * 0.08), effTile);
            // Top cap inset shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
            ctx.fillRect(px + effTile - Math.max(1, effTile * 0.08), py, Math.max(1, effTile * 0.08), effTile);
            ctx.fillRect(px, py + effTile - Math.max(1, effTile * 0.08), effTile, Math.max(1, effTile * 0.08));

            // Front drop face if south tile is open/floor or off-grid
            const isSouthOpen = y + 1 >= mazeH || (ground[y + 1]?.[x] !== TILES.WALL);
            if (isSouthOpen) {
              ctx.fillStyle = theme.wall || '#334155';
              ctx.fillRect(px, py + effTile, effTile, wallH);
              // Masonry courses and vertical brick seams
              ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
              ctx.fillRect(px, py + effTile + wallH * 0.5, effTile, 1.2);
              ctx.fillRect(px + effTile * 0.35, py + effTile, 1.2, wallH * 0.5);
              ctx.fillRect(px + effTile * 0.72, py + effTile + wallH * 0.5, 1.2, wallH * 0.5);
              // Soft cast drop shadow on floor below
              ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
              ctx.fillRect(px, py + effTile + wallH, effTile, Math.max(2, Math.round(effTile * 0.12)));
            }
          } else {
            // 2D Technical Schematic Drafting Mode
            ctx.fillStyle = theme.wall;
            ctx.fillRect(px, py, effTile, effTile);
            ctx.fillStyle = theme.wallTop;
            ctx.fillRect(px, py, effTile, effTile * 0.22);
            ctx.fillStyle = theme.wallDetail || 'rgba(0, 0, 0, 0.2)';
            ctx.fillRect(px + effTile * 0.1, py + effTile * 0.58, effTile * 0.8, 1.5);
            ctx.fillRect(px + effTile * 0.5, py + effTile * 0.22, 1.5, effTile * 0.36);
          }
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? theme.floorAlt : theme.floor;
          ctx.fillRect(px, py, effTile, effTile);

          if (is25D) {
            // Ambient occlusion shadows on floor adjacent to walls
            if (y > 0 && ground[y - 1]?.[x] === TILES.WALL) {
              ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
              ctx.fillRect(px, py, effTile, Math.max(2, Math.round(effTile * 0.14)));
            }
            if (x > 0 && ground[y]?.[x - 1] === TILES.WALL) {
              ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
              ctx.fillRect(px, py, Math.max(1, Math.round(effTile * 0.1)), effTile);
            }
          }

          // Underpass corridor on ground layer
          if (gTile === TILES.BRIDGE_EW) {
            ctx.fillStyle = theme.bridgeGround;
            ctx.fillRect(px, py + effTile * 0.12, effTile, effTile * 0.76);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.fillRect(px + effTile * 0.15, py + effTile * 0.48, effTile * 0.7, 2);
          } else if (gTile === TILES.BRIDGE_NS) {
            ctx.fillStyle = theme.bridgeGround;
            ctx.fillRect(px + effTile * 0.12, py, effTile * 0.76, effTile);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.fillRect(px + effTile * 0.48, py + effTile * 0.15, 2, effTile * 0.7);
          } else if (canvas.isRamp(gTile)) {
            ctx.fillStyle = theme.ramp;
            ctx.fillRect(px, py, effTile, effTile);

            // Directional chevron arrow
            const arrowCol = theme.rampArrow || theme.accent || '#38bdf8';
            ctx.strokeStyle = arrowCol;
            ctx.lineWidth = Math.max(1.5, effTile * 0.08);
            const cx = px + effTile / 2;
            const cy = py + effTile / 2;
            const aSize = effTile * 0.28;

            ctx.beginPath();
            if (gTile === TILES.RAMP_N) {
              ctx.moveTo(cx - aSize, cy + aSize * 0.4); ctx.lineTo(cx, cy - aSize * 0.5); ctx.lineTo(cx + aSize, cy + aSize * 0.4);
            } else if (gTile === TILES.RAMP_S) {
              ctx.moveTo(cx - aSize, cy - aSize * 0.4); ctx.lineTo(cx, cy + aSize * 0.5); ctx.lineTo(cx + aSize, cy - aSize * 0.4);
            } else if (gTile === TILES.RAMP_E) {
              ctx.moveTo(cx - aSize * 0.4, cy - aSize); ctx.lineTo(cx + aSize * 0.5, cy); ctx.lineTo(cx - aSize * 0.4, cy + aSize);
            } else if (gTile === TILES.RAMP_W) {
              ctx.moveTo(cx + aSize * 0.4, cy - aSize); ctx.lineTo(cx - aSize * 0.5, cy); ctx.lineTo(cx + aSize * 0.4, cy + aSize);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Draw Overhead Layer
      const oTile = overhead?.[y]?.[x];
      if (overheadAlpha > 0 && (oTile || gTile === TILES.BRIDGE_EW || gTile === TILES.BRIDGE_NS)) {
        ctx.save();
        if (overheadAlpha < 1.0) {
          ctx.globalAlpha = overheadAlpha;
        }
        if (is25D) {
          // Ground underpass shadow cast by overhead bridge
          ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
          ctx.fillRect(px + effTile * 0.08, py + effTile * 0.12, effTile * 0.84, effTile * 0.88);
        }
        if (oTile === TILES.BRIDGE_EW || gTile === TILES.BRIDGE_EW) {
          // B_EW Overhead spans North-South
          ctx.fillStyle = theme.bridgeOverhead;
          ctx.fillRect(px + effTile * 0.12, py, effTile * 0.76, effTile);
          ctx.fillStyle = theme.bridgeRailing;
          ctx.fillRect(px + effTile * 0.10, py, effTile * 0.08, effTile);
          ctx.fillRect(px + effTile * 0.82, py, effTile * 0.08, effTile);
          if (is25D) {
            // 3D vertical railing posts
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.fillRect(px + effTile * 0.10, py + effTile * 0.2, effTile * 0.08, 2);
            ctx.fillRect(px + effTile * 0.10, py + effTile * 0.8, effTile * 0.08, 2);
            ctx.fillRect(px + effTile * 0.82, py + effTile * 0.2, effTile * 0.08, 2);
            ctx.fillRect(px + effTile * 0.82, py + effTile * 0.8, effTile * 0.08, 2);
          }
        } else if (oTile === TILES.BRIDGE_NS || gTile === TILES.BRIDGE_NS) {
          // B_NS Overhead spans East-West
          ctx.fillStyle = theme.bridgeOverhead;
          ctx.fillRect(px, py + effTile * 0.12, effTile, effTile * 0.76);
          ctx.fillStyle = theme.bridgeRailing;
          ctx.fillRect(px, py + effTile * 0.10, effTile, effTile * 0.08);
          ctx.fillRect(px, py + effTile * 0.82, effTile, effTile * 0.08);
          if (is25D) {
            // 3D vertical railing posts
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.fillRect(px + effTile * 0.2, py + effTile * 0.10, 2, effTile * 0.08);
            ctx.fillRect(px + effTile * 0.8, py + effTile * 0.10, 2, effTile * 0.08);
            ctx.fillRect(px + effTile * 0.2, py + effTile * 0.82, 2, effTile * 0.08);
            ctx.fillRect(px + effTile * 0.8, py + effTile * 0.82, 2, effTile * 0.08);
          }
        }
        ctx.restore();
      }

      // Grid lines (subtle in 2.5D, standard in 2D)
      ctx.strokeStyle = is25D ? (theme.floorGrid || 'rgba(255, 255, 255, 0.04)') : (theme.floorGrid || 'rgba(255, 255, 255, 0.06)');
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, effTile, effTile);
    }
  }

  // 3. Render Spawn (S), Test Spawn (T), and Exit (E)
  if (canvas.level.spawn) {
    const sz = canvas.level.spawn.elevation ?? canvas.level.spawn.z ?? 0;
    const isSpawnActive = (canvas.activeLayer === LAYERS.OVERHEAD && sz === 1) || (canvas.activeLayer === LAYERS.GROUND && sz === 0);
    if (isSpawnActive || canvas.layerViewMode !== 'solo') {
      ctx.save();
      if (!isSpawnActive && canvas.layerViewMode !== 'all') {
        ctx.globalAlpha = canvas.layerOpacity || 0.35;
      }
      const spX = canvas.level.spawn.x * effTile;
      const spY = canvas.level.spawn.y * effTile;
      if (is25D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(spX + effTile / 2, spY + effTile * 0.65, effTile * 0.32, effTile * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(spX + effTile / 2, spY + effTile / 2, effTile * 0.36, 0, Math.PI * 2);
      ctx.fill();

      const spStyle = canvas.level.spawn.style || 'stairs_down';
      let spIcon = '🪜';
      if (spStyle === 'portal') spIcon = '🌀';
      else if (spStyle === 'archway') spIcon = '🏛️';
      else if (spStyle === 'pentagram') spIcon = '🔯';
      else if (spStyle === 'camp') spIcon = '⛺';

      ctx.fillStyle = '#022014';
      ctx.font = `bold ${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spIcon, spX + effTile / 2, spY + effTile / 2);
      ctx.restore();
    }
  }

  if (canvas.level.testSpawn) {
    const tsz = canvas.level.testSpawn.elevation ?? canvas.level.testSpawn.z ?? 0;
    const isTestActive = (canvas.activeLayer === LAYERS.OVERHEAD && tsz === 1) || (canvas.activeLayer === LAYERS.GROUND && tsz === 0);
    if (isTestActive || canvas.layerViewMode !== 'solo') {
      ctx.save();
      if (!isTestActive && canvas.layerViewMode !== 'all') {
        ctx.globalAlpha = canvas.layerOpacity || 0.35;
      }
      const tspX = canvas.level.testSpawn.x * effTile;
      const tspY = canvas.level.testSpawn.y * effTile;
      if (is25D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(tspX + effTile / 2, tspY + effTile * 0.65, effTile * 0.32, effTile * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tspX + effTile / 2, tspY + effTile / 2, effTile * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, effTile * 0.38)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🧪', tspX + effTile / 2, tspY + effTile / 2);
      ctx.restore();
    }
  }

  if (canvas.level.exit) {
    const ez = canvas.level.exit.elevation ?? canvas.level.exit.z ?? 0;
    const isExitActive = (canvas.activeLayer === LAYERS.OVERHEAD && ez === 1) || (canvas.activeLayer === LAYERS.GROUND && ez === 0);
    if (isExitActive || canvas.layerViewMode !== 'solo') {
      ctx.save();
      if (!isExitActive && canvas.layerViewMode !== 'all') {
        ctx.globalAlpha = canvas.layerOpacity || 0.35;
      }
      const exX = canvas.level.exit.x * effTile;
      const exY = canvas.level.exit.y * effTile;
      if (is25D) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(exX + effTile / 2, exY + effTile * 0.68, effTile * 0.36, effTile * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const pOuter = theme.portalOuter || '#0284c7';
      const pInner = theme.portalInner || '#38bdf8';

      ctx.fillStyle = pOuter;
      ctx.beginPath();
      ctx.arc(exX + effTile / 2, exY + effTile / 2, effTile * 0.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pInner;
      ctx.beginPath();
      ctx.arc(exX + effTile / 2, exY + effTile / 2, effTile * 0.22, 0, Math.PI * 2);
      ctx.fill();

      const exStyle = canvas.level.exit.style || 'portal';
      let exIcon = '🌀';
      if (exStyle === 'stairs_up' || exStyle === 'stairs') exIcon = '🪜';
      else if (exStyle === 'archway') exIcon = '🏛️';
      else if (exStyle === 'chest') exIcon = '🎁';
      else if (exStyle === 'shrine') exIcon = '⛩️';

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(exIcon, exX + effTile / 2, exY + effTile / 2);
      ctx.restore();
    }
  }

  // 4. Render Entities (Keys, Doors, Levers)
  for (const entity of (canvas.level.entities || [])) {
    const ez = entity.z ?? entity.elevation ?? 0;
    const isEntityActive = (canvas.activeLayer === LAYERS.OVERHEAD && ez === 1) || (canvas.activeLayer === LAYERS.GROUND && ez === 0);
    if (!isEntityActive && canvas.layerViewMode === 'solo') {
      continue;
    }

    const enX = entity.x * effTile;
    const enY = entity.y * effTile;

    ctx.save();
    if (!isEntityActive && canvas.layerViewMode !== 'all') {
      ctx.globalAlpha = canvas.layerOpacity || 0.35;
    }
    if (is25D) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(enX + effTile / 2, enY + effTile * 0.65, effTile * 0.28, effTile * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (entity.type === ENTITY_TYPES.KEY) {
      ctx.fillStyle = entity.color || '#fbbf24';
      ctx.shadowColor = entity.color || '#fbbf24';
      ctx.shadowBlur = entity.glowEffect === 'subtle' ? 4 : (entity.glowEffect === 'pulse' ? 12 : 8);
      ctx.beginPath();
      ctx.arc(enX + effTile / 2, enY + effTile / 2, effTile * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      let kIcon = '🔑';
      if (entity.style === 'ornate') kIcon = '🗝️';
      else if (entity.style === 'crystal') kIcon = '💎';
      else if (entity.style === 'orb') kIcon = '🔮';
      else if (entity.style === 'relic') kIcon = '👑';
      else if (entity.style === 'skull') kIcon = '💀';

      ctx.fillStyle = '#000000';
      ctx.font = `${Math.max(9, effTile * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kIcon, enX + effTile / 2, enY + effTile / 2);
    } else if (entity.type === ENTITY_TYPES.DOOR) {
      ctx.strokeStyle = entity.color || '#fbbf24';
      ctx.shadowColor = entity.color || '#fbbf24';
      ctx.shadowBlur = 6;
      ctx.lineWidth = 3;
      ctx.strokeRect(enX + 4, enY + 4, effTile - 8, effTile - 8);
      ctx.shadowBlur = 0;
      ctx.fillStyle = entity.color || '#fbbf24';

      let dIcon = '🚪';
      if (entity.style === 'portcullis') dIcon = '🏰';
      else if (entity.style === 'laser_barrier') dIcon = '⚡';
      else if (entity.style === 'magic_seal') dIcon = '🔯';
      else if (entity.style === 'crystal_spikes') dIcon = '💠';
      else if (entity.style === 'vault_hatch') dIcon = '🔒';

      ctx.font = `${Math.max(9, effTile * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dIcon, enX + effTile / 2, enY + effTile / 2);
    } else if (entity.type === ENTITY_TYPES.LEVER) {
      ctx.fillStyle = entity.state ? '#34d399' : '#94a3b8';
      ctx.fillRect(enX + effTile * 0.2, enY + effTile * 0.3, effTile * 0.6, effTile * 0.4);
      ctx.fillStyle = '#ffffff';

      let lIcon = '🕹️';
      if (entity.style === 'pressure_pedestal') lIcon = '🔘';
      else if (entity.style === 'crystal_switch') lIcon = '🔮';
      else if (entity.style === 'runic_plate') lIcon = '📜';
      else if (entity.style === 'cog_wheel') lIcon = '⚙️';

      ctx.font = `${Math.max(9, effTile * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lIcon, enX + effTile / 2, enY + effTile / 2);

      // Draw Lever Wiring Target Lines
      for (const t of (entity.targets || [])) {
        const tX = t.x * effTile + effTile / 2;
        const tY = t.y * effTile + effTile / 2;
        ctx.strokeStyle = entity.state ? 'rgba(52, 211, 153, 0.8)' : 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(enX + effTile / 2, enY + effTile / 2);
        ctx.lineTo(tX, tY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target node marker
        ctx.fillStyle = entity.state ? '#34d399' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(tX, tY, effTile * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (entity.type === ENTITY_TYPES.PEDESTAL) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.fillRect(enX + effTile * 0.15, enY + effTile * 0.2, effTile * 0.7, effTile * 0.6);
      ctx.strokeRect(enX + effTile * 0.15, enY + effTile * 0.2, effTile * 0.7, effTile * 0.6);

      // Pedestal inner socket
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(enX + effTile * 0.25, enY + effTile * 0.3, effTile * 0.5, effTile * 0.35);

      let pIcon = '🏛️';
      if (entity.item?.symbol) {
        pIcon = entity.item.symbol;
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = `${Math.max(9, effTile * 0.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pIcon, enX + effTile / 2, enY + effTile / 2);

      // Target Door indicator line if configured
      if (entity.targetDoorId) {
        const targetDoor = (canvas.level.entities || []).find(e => e.id === entity.targetDoorId);
        if (targetDoor) {
          const tdX = targetDoor.x * effTile + effTile / 2;
          const tdY = targetDoor.y * effTile + effTile / 2;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(enX + effTile / 2, enY + effTile / 2);
          ctx.lineTo(tdX, tdY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    } else if (entity.type === ENTITY_TYPES.RIDDLE_ITEM) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
      ctx.beginPath();
      ctx.arc(enX + effTile / 2, enY + effTile / 2, effTile * 0.32, 0, Math.PI * 2);
      ctx.fill();

      const icon = entity.symbol || '🦅';
      ctx.fillStyle = '#fbbf24';
      ctx.font = `${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, enX + effTile / 2, enY + effTile / 2);
    } else if (entity.type === ENTITY_TYPES.CHECKPOINT) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.arc(enX + effTile / 2, enY + effTile / 2, effTile * 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚩', enX + effTile / 2, enY + effTile / 2);
    } else if (entity.type === ENTITY_TYPES.NOTE) {
      ctx.font = `${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('📜', enX + effTile / 2, enY + effTile / 2);
    } else if (entity.type === ENTITY_TYPES.BONUS_ITEM) {
      ctx.font = `${Math.max(9, effTile * 0.38)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💎', enX + effTile / 2, enY + effTile / 2);
    }
    ctx.restore();
  }

  // Active Lever Wiring Target Picker Line
  if (canvas.currentTool === 'pick_target' && canvas.wiringLever && canvas.hoverGridPos.x >= 0) {
    const lx = canvas.wiringLever.x * effTile + effTile / 2;
    const ly = canvas.wiringLever.y * effTile + effTile / 2;
    const hx = canvas.hoverGridPos.x * effTile + effTile / 2;
    const hy = canvas.hoverGridPos.y * effTile + effTile / 2;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 5. Render Hover / Cursor Box (Reflects Active Brush Size)
  const hx = canvas.hoverGridPos.x;
  const hy = canvas.hoverGridPos.y;
  if (hx >= 0 && hx < mazeW && hy >= 0 && hy < mazeH) {
    if ((canvas.currentTool === 'pencil' || canvas.currentTool === 'eraser' || canvas.currentTool === 'line') && canvas.brushSize > 1) {
      const brushCells = canvas.getBrushCoordinates(hx, hy, canvas.brushSize);
      ctx.save();
      ctx.strokeStyle = canvas.currentTool === 'eraser' ? '#f43f5e' : (canvas.currentTool === 'line' ? '#a855f7' : '#38bdf8');
      ctx.fillStyle = canvas.currentTool === 'eraser' ? 'rgba(244, 63, 94, 0.15)' : 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 2;
      for (const c of brushCells) {
        ctx.fillRect(c.x * effTile, c.y * effTile, effTile, effTile);
        ctx.strokeRect(c.x * effTile, c.y * effTile, effTile, effTile);
      }
      ctx.restore();
    } else {
      ctx.strokeStyle = canvas.currentTool === 'pick_target' ? '#34d399' : (canvas.currentTool === 'move' ? '#f59e0b' : (canvas.currentTool === 'line' ? '#a855f7' : (canvas.currentTool === 'eraser' ? '#f43f5e' : (canvas.currentTool === 'prefab' ? '#c084fc' : '#38bdf8'))));
      ctx.lineWidth = 2;
      ctx.strokeRect(hx * effTile, hy * effTile, effTile, effTile);
    }
  }

  // Prefab Hover Ghost Preview (BL-20)
  if (canvas.currentTool === 'prefab' && canvas.selectedPrefab && hx >= 0 && hy >= 0) {
    const prefab = PREFABS[canvas.selectedPrefab] || getCustomPrefab(canvas.selectedPrefab);
    if (prefab) {
      ctx.save();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(hx * effTile, hy * effTile, prefab.width * effTile, prefab.height * effTile);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.12)';
      ctx.fillRect(hx * effTile, hy * effTile, prefab.width * effTile, prefab.height * effTile);

      // Render preview tiles
      for (let dy = 0; dy < prefab.height; dy++) {
        for (let dx = 0; dx < prefab.width; dx++) {
          const px = (hx + dx) * effTile;
          const py = (hy + dy) * effTile;
          const t = prefab.layers.ground?.[dy]?.[dx];
          if (t === 1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.fillRect(px, py, effTile, effTile);
          } else if (t === TILES.BRIDGE_EW || t === TILES.BRIDGE_NS) {
            ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
            ctx.fillRect(px, py, effTile, effTile);
          } else if (canvas.isRamp(t)) {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.fillRect(px, py, effTile, effTile);
          }
        }
      }

      // Preview entity icons
      ctx.font = `${Math.max(10, effTile * 0.45)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ent of prefab.entities) {
        const ex = (hx + ent.relX) * effTile + effTile / 2;
        const ey = (hy + ent.relY) * effTile + effTile / 2;
        let icon = '📦';
        if (ent.type === 'door') icon = '🚪';
        else if (ent.type === 'key') icon = '🔑';
        else if (ent.type === 'lever') icon = '🕹️';
        else if (ent.type === 'pedestal') icon = '🏛️';
        else if (ent.type === 'riddle_item') icon = ent.symbol || '🦅';
        else if (ent.type === 'wall_decor') icon = '🔥';
        ctx.fillText(icon, ex, ey);
      }

      ctx.restore();
    }
  }

  // 6. Render Dragging Object Preview Overlay
  if (canvas.isDraggingObject && canvas.draggedObject) {
    const { origX, origY, currentX, currentY, name, icon, color } = canvas.draggedObject;
    const ox = origX * effTile + effTile / 2;
    const oy = origY * effTile + effTile / 2;
    const cx = currentX * effTile + effTile / 2;
    const cy = currentY * effTile + effTile / 2;

    ctx.save();

    // Origin Ghost Marker
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(origX * effTile + 2, origY * effTile + 2, effTile - 4, effTile - 4);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
    ctx.fillRect(origX * effTile + 2, origY * effTile + 2, effTile - 4, effTile - 4);

    // Connecting Path Vector
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Destination Glowing Target Box
    ctx.strokeStyle = '#34d399';
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3;
    ctx.strokeRect(currentX * effTile, currentY * effTile, effTile, effTile);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.fillRect(currentX * effTile, currentY * effTile, effTile, effTile);
    ctx.shadowBlur = 0;

    // Floating Entity Icon
    ctx.fillStyle = color || '#38bdf8';
    ctx.font = `${Math.max(12, effTile * 0.55)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon || '📍', cx, cy);

    // Coordinates Floating Badge above destination cell
    const badgeText = `${name} ➔ (${currentX}, ${currentY})`;
    ctx.font = 'bold 11px monospace';
    const textMetrics = ctx.measureText(badgeText);
    const textW = textMetrics.width + 12;
    const textH = 20;
    const badgeX = cx - textW / 2;
    const badgeY = currentY * effTile - 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, textW, textH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, cx, badgeY + textH / 2);

    ctx.restore();
  }

  // 7. Render Line / Wall Drawing Real-time Preview Overlay
  if (canvas.isDrawingLine && canvas.lineStartPos && canvas.hoverGridPos.x >= 0) {
    const x0 = canvas.lineStartPos.x;
    const y0 = canvas.lineStartPos.y;
    const x1 = canvas.hoverGridPos.x;
    const y1 = canvas.hoverGridPos.y;

    const sx = x0 * effTile + effTile / 2;
    const sy = y0 * effTile + effTile / 2;
    const ex = x1 * effTile + effTile / 2;
    const ey = y1 * effTile + effTile / 2;

    ctx.save();

    // Start Anchor Node Marker
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(sx, sy, effTile * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Guide Vector Line
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rasterized Line Stamped Cells Preview
    const linePts = canvas.getLineCoordinates(x0, y0, x1, y1);
    ctx.fillStyle = canvas.selectedTile === TILES.WALL ? 'rgba(168, 85, 247, 0.35)' : 'rgba(56, 189, 248, 0.35)';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.5;

    const renderedSet = new Set();
    for (const pt of linePts) {
      const stamp = canvas.getBrushCoordinates(pt.x, pt.y, canvas.brushSize);
      for (const cell of stamp) {
        const key = `${cell.x},${cell.y}`;
        if (!renderedSet.has(key)) {
          renderedSet.add(key);
          ctx.fillRect(cell.x * effTile, cell.y * effTile, effTile, effTile);
          ctx.strokeRect(cell.x * effTile, cell.y * effTile, effTile, effTile);
        }
      }
    }

    // Floating Line Metric Badge
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const length = Math.max(dx, dy) + 1;
    const lineBadge = `Line (${x0},${y0}) ➔ (${x1},${y1}) | ${length} tiles [${canvas.brushSize}x${canvas.brushSize}]`;
    ctx.font = 'bold 11px monospace';
    const m = ctx.measureText(lineBadge);
    const bW = m.width + 14;
    const bH = 22;
    const bX = ex - bW / 2;
    const bY = y1 * effTile - 26;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bX, bY, bW, bH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3e8ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lineBadge, ex, bY + bH / 2);

    ctx.restore();
  }

  // 8. Render Diagnostic Issue Pin Overlay (BL-75)
  if (canvas.diagnosticPin) {
    const { x: px, y: py, message, type } = canvas.diagnosticPin;
    const sx = px * effTile + effTile / 2;
    const sy = py * effTile + effTile / 2;
    const isErr = type === 'error';
    const pinColor = isErr ? '#f43f5e' : '#f59e0b';
    const pinBg = isErr ? 'rgba(244, 63, 94, 0.28)' : 'rgba(245, 158, 11, 0.28)';

    ctx.save();

    // Outer pulsing beacon ring
    ctx.strokeStyle = pinColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = pinColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(sx, sy, effTile * 0.75, 0, Math.PI * 2);
    ctx.stroke();

    // Filled target tile box
    ctx.fillStyle = pinBg;
    ctx.fillRect(px * effTile, py * effTile, effTile, effTile);
    ctx.strokeRect(px * effTile, py * effTile, effTile, effTile);

    // Center crosshairs
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - effTile * 0.4, sy); ctx.lineTo(sx + effTile * 0.4, sy);
    ctx.moveTo(sx, sy - effTile * 0.4); ctx.lineTo(sx, sy + effTile * 0.4);
    ctx.stroke();

    // Center pin glyph
    ctx.shadowBlur = 0;
    ctx.font = `${Math.max(14, effTile * 0.6)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isErr ? '📍' : '⚠️', sx, sy);

    // Floating issue description tooltip badge above tile
    const badgeText = `${isErr ? '❌ Error' : '⚠️ Warn'} (${px}, ${py}): ${message}`;
    ctx.font = 'bold 11px monospace';
    const textMetrics = ctx.measureText(badgeText);
    const textW = Math.min(360, textMetrics.width + 16);
    const textH = 22;
    const badgeX = sx - textW / 2;
    const badgeY = py * effTile - 28;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = pinColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, textW, textH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let displayText = badgeText;
    if (textMetrics.width > 340) {
      displayText = badgeText.slice(0, 48) + '...';
    }
    ctx.fillText(displayText, sx, badgeY + textH / 2);

    ctx.restore();
  }

  ctx.restore();
}
