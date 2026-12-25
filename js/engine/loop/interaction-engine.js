/**
 * Casual Maze Game — GameLoop Sub-module: interaction-engine
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { ELEVATION, ENTITY_TYPES, isApproachAllowed } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';
import { Door } from '../../entities/door.js';
import { PuzzleGate } from '../../entities/puzzle-gate.js';
import { WallDecor } from '../../entities/wall-decor.js';
import { Pedestal } from '../../entities/pedestal.js';
import { StorageManager } from '../../core/storage.js';

/**
 * Retrieve all available interaction candidates adjacent to or at player's location (BL-85).
 * Respects entity directional interaction restrictions (interactDirections) and elevation.
 * @returns {Array<{ id: string, index: number, type: string, label: string, name: string, icon: string, keyHint: string, x: number, y: number, entity?: object, canInteract: boolean }>}
 */
export function getAllAvailableInteractions(loop) {
  if (loop.interactionDispatcher) {
    return loop.interactionDispatcher.getAllAvailableInteractions();
  }
  if (!loop.player || loop.isPuzzleOpen || loop.isWon || loop.camera?.mode === 'freepan') return [];

  const px = loop.player.gridX;
  const py = loop.player.gridY;
  const pe = loop.player.elevation;


  const facingDx = loop.player.facing === 'east' ? 1 : (loop.player.facing === 'west' ? -1 : 0);
  const facingDy = loop.player.facing === 'south' ? 1 : (loop.player.facing === 'north' ? -1 : 0);
  const facingX = px + facingDx;
  const facingY = py + facingDy;

  const rawCandidates = [];

  // Helper to test if entity can be interacted with
  const canEntityInteract = (ent) => {
    if (!ent) return false;
    if (typeof ent.canInteract === 'function') {
      return ent.canInteract(px, py, pe);
    }
    if ((ent.elevation ?? ent.z ?? ELEVATION.GROUND) !== pe) return false;
    const dist = Math.abs(ent.x - px) + Math.abs(ent.y - py);
    if (dist > 1) return false;
    return isApproachAllowed(ent.x, ent.y, px, py, ent.interactDirections);
  };

  // 1. Locked PuzzleGate
  for (const g of loop.entities) {
    if (g.type === ENTITY_TYPES.PUZZLE_GATE && !g.isUnlocked && canEntityInteract(g)) {
      rawCandidates.push({
        id: g.id || `puzzle_gate_${g.x}_${g.y}`,
        type: 'puzzle_gate',
        label: g.name ? `Solve ${g.name}` : 'Solve Seal',
        name: g.name || 'Puzzle Seal',
        icon: '🧩',
        x: g.x,
        y: g.y,
        elevation: g.elevation ?? ELEVATION.GROUND,
        entity: g,
        canInteract: true,
      });
    }
  }

  // 2. Pedestals
  for (const ped of loop.entities) {
    if (ped.type === ENTITY_TYPES.PEDESTAL && canEntityInteract(ped)) {
      const hasCarried = loop.player.hasCarriedRiddleItem();
      let label = `Inspect ${ped.name || 'Pedestal'}`;
      let icon = '🦅';
      if (hasCarried && !ped.slottedItem) {
        label = `Place ${loop.player.carriedRiddleItem.name || 'Relic'}`;
        icon = '📥';
      } else if (!hasCarried && ped.slottedItem) {
        label = `Take ${ped.slottedItem.name || 'Relic'}`;
        icon = '📤';
      }
      rawCandidates.push({
        id: ped.id || `pedestal_${ped.x}_${ped.y}`,
        type: 'pedestal',
        label,
        name: ped.name || 'Pedestal',
        icon,
        x: ped.x,
        y: ped.y,
        elevation: ped.elevation ?? ELEVATION.GROUND,
        entity: ped,
        canInteract: true,
      });
    }
  }

  // 3. Levers
  for (const lever of loop.entities) {
    if ((lever.type === 'lever' || lever.type === ENTITY_TYPES.LEVER) && canEntityInteract(lever)) {
      rawCandidates.push({
        id: lever.id || `lever_${lever.x}_${lever.y}`,
        type: 'lever',
        label: lever.state ? `Switch Off (${lever.name || 'Switch'})` : `Pull ${lever.name || 'Switch'}`,
        name: lever.name || 'Switch',
        icon: '🕹️',
        x: lever.x,
        y: lever.y,
        elevation: lever.elevation ?? ELEVATION.GROUND,
        entity: lever,
        canInteract: true,
      });
    }
  }

  // 4. Signposts (BL-176, BL-188)
  for (const s of loop.entities) {
    if (s.type === ENTITY_TYPES.SIGNPOST && !s.collected && !s.isCollected && !s.read && canEntityInteract(s)) {
      rawCandidates.push({
        id: s.id || `signpost_${s.x}_${s.y}`,
        type: 'signpost',
        label: s.title ? `Collect "${s.title}"` : 'Collect Folio',
        name: s.title || "Architect's Folio",
        icon: '📜',
        x: s.x,
        y: s.y,
        elevation: s.elevation ?? ELEVATION.GROUND,
        entity: s,
        canInteract: true,
      });
    }
  }

  // 5. WallDecor
  for (const d of loop.entities) {
    if (d.type === ENTITY_TYPES.WALL_DECOR && canEntityInteract(d)) {
      const icon = d.decorType === 'note' ? '📝' : (d.decorType === 'painting' ? '🖼️' : '🏛️');
      rawCandidates.push({
        id: d.id || `wall_decor_${d.x}_${d.y}`,
        type: 'wall_decor',
        label: d.title ? `Examine "${d.title}"` : 'Examine Lore',
        name: d.title || 'Wall Lore',
        icon,
        x: d.x,
        y: d.y,
        elevation: d.elevation ?? ELEVATION.GROUND,
        entity: d,
        canInteract: true,
      });
    }
  }

  // 6. Floor RiddleItems
  for (const item of loop.entities) {
    if (item.type === ENTITY_TYPES.RIDDLE_ITEM && !item.isCarried && !item.isSlotted && canEntityInteract(item)) {
      rawCandidates.push({
        id: item.id || `riddle_item_${item.x}_${item.y}`,
        type: 'riddle_item',
        label: loop.player.hasCarriedRiddleItem() ? `Swap for ${item.name || 'Relic'}` : `Pick Up ${item.name || 'Relic'}`,
        name: item.name || 'Relic',
        icon: '🗿',
        x: item.x,
        y: item.y,
        elevation: item.elevation ?? ELEVATION.GROUND,
        entity: item,
        canInteract: true,
      });
    }
  }

  // 7. Doors
  for (const d of loop.entities) {
    if (d.type === ENTITY_TYPES.DOOR && !d.isOpen && canEntityInteract(d)) {
      const hasKey = loop.player.hasKey(d.requiresKey);
      rawCandidates.push({
        id: d.id || `door_${d.x}_${d.y}`,
        type: 'door',
        label: hasKey ? `Unlock ${d.name || 'Door'}` : `Locked (${d.name || 'Door'})`,
        name: d.name || 'Door',
        icon: hasKey ? '🗝️' : '🔒',
        x: d.x,
        y: d.y,
        elevation: d.elevation ?? ELEVATION.GROUND,
        entity: d,
        canInteract: hasKey,
      });
    }
  }

  // 8. Exit
  const exit = loop.getMatchingExit(px, py, pe);
  if (exit) {
    rawCandidates.push({
      id: `exit_${px}_${py}`,
      type: 'exit',
      label: exit.targetRoom ? 'Proceed to Room' : 'Exit Portal',
      name: exit.targetRoom ? 'Room Portal' : 'Maze Exit',
      icon: '🌀',
      x: px,
      y: py,
      elevation: pe,
      exit,
      canInteract: true,
    });
  }

  // Sort candidates:
  // 0: in front of player (facingX, facingY)
  // 1: on player's tile (px, py)
  // 2: adjacent on sides or behind
  rawCandidates.sort((a, b) => {
    const aFacing = (a.x === facingX && a.y === facingY) ? 0 : ((a.x === px && a.y === py) ? 1 : 2);
    const bFacing = (b.x === facingX && b.y === facingY) ? 0 : ((b.x === px && b.y === py) ? 1 : 2);
    if (aFacing !== bFacing) return aFacing - bFacing;
    const aDist = Math.abs(a.x - px) + Math.abs(a.y - py);
    const bDist = Math.abs(b.x - px) + Math.abs(b.y - py);
    return aDist - bDist;
  });

  // Assign indices (1-based) and keyHints
  return rawCandidates.map((c, idx) => ({
    ...c,
    index: idx + 1,
    keyHint: rawCandidates.length > 1 ? String(idx + 1) : 'E',
  }));
}

