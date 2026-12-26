/**
 * Editor Canvas Tools & Geometry Helpers (BL-132, ADR-007)
 * Brush/line coordinate math, object picking, tool application, and flood fill.
 */

import { TILES, LAYERS, ENTITY_TYPES } from '../../core/constants.js';
import { PREFABS, stampPrefab, getCustomPrefab } from '../prefabs.js';
import { applySuggestedPortalArchitecture } from '../inspector/architecture-assistant.js';

export function getBrushCoordinates(canvas, centerX, centerY, size = canvas.brushSize) {
  const coords = [];
  const radius = Math.floor(size / 2);
  const { width, height } = canvas.level.dimensions;

  const xStart = size % 2 === 1 ? centerX - radius : centerX - radius;
  const xEnd = size % 2 === 1 ? centerX + radius : centerX + radius - 1;
  const yStart = size % 2 === 1 ? centerY - radius : centerY - radius;
  const yEnd = size % 2 === 1 ? centerY + radius : centerY + radius - 1;

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      if (x >= 0 && x < width && y >= 0 && y < height) {
        coords.push({ x, y });
      }
    }
  }
  return coords;
}

/**
 * Bresenham Line Rasterization algorithm for straight and diagonal lines
 * @param {number} x0
 * @param {number} y0
 * @param {number} x1
 * @param {number} y1
 * @returns {Array<{x: number, y: number}>}
 */

export function getLineCoordinates(canvas, x0, y0, x1, y1) {
  const points = [];
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  let currX = x0;
  let currY = y0;

  while (true) {
    points.push({ x: currX, y: currY });
    if (currX === x1 && currY === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      currX += sx;
    }
    if (e2 < dx) {
      err += dx;
      currY += sy;
    }
  }

  return points;
}

/**
 * Set explicit zoom level
 * @param {number} newZoom
 */

export function findObjectAt(canvas, gridX, gridY) {
  // 1. Check runtime entities
  const entity = (canvas.level.entities || []).find(e => e.x === gridX && e.y === gridY);
  if (entity) {
    let icon = '📦';
    let color = entity.color || '#fbbf24';
    if (entity.type === 'key') icon = '🔑';
    else if (entity.type === 'door') icon = '🚪';
    else if (entity.type === 'lever') { icon = '🕹️'; color = '#34d399'; }
    else if (entity.type === 'pedestal') { icon = '🏛️'; color = '#94a3b8'; }
    else if (entity.type === 'riddle_item') { icon = entity.symbol || '🦅'; color = '#f59e0b'; }
    else if (entity.type === 'checkpoint') { icon = '🚩'; color = '#38bdf8'; }
    else if (entity.type === 'note') { icon = '📜'; color = '#e2e8f0'; }
    else if (entity.type === 'bonus_item') { icon = '💎'; color = '#a855f7'; }

    return {
      type: 'entity',
      ref: entity,
      name: entity.name || (entity.type.charAt(0).toUpperCase() + entity.type.slice(1)),
      color,
      icon,
      x: entity.x,
      y: entity.y,
      z: entity.z ?? entity.elevation ?? 0,
      elevation: entity.z ?? entity.elevation ?? 0,
    };
  }

  // 2. Check Player Spawn
  if (canvas.level.spawn && canvas.level.spawn.x === gridX && canvas.level.spawn.y === gridY) {
    return {
      type: 'spawn',
      ref: canvas.level.spawn,
      name: 'Spawn Point',
      color: '#34d399',
      icon: '🟢',
      x: canvas.level.spawn.x,
      y: canvas.level.spawn.y,
      z: canvas.level.spawn.z ?? canvas.level.spawn.elevation ?? 0,
      elevation: canvas.level.spawn.z ?? canvas.level.spawn.elevation ?? 0,
    };
  }

  // 3. Check Test Spawn
  if (canvas.level.testSpawn && canvas.level.testSpawn.x === gridX && canvas.level.testSpawn.y === gridY) {
    return {
      type: 'test_spawn',
      ref: canvas.level.testSpawn,
      name: 'Test Spawn',
      color: '#f43f5e',
      icon: '🧪',
      x: canvas.level.testSpawn.x,
      y: canvas.level.testSpawn.y,
      z: canvas.level.testSpawn.z ?? canvas.level.testSpawn.elevation ?? 0,
      elevation: canvas.level.testSpawn.z ?? canvas.level.testSpawn.elevation ?? 0,
    };
  }

  // 4. Check Exit Portal
  if (canvas.level.exit && canvas.level.exit.x === gridX && canvas.level.exit.y === gridY) {
    return {
      type: 'exit',
      ref: canvas.level.exit,
      name: 'Exit Portal',
      color: '#0284c7',
      icon: '🌀',
      x: canvas.level.exit.x,
      y: canvas.level.exit.y,
      z: canvas.level.exit.z ?? canvas.level.exit.elevation ?? 0,
      elevation: canvas.level.exit.z ?? canvas.level.exit.elevation ?? 0,
    };
  }

  return null;
}