/**
 * Get primary interactable entity or tile action available at or adjacent to player's current location (BL-42, BL-85)
 * @returns {{ type: string, label: string, icon: string, keyHint: string, x: number, y: number, canInteract: boolean, candidates: Array<object> }|null}
 */
export function getAvailableInteraction(loop) {
  const candidates = loop.getAllAvailableInteractions();
  if (!candidates || candidates.length === 0) return null;
  return { ...candidates[0], candidates };
}

/**
 * Check for available contextual interactions and invoke UI callbacks (BL-42, BL-85, BL-91)
 */
export function checkContextualInteraction(loop) {
  if (loop.interactionDispatcher) {
    return loop.interactionDispatcher.checkContextualInteraction();
  }
  if (typeof loop.uiCallbacks.onInteractionAvailable !== 'function') return;


  const candidates = loop.getAllAvailableInteractions();
  let interaction = null;
  let targetScreenPos = null;
  let playerScreenPos = null;
  let candidatesWithPos = [];

  if (loop.camera && loop.player) {
    playerScreenPos = loop.camera.worldToScreen(loop.player.worldX, loop.player.worldY, true);
  }

  if (candidates && candidates.length > 0) {
    candidatesWithPos = candidates.map(c => {
      let screenPos = null;
      if (loop.camera && c.x !== undefined && c.y !== undefined) {
        const tileTopLeft = loop.camera.tileToScreen ? loop.camera.tileToScreen(c.x, c.y) : loop.camera.worldToScreen(c.x * loop.camera.tileSize, c.y * loop.camera.tileSize, true);
        screenPos = {
          x: tileTopLeft.x + loop.camera.tileSize / 2,
          y: tileTopLeft.y + loop.camera.tileSize / 2,
        };
      }
      return { ...c, screenPos };
    });

    const primary = candidatesWithPos[0];
    targetScreenPos = primary.screenPos;
    interaction = { ...primary, candidates: candidatesWithPos, isDisambiguating: loop.isDisambiguating };
  } else {
    if (loop.isDisambiguating) {
      loop.isDisambiguating = false;
    }
  }

  loop.uiCallbacks.onInteractionAvailable(interaction, targetScreenPos || playerScreenPos, targetScreenPos, playerScreenPos, candidatesWithPos, loop.isDisambiguating);
}

/**
 * Open the puzzle modal overlay for a PuzzleGate
 * @param {PuzzleGate} puzzleGate
 */
export function openPuzzleGateModal(loop, puzzleGate) {
  if (loop.isPuzzleOpen) return;
  loop.isPuzzleOpen = true;

  loop.puzzleModal.open(
    puzzleGate,
    () => {
      loop.isPuzzleOpen = false;
      const gateWx = puzzleGate.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const gateWy = puzzleGate.y * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnParticles(gateWx, gateWy, puzzleGate.color || '#a855f7', 30);
      loop.renderer.spawnShockwave(gateWx, gateWy, puzzleGate.color || '#a855f7', 40);
      loop.renderer.spawnFloatingText(gateWx, gateWy, '✨ Seal Dissolved!', '#34d399');
      loop.notifyUI();
    },
    () => {
      loop.isPuzzleOpen = false;
    }
  );
}

/**
 * Execute an interaction candidate (BL-42, BL-85)
 * @param {object} candidate
 * @returns {boolean}
 */
export function executeInteraction(loop, candidate) {
  if (!candidate) return false;
  const entity = candidate.entity;

  if (candidate.type === 'puzzle_gate' || (entity && entity.type === ENTITY_TYPES.PUZZLE_GATE)) {
    loop.openPuzzleGateModal(entity);
    return true;
  }

  if (candidate.type === 'signpost' || candidate.type === 'architect_note' || (entity && (entity.type === ENTITY_TYPES.SIGNPOST || entity.type === 'architect_note'))) {
    const data = entity.readSign();
    entity.isCollected = true;
    entity.collected = true;
    data.levelId = loop.level?.id || '';
    data.levelTitle = loop.level?.title || '';
    data.chapter = loop.level?.chapter || '';
    data.zone = loop.level?.zone || '';
    data.coordString = entity.getCoordString ? entity.getCoordString() : `(${entity.x}, ${entity.y}, ${entity.z ?? 0})`;
    
    // Save permanently to the Architect's Codex (BL-176)
    StorageManager.saveArchitectFolio(data);

    loop.recordJournalEntry(data);
    if (loop.player && typeof loop.player.addFolio === 'function') {
      loop.player.addFolio(data);
    }

    // Despawn note entity from runtime active entities and level entities (BL-188)
    loop.entities = loop.entities.filter(e => e !== entity && e.id !== entity.id);
    if (loop.level && Array.isArray(loop.level.entities)) {
      loop.level.entities = loop.level.entities.filter(e => e !== entity && e.id !== entity.id);
    }

    loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY - 22, `📜 Collected: ${data.title}`, '#fbbf24');
    loop.renderer.spawnParticles(entity.x * loop.camera.tileSize + loop.camera.tileSize / 2, entity.y * loop.camera.tileSize + loop.camera.tileSize / 2, '#fbbf24', 20);
    loop.renderer.spawnShockwave(entity.x * loop.camera.tileSize + loop.camera.tileSize / 2, entity.y * loop.camera.tileSize + loop.camera.tileSize / 2, '#fbbf24', 24);
    
    globalEvents.emit('signpost:read', data);
    globalEvents.emit('folio:collected', data);
    if (loop.uiCallbacks.onSignpostRead) {
      loop.uiCallbacks.onSignpostRead(data);
    }
    loop.notifyUI();
    return true;
  }

  if (candidate.type === 'wall_decor' || (entity && entity.type === ENTITY_TYPES.WALL_DECOR)) {
    const data = entity.inspect();
    data.levelId = loop.level?.id || '';
    data.levelTitle = loop.level?.title || '';
    data.chapter = loop.level?.chapter || '';
    data.coordString = entity.getCoordString ? entity.getCoordString() : `(${entity.x}, ${entity.y}, ${entity.z ?? 0})`;
    loop.recordJournalEntry(data);
    const decorIcon = data.decorType === 'note' ? '📝' : (data.decorType === 'painting' ? '🖼️' : (data.decorType === 'tapestry' ? '🚩' : (data.decorType === 'runic_plate' ? '🪙' : '🗿')));
    loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY - 22, `${decorIcon} ${data.title}`, '#38bdf8');
    globalEvents.emit('wall_decor:inspected', data);
    if (loop.uiCallbacks.onWallDecorInspected) {
      loop.uiCallbacks.onWallDecorInspected(data);
    }
    return true;
  }

  if (candidate.type === 'lever' || (entity && (entity.type === 'lever' || entity.type === ENTITY_TYPES.LEVER))) {
    entity.toggle(loop.level);
    const leverColor = entity.state ? '#34d399' : '#f43f5e';
    const leverStateLabel = entity.state ? 'ON' : 'OFF';
    const leverActionLabel = entity.state ? 'Mechanism Opened' : 'Mechanism Closed';
    const leverWx = entity.x * loop.camera.tileSize + loop.camera.tileSize / 2;
    const leverWy = entity.y * loop.camera.tileSize + loop.camera.tileSize / 2;

    loop.renderer.spawnParticles(leverWx, leverWy, leverColor, 20);
    loop.renderer.spawnShockwave(leverWx, leverWy, leverColor, 36);
    loop.renderer.spawnFloatingText(leverWx, leverWy, `⚡ ${entity.name || 'Switch'}: ${leverStateLabel}`, leverColor);

    if (Array.isArray(entity.targets)) {
      for (const target of entity.targets) {
        if (target.x !== undefined && target.y !== undefined) {
          const targetWx = target.x * loop.camera.tileSize + loop.camera.tileSize / 2;
          const targetWy = target.y * loop.camera.tileSize + loop.camera.tileSize / 2;
          loop.renderer.spawnParticles(targetWx, targetWy, leverColor, 15);
          loop.renderer.spawnShockwave(targetWx, targetWy, leverColor, 28);
          loop.renderer.spawnFloatingText(targetWx, targetWy, entity.state ? '🔓 Passage Opened' : '🔒 Passage Closed', leverColor);
        }
      }
    }

    loop.logger.logLeverToggled({
      leverId: entity.id,
      state: entity.state,
      atX: entity.x,
      atY: entity.y,
      targets: entity.targets,
      elapsedMs: loop.elapsedTime,
    });

    globalEvents.emit('lever:toggled', {
      leverId: entity.id,
      name: entity.name || 'Switch',
      state: entity.state,
      stateLabel: leverStateLabel,
      actionLabel: leverActionLabel,
      targets: entity.targets,
      x: entity.x,
      y: entity.y,
    });

    loop.notifyUI();
    return true;
  }

  if (candidate.type === 'pedestal' || (entity && entity.type === ENTITY_TYPES.PEDESTAL)) {
    const pedestal = entity;
    const hasCarried = loop.player.hasCarriedRiddleItem();

    if (hasCarried && !pedestal.slottedItem) {
      // Place carried item onto empty pedestal
      const placedItem = loop.player.carriedRiddleItem;
      loop.player.placeRiddleItem(pedestal);
      const satisfied = pedestal.isSatisfied();
      const pedWx = pedestal.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const pedWy = pedestal.y * loop.camera.tileSize + loop.camera.tileSize / 2;

      loop.renderer.spawnParticles(pedWx, pedWy, satisfied ? '#10b981' : '#f59e0b', 25);
      loop.renderer.spawnShockwave(pedWx, pedWy, satisfied ? '#10b981' : '#f59e0b', 32);
      loop.renderer.spawnFloatingText(pedWx, pedWy, `📥 Placed ${placedItem.name}`, satisfied ? '#10b981' : '#f59e0b');

      globalEvents.emit('pedestal:placed', {
        pedestalId: pedestal.id,
        pedestalName: pedestal.name,
        itemId: placedItem.id,
        itemName: placedItem.name,
        isSatisfied: satisfied,
        puzzleGroupId: pedestal.puzzleGroupId,
      });

      if (loop.uiCallbacks.onPedestalInteract) {
        loop.uiCallbacks.onPedestalInteract({
          action: 'placed',
          pedestal,
          item: placedItem,
          isSatisfied: satisfied,
        });
      }

      loop.evaluateRiddleGroup(pedestal.puzzleGroupId);
      loop.notifyUI();
      return true;
    } else if (hasCarried && pedestal.slottedItem) {
      // Swap carried item with pedestal's slotted item
      const oldItem = pedestal.removeItem();
      const newItem = loop.player.carriedRiddleItem;
      loop.player.placeRiddleItem(pedestal);
      loop.player.pickUpRiddleItem(oldItem);

      const satisfied = pedestal.isSatisfied();
      const pedWx = pedestal.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const pedWy = pedestal.y * loop.camera.tileSize + loop.camera.tileSize / 2;

      loop.renderer.spawnParticles(pedWx, pedWy, satisfied ? '#10b981' : '#38bdf8', 20);
      loop.renderer.spawnFloatingText(pedWx, pedWy, `🔄 Swapped for ${oldItem.name}`, '#38bdf8');

      globalEvents.emit('pedestal:placed', {
        pedestalId: pedestal.id,
        pedestalName: pedestal.name,
        itemId: newItem.id,
        itemName: newItem.name,
        isSatisfied: satisfied,
        puzzleGroupId: pedestal.puzzleGroupId,
      });

      loop.evaluateRiddleGroup(pedestal.puzzleGroupId);
      loop.notifyUI();
      return true;
    } else if (!hasCarried && pedestal.slottedItem) {
      // Retrieve slotted item from pedestal into hands
      const retrieved = pedestal.removeItem();
      loop.player.pickUpRiddleItem(retrieved);

      const pedWx = pedestal.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const pedWy = pedestal.y * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnFloatingText(pedWx, pedWy, `📤 Retrieved ${retrieved.name}`, '#38bdf8');

      globalEvents.emit('pedestal:removed', {
        pedestalId: pedestal.id,
        pedestalName: pedestal.name,
        itemId: retrieved.id,
        itemName: retrieved.name,
        puzzleGroupId: pedestal.puzzleGroupId,
      });

      if (loop.uiCallbacks.onPedestalInteract) {
        loop.uiCallbacks.onPedestalInteract({
          action: 'removed',
          pedestal,
          item: retrieved,
          isSatisfied: false,
        });
      }

      loop.evaluateRiddleGroup(pedestal.puzzleGroupId);
      loop.notifyUI();
      return true;
    } else {
      // Empty pedestal and player has no item: inspect riddle inscription!
      const pedWx = pedestal.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const pedWy = pedestal.y * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnFloatingText(pedWx, pedWy, `🔍 Inscription: "${pedestal.riddleHint}"`, '#fbbf24');

      globalEvents.emit('pedestal:inspected', {
        pedestalId: pedestal.id,
        pedestalName: pedestal.name,
        riddleHint: pedestal.riddleHint,
        puzzleGroupId: pedestal.puzzleGroupId,
      });

      if (loop.uiCallbacks.onPedestalInspect) {
        loop.uiCallbacks.onPedestalInspect({
          pedestalId: pedestal.id,
          pedestalName: pedestal.name,
          riddleHint: pedestal.riddleHint,
          puzzleGroupId: pedestal.puzzleGroupId,
          socketedItem: pedestal.item ? { id: pedestal.item.id, name: pedestal.item.name, symbol: pedestal.item.symbol } : null,
          isSatisfied: pedestal.isSatisfied(),
          acceptedItemId: pedestal.acceptedItemId,
        });
      }
      return true;
    }
  }

  if (candidate.type === 'riddle_item' || (entity && entity.type === ENTITY_TYPES.RIDDLE_ITEM)) {
    const item = entity;
    if (!loop.player.hasCarriedRiddleItem()) {
      loop.player.pickUpRiddleItem(item);
      const iWx = loop.player.worldX;
      const iWy = loop.player.worldY;
      loop.renderer.spawnParticles(iWx, iWy, item.color || '#38bdf8', 25);
      loop.renderer.spawnShockwave(iWx, iWy, item.color || '#38bdf8', 30);
      loop.renderer.spawnFloatingText(iWx, iWy, `🗿 Picked up ${item.name}`, item.color || '#38bdf8');

      globalEvents.emit('riddle_item:collected', {
        itemId: item.id,
        name: item.name,
        symbol: item.symbol,
        itemType: item.itemType,
      });

      if (loop.uiCallbacks.onRiddleItemCollected) {
        loop.uiCallbacks.onRiddleItemCollected(item);
      }

      loop.notifyUI();
      return true;
    } else {
      // Swap carried item with floor item
      loop.player.dropRiddleItem(item.x, item.y, item.elevation);
      loop.player.pickUpRiddleItem(item);
      loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY, `🔄 Swapped for ${item.name}`, '#38bdf8');
      loop.notifyUI();
      return true;
    }
  }

  if (candidate.type === 'door' || (entity && entity.type === ENTITY_TYPES.DOOR)) {
    if (!entity.isOpen && loop.player.hasKey(entity.requiresKey)) {
      entity.open();
      const dwx = entity.x * loop.camera.tileSize + loop.camera.tileSize / 2;
      const dwy = entity.y * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnParticles(dwx, dwy, entity.color || '#fbbf24', 30);
      loop.renderer.spawnShockwave(dwx, dwy, entity.color || '#fbbf24', 40);
      loop.renderer.spawnFloatingText(dwx, dwy, `🗝️ Unlocked ${entity.name || 'Door'}`, entity.color || '#fbbf24');
      loop.notifyUI();
      return true;
    }
  }

  if (candidate.type === 'exit') {
    const exit = candidate.exit || loop.getMatchingExit(loop.player.gridX, loop.player.gridY, loop.player.elevation);
    if (exit) {
      if (exit.targetRoom) {
        loop.transitionToRoom(exit.targetRoom, exit.targetSpawn);
      } else {
        loop.handleVictory(exit);
      }
      return true;
    }
  }

  return false;
}