/**
 * Set selected palette tile
 * @param {*} tile
 */

export function applyToolAt(canvas, gridX, gridY, shouldRender = true) {
  const { width, height } = canvas.level.dimensions;
  if (gridX < 0 || gridX >= width || gridY < 0 || gridY >= height) return;

  // Pick Target Mode for Lever Wiring
  if (canvas.currentTool === 'pick_target') {
    if (canvas.onTargetTilePicked && canvas.wiringLever) {
      canvas.onTargetTilePicked(canvas.wiringLever, gridX, gridY, canvas.activeLayer);
    }
    canvas.cancelTargetPickMode();
    return;
  }

  // Select Tool: open inspector for clicked entity, spawn, or exit
  if (canvas.currentTool === 'select') {
    const obj = canvas.findObjectAt(gridX, gridY);
    if (obj && canvas.onEntityClick) {
      canvas.onEntityClick(obj.type === 'entity' ? obj.ref : { type: obj.type, ...obj.ref, x: gridX, y: gridY });
    }
    return;
  }

  // Prefab Stamping (BL-20)
  if (canvas.currentTool === 'prefab' && canvas.selectedPrefab) {
    const res = stampPrefab(canvas.level, canvas.selectedPrefab, gridX, gridY);
    if (res.success && canvas.onTilePaint) {
      canvas.onTilePaint();
    }
    if (shouldRender) canvas.render();
    return;
  }

  // Special Entity Placement
  if (canvas.selectedEntity) {
    if (canvas.selectedEntity === 'spawn') {
      canvas.level.spawn = { x: gridX, y: gridY, elevation: canvas.activeLayer === LAYERS.OVERHEAD ? 1 : 0 };
      const suggestion = applySuggestedPortalArchitecture(canvas.level, canvas.level.spawn, 'spawn');
      canvas.onArchitectureSuggested?.({ kind: 'spawn', x: gridX, y: gridY, suggestion });
    } else if (canvas.selectedEntity === 'test_spawn') {
      canvas.level.testSpawn = { x: gridX, y: gridY, elevation: canvas.activeLayer === LAYERS.OVERHEAD ? 1 : 0 };
    } else if (canvas.selectedEntity === 'exit') {
      canvas.level.exit = { x: gridX, y: gridY };
      const suggestion = applySuggestedPortalArchitecture(canvas.level, canvas.level.exit, 'exit');
      canvas.onArchitectureSuggested?.({ kind: 'exit', x: gridX, y: gridY, suggestion });
    } else if (
      canvas.selectedEntity.startsWith('key') ||
      canvas.selectedEntity.startsWith('door') ||
      canvas.selectedEntity === 'lever' ||
      canvas.selectedEntity === 'pedestal' ||
      canvas.selectedEntity === 'riddle_item' ||
      canvas.selectedEntity === 'checkpoint' ||
      canvas.selectedEntity === 'note' ||
      canvas.selectedEntity === 'bonus_item'
    ) {
      // Remove existing entity at tile if any
      canvas.level.entities = (canvas.level.entities || []).filter(e => !(e.x === gridX && e.y === gridY));

      const baseType = canvas.selectedEntity.startsWith('key')
        ? 'key'
        : canvas.selectedEntity.startsWith('door')
        ? 'door'
        : canvas.selectedEntity;
      const newId = `${baseType}_${gridX}_${gridY}`;
      const newEntity = {
        id: newId,
        type: baseType,
        x: gridX,
        y: gridY,
        elevation: canvas.activeLayer === LAYERS.OVERHEAD ? 1 : 0,
      };

      const presetColor = canvas.selectedEntityData?.color;
      const presetName = canvas.selectedEntityData?.name;
      const presetSymbol = canvas.selectedEntityData?.symbol;
      const presetItemType = canvas.selectedEntityData?.itemType;
      const presetStyle = canvas.selectedEntityData?.style;

      if (baseType === 'key') {
        newEntity.color = presetColor || '#fbbf24';
        newEntity.name = presetName || 'Key';
      } else if (baseType === 'door') {
        newEntity.color = presetColor || '#fbbf24';
        newEntity.requiresKey = canvas.selectedEntityData?.requiresKey || '';
      } else if (baseType === 'lever') {
        newEntity.state = false;
        newEntity.targets = [];
      } else if (baseType === 'pedestal') {
        newEntity.riddleHint = 'A stone pedestal awaits a sacred offering.';
        newEntity.acceptedItemId = '';
        newEntity.puzzleGroupId = 'pedestal_group_1';
        newEntity.targetDoorId = '';
        newEntity.styleId = presetStyle || 'pedestal_stone';
      } else if (baseType === 'riddle_item') {
        newEntity.symbol = presetSymbol || '🦅';
        newEntity.itemType = presetItemType || 'falcon_statue';
        newEntity.name = presetName || 'Falcon Statue';
        newEntity.description = `A heavy carved ${presetName || 'statue'}.`;
        newEntity.styleId = presetStyle || 'statue_falcon';
      } else if (baseType === 'checkpoint') {
        newEntity.name = 'Sanctuary Beacon';
        newEntity.active = false;
      } else if (baseType === 'note') {
        newEntity.title = 'Carved Inscription';
        newEntity.text = 'The ancient stone whispers of forgotten secrets.';
        newEntity.artStyle = 'wall_tablet';
      } else if (baseType === 'bonus_item') {
        newEntity.points = 100;
        newEntity.itemType = 'gem_sapphire';
      }

      canvas.level.entities.push(newEntity);
    }

    if (canvas.onTilePaint) canvas.onTilePaint();
    if (shouldRender) canvas.render();
    return;
  }

  // Fill Bucket Tool
  if (canvas.currentTool === 'fill') {
    const initialVal = canvas.level.layers[canvas.activeLayer][gridY][gridX];
    if (initialVal !== canvas.selectedTile) {
      canvas.floodFill(gridX, gridY, canvas.selectedTile);
      if (canvas.onTilePaint) canvas.onTilePaint();
      if (shouldRender) canvas.render();
    }
    return;
  }

  // Eraser Tool (Supports Brush Sizes 1x1 to 5x5)
  if (canvas.currentTool === 'eraser') {
    const stamp = canvas.getBrushCoordinates(gridX, gridY, canvas.brushSize);
    let changed = false;
    for (const pt of stamp) {
      const curr = canvas.level.layers[canvas.activeLayer][pt.y]?.[pt.x];
      const hasEnt = (canvas.level.entities || []).some(e => e.x === pt.x && e.y === pt.y);
      if (curr !== 0 || hasEnt) {
        if (canvas.level.layers[canvas.activeLayer][pt.y]) {
          canvas.level.layers[canvas.activeLayer][pt.y][pt.x] = 0;
        }
        canvas.level.entities = (canvas.level.entities || []).filter(e => !(e.x === pt.x && e.y === pt.y));
        changed = true;
      }
    }
    if (changed) {
      canvas.hasModifiedStroke = true;
      if (shouldRender) canvas.render();
    }
    return;
  }

  // Pencil Tool (Supports Brush Sizes 1x1 to 5x5)
  const stamp = canvas.getBrushCoordinates(gridX, gridY, canvas.brushSize);
  let changed = false;
  for (const pt of stamp) {
    const currentVal = canvas.level.layers[canvas.activeLayer][pt.y]?.[pt.x];
    if (currentVal !== canvas.selectedTile) {
      if (canvas.level.layers[canvas.activeLayer][pt.y]) {
        canvas.level.layers[canvas.activeLayer][pt.y][pt.x] = canvas.selectedTile;
        if (canvas.selectedTile === TILES.WALL) {
          canvas.level.entities = (canvas.level.entities || []).filter(e => !(e.x === pt.x && e.y === pt.y));
        }
        changed = true;
      }
    }
  }
  if (changed) {
    canvas.hasModifiedStroke = true;
    if (shouldRender) canvas.render();
  }
}

/**
 * 4-Way Flood Fill Algorithm
 */

export function floodFill(canvas, startX, startY, targetVal) {
  const layer = canvas.level.layers[canvas.activeLayer];
  const { width, height } = canvas.level.dimensions;
  const initialVal = layer[startY][startX];

  if (initialVal === targetVal) return;

  const queue = [{ x: startX, y: startY }];
  const visited = new Set();

  while (queue.length > 0) {
    const { x, y } = queue.pop();
    const key = `${x},${y}`;
    if (visited.has(key)) continue;
    visited.add(key);

    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    if (layer[y][x] !== initialVal) continue;

    layer[y][x] = targetVal;

    queue.push({ x: x + 1, y });
    queue.push({ x: x - 1, y });
    queue.push({ x, y: y + 1 });
    queue.push({ x, y: y - 1 });
  }
}

/**
 * Render the editor grid and overlay
 */