/**
 * Handle manual interact button (E / Space / Enter or numeric key 1..9 or direct target)
 * @param {number|object} [target=1] 1-based candidate index, or candidate object/entity
 */
export function handleManualInteract(loop, target = 1) {
  if (loop.interactionDispatcher) {
    return loop.interactionDispatcher.handleManualInteract(target);
  }
  if (loop.isDisambiguating) {
    loop.isDisambiguating = false;
    if (typeof loop.uiCallbacks.onDisambiguationModeChanged === 'function') {
      loop.uiCallbacks.onDisambiguationModeChanged(false);
    }
  }

  const candidates = loop.getAllAvailableInteractions();
  if (!candidates || candidates.length === 0) return;

  let chosen = null;
  if (typeof target === 'number') {
    const idx = target - 1;
    if (idx >= 0 && idx < candidates.length) {
      chosen = candidates[idx];
    }
  } else if (typeof target === 'string') {
    const num = parseInt(target, 10);
    if (!isNaN(num) && String(num) === target.trim()) {
      const idx = num - 1;
      if (idx >= 0 && idx < candidates.length) {
        chosen = candidates[idx];
      }
    } else {
      chosen = candidates.find(c => c.id === target || c.name === target || c.type === target);
    }
  } else if (target && typeof target === 'object') {
    chosen = candidates.find(c =>
      c.entity === target ||
      c.id === target.id ||
      c === target ||
      (target.x !== undefined && target.y !== undefined && c.x === target.x && c.y === target.y)
    ) || candidates[0];
  }

  if (!chosen) {
    chosen = candidates[0];
  }

  loop.executeInteraction(chosen);
  loop.checkContextualInteraction();
}

/**
 * Trigger interaction with two-stage reveal support for multi-target situations (BL-91, ADR-009)
 */
export function triggerInteract(loop) {
  if (loop.interactionDispatcher) {
    return loop.interactionDispatcher.triggerInteract();
  }
  const candidates = loop.getAllAvailableInteractions();
  if (!candidates || candidates.length === 0) return;

  if (candidates.length > 1 && !loop.isDisambiguating) {
    loop.isDisambiguating = true;
    if (typeof loop.uiCallbacks.onDisambiguationModeChanged === 'function') {
      loop.uiCallbacks.onDisambiguationModeChanged(true, candidates);
    }
    loop.checkContextualInteraction();
    return;
  }

  loop.handleManualInteract(1);
}

/**
 * Close multi-target disambiguation mode back to Stage 1 (BL-91, ADR-009)
 */
export function closeDisambiguation(loop) {
  if (loop.interactionDispatcher) {
    return loop.interactionDispatcher.closeDisambiguation();
  }
  if (!loop.isDisambiguating) return;
  loop.isDisambiguating = false;
  if (typeof loop.uiCallbacks.onDisambiguationModeChanged === 'function') {
    loop.uiCallbacks.onDisambiguationModeChanged(false);
  }
  loop.checkContextualInteraction();
}

/**
 * Evaluate a riddle puzzle group to check if all pedestals are satisfied
 * @param {string} groupId
 */
export function evaluateRiddleGroup(loop, groupId) {
  if (!groupId) return;
  const groupPedestals = loop.entities.filter(
    e => e.type === ENTITY_TYPES.PEDESTAL && e.puzzleGroupId === groupId
  );
  if (groupPedestals.length === 0) return;

  const allSatisfied = groupPedestals.every(p => p.isSatisfied());

  if (allSatisfied) {
    const targetDoorIds = [...new Set(groupPedestals.map(p => p.targetDoorId).filter(Boolean))];
    for (const doorId of targetDoorIds) {
      const door = loop.entities.find(e => e.type === ENTITY_TYPES.DOOR && e.id === doorId);
      if (door && !door.isOpen) {
        door.open();
        const dwx = door.x * loop.camera.tileSize + loop.camera.tileSize / 2;
        const dwy = door.y * loop.camera.tileSize + loop.camera.tileSize / 2;
        loop.renderer.spawnParticles(dwx, dwy, '#10b981', 40);
        loop.renderer.spawnShockwave(dwx, dwy, '#10b981', 50);
        loop.renderer.spawnFloatingText(dwx, dwy, '✨ Riddle Solved! Seal Broken!', '#10b981');
      }
    }

    globalEvents.emit('puzzle:riddle_solved', {
      groupId,
      pedestals: groupPedestals.map(p => ({ id: p.id, name: p.name, slotted: p.slottedItem?.id })),
    });
    if (loop.uiCallbacks.onRiddleSolved) {
      loop.uiCallbacks.onRiddleSolved({ groupId, pedestals: groupPedestals });
    }
  }
}
