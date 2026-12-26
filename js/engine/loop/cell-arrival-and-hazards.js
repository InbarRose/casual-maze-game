/**
 * Casual Maze Game — GameLoop Sub-module: cell-arrival-and-hazards
 * Extracted from js/engine/game-loop.js (BL-60, BL-192, ADR-0007).
 */

import { TILES, ELEVATION, ENTITY_TYPES } from '../../core/constants.js';
import { globalEvents } from '../../core/events.js';
import { Key } from '../../entities/key.js';
import { Teleporter } from '../../entities/teleporter.js';
import { TimedHazard, Patroller } from '../../entities/hazard.js';
import { Signpost } from '../../entities/signpost.js';
import { Checkpoint } from '../../entities/checkpoint.js';
import { Collectible } from '../../entities/collectible.js';
import { RiddleItem } from '../../entities/riddle-item.js';
import { audioFX } from '../../ui/audio-fx.js';

/**
 * Handle when player steps onto a new grid cell
 */
export function handleCellArrival(loop) {
  const px = loop.player.gridX;
  const py = loop.player.gridY;
  const pe = loop.player.elevation;

  // 0. Check Secret Wall Discovery (BL-51)
  const currentGround = loop.level.layers?.ground?.[py]?.[px];
  if (currentGround === TILES.SECRET_WALL && pe === ELEVATION.GROUND) {
    const secretKey = `${px},${py}`;
    if (!loop.revealedSecrets.has(secretKey)) {
      loop.revealedSecrets.add(secretKey);
      loop.secretsFound = (loop.secretsFound || 0) + 1;

      if (typeof window !== 'undefined' && window.audioFX?.playSecretFound) {
        window.audioFX.playSecretFound();
      }

      const secWx = px * loop.camera.tileSize + loop.camera.tileSize / 2;
      const secWy = py * loop.camera.tileSize + loop.camera.tileSize / 2;
      loop.renderer.spawnParticles(secWx, secWy, '#38bdf8', 35);
      loop.renderer.spawnShockwave(secWx, secWy, '#38bdf8', 42);
      loop.renderer.spawnFloatingText(secWx, secWy, '✨ Secret Chamber Unveiled!', '#38bdf8');

      if (loop.logger?.logSecretFound) {
        loop.logger.logSecretFound({ atX: px, atY: py, totalFound: loop.secretsFound, elapsedMs: loop.elapsedTime });
      }
      globalEvents.emit('secret:found', { x: px, y: py, totalFound: loop.secretsFound });
      loop.updateFog();
      loop.notifyUI();
    }
  }

  // 1. Check Key pickup (must match entity elevation, default 0)
  const key = loop.entities.find(e => e.type === 'key' && !e.isCollected && e.x === px && e.y === py && (e.elevation || ELEVATION.GROUND) === pe);
  if (key) {
    key.isCollected = true;
    loop.player.addKey(key.id);
    loop.renderer.spawnParticles(loop.player.worldX, loop.player.worldY, key.color || '#fbbf24', 30);
    loop.renderer.spawnShockwave(loop.player.worldX, loop.player.worldY, key.color || '#fbbf24', 32);
    loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY, `+ ${key.name || 'Key'}`, key.color || '#fbbf24');
    loop.logger.logKeyCollected({
      keyId: key.id,
      keyName: key.name,
      color: key.color,
      atX: px,
      atY: py,
      inventory: loop.player.inventory,
      elapsedMs: loop.elapsedTime,
    });
    globalEvents.emit('key:collected', {
      keyId: key.id,
      name: key.name || 'Key',
      color: key.color || '#fbbf24',
      inventoryCount: loop.player.inventory.length,
      x: px,
      y: py,
    });
    loop.notifyUI();
  }

  // 2. Check Step-Triggered Floor Plates / Traps (must match entity elevation, default 0)
  // Standard levers do NOT auto-toggle on step; only floor plates / step triggers do.
  const stepPlate = loop.entities.find(e =>
    (e.type === 'lever' || e.type === ENTITY_TYPES.LEVER) &&
    (e.triggerOnStep || e.style === 'floor_plate') &&
    (!e.autoTriggerOnce || !e.hasTriggered) &&
    e.x === px && e.y === py &&
    (e.elevation || ELEVATION.GROUND) === pe
  );
  if (stepPlate) {
    stepPlate.hasTriggered = true;
    stepPlate.toggle(loop.level);
    const isPlateTrap = stepPlate.style === 'floor_plate';
    const plateColor = isPlateTrap ? '#ef4444' : (stepPlate.state ? '#34d399' : '#f43f5e');
    const plateStateLabel = stepPlate.state ? 'ACTIVE' : 'INACTIVE';
    const plateActionLabel = stepPlate.state ? 'Mechanism Triggered' : 'Mechanism Reset';

    loop.renderer.spawnParticles(loop.player.worldX, loop.player.worldY, plateColor, 20);
    loop.renderer.spawnShockwave(loop.player.worldX, loop.player.worldY, plateColor, 36);
    loop.renderer.spawnFloatingText(
      loop.player.worldX,
      loop.player.worldY,
      `${isPlateTrap ? '⚠️' : '⚡'} ${stepPlate.name || 'Floor Plate'}: ${plateStateLabel}`,
      plateColor
    );

    // Trigger effects at all target coordinates
    if (Array.isArray(stepPlate.targets)) {
      for (const target of stepPlate.targets) {
        if (target.x !== undefined && target.y !== undefined) {
          const targetWx = target.x * loop.camera.tileSize + loop.camera.tileSize / 2;
          const targetWy = target.y * loop.camera.tileSize + loop.camera.tileSize / 2;
          loop.renderer.spawnParticles(targetWx, targetWy, plateColor, 15);
          loop.renderer.spawnShockwave(targetWx, targetWy, plateColor, 28);
          loop.renderer.spawnFloatingText(targetWx, targetWy, stepPlate.state ? '🔓 Mechanism Fired' : '🔒 Mechanism Closed', plateColor);
        }
      }
    }

    loop.logger.logLeverToggled({
      leverId: stepPlate.id,
      state: stepPlate.state,
      atX: px,
      atY: py,
      targets: stepPlate.targets,
      elapsedMs: loop.elapsedTime,
    });

    globalEvents.emit('lever:toggled', {
      leverId: stepPlate.id,
      name: stepPlate.name || (isPlateTrap ? 'Floor Plate Trap' : 'Switch'),
      state: stepPlate.state,
      stateLabel: plateStateLabel,
      actionLabel: plateActionLabel,
      targets: stepPlate.targets,
      x: px,
      y: py,
    });

    loop.notifyUI();
  }

  // 3. Check Teleporter warp trigger (must match entity elevation, default 0)
  const teleporter = loop.entities.find(
    e => e.type === ENTITY_TYPES.TELEPORTER && e.x === px && e.y === py && (e.elevation ?? ELEVATION.GROUND) === pe
  );
  if (teleporter && teleporter.canWarp()) {
    const dest = teleporter.triggerWarp();
    loop.handleTeleport(teleporter, dest);
  }

  // 4. Check Signpost step trigger (BL-81, BL-188)
  // Note stepping does not blast modals or toasts; it registers as an active
  // interaction candidate so only a single prompt [E] appears.
  const signpost = loop.entities.find(
    e => e.type === ENTITY_TYPES.SIGNPOST && !e.collected && !e.isCollected && !e.read && e.x === px && e.y === py && (e.elevation ?? ELEVATION.GROUND) === pe
  );
  if (signpost) {
    globalEvents.emit('signpost:stepped', { signpost, x: px, y: py });
  }

  // 5. Check Checkpoint step trigger
  const checkpoint = loop.entities.find(
    e => e.type === ENTITY_TYPES.CHECKPOINT && e.x === px && e.y === py && (e.elevation ?? ELEVATION.GROUND) === pe
  );
  if (checkpoint && !checkpoint.activated) {
    checkpoint.activate();
    loop.activeCheckpoint = checkpoint;
    loop.checkpointSnapshot = {
      x: checkpoint.x,
      y: checkpoint.y,
      z: checkpoint.elevation ?? checkpoint.z ?? ELEVATION.GROUND,
      inventory: [...loop.player.inventory],
      score: loop.player.score || 0,
      carriedItems: [...(loop.player.carriedItems || [])],
      carriedRiddleItem: loop.player.carriedRiddleItem || null,
    };
    const cpWx = checkpoint.x * loop.camera.tileSize + loop.camera.tileSize / 2;
    const cpWy = checkpoint.y * loop.camera.tileSize + loop.camera.tileSize / 2;
    loop.renderer.spawnParticles(cpWx, cpWy, checkpoint.color || '#38bdf8', 35);
    loop.renderer.spawnShockwave(cpWx, cpWy, checkpoint.color || '#38bdf8', 42);
    loop.renderer.spawnFloatingText(cpWx, cpWy, `🚩 Checkpoint: ${checkpoint.name}`, checkpoint.color || '#38bdf8');
    globalEvents.emit('checkpoint:activated', checkpoint);
    if (loop.uiCallbacks.onCheckpointActivated) {
      loop.uiCallbacks.onCheckpointActivated(checkpoint);
    }
  }

  // 6. Check Concealed Floor-Corner Bonus Items (BL-198): reveal clue when adjacent (Manhattan dist === 1)
  for (const ent of loop.entities) {
    if (
      ent.type === ENTITY_TYPES.COLLECTIBLE &&
      !ent.isCollected &&
      ent.concealed &&
      !ent.revealed &&
      (ent.elevation ?? ELEVATION.GROUND) === pe
    ) {
      const dist = Math.abs(ent.x - px) + Math.abs(ent.y - py);
      if (dist <= 1) {
        ent.revealed = true;
        const tileSize = loop.camera?.tileSize || 32;
        const ix = ent.x * tileSize + tileSize / 2;
        const iy = ent.y * tileSize + tileSize / 2;
        loop.renderer?.spawnParticles?.(ix, iy, ent.color || '#fde047', 16);
        loop.renderer?.spawnFloatingText?.(ix, iy, '✨ Hidden Glint!', ent.color || '#fde047');
        globalEvents.emit('secret:clue', {
          id: ent.id,
          x: ent.x,
          y: ent.y,
          elevation: pe,
          clueText: ent.clueText || 'A faint shimmer catches your eye in a nearby corner...',
        });
      }
    }
  }

  // 6b. Check Collectible pickup (bonus points or carriable utility)
  const collectible = loop.entities.find(
    e => e.type === ENTITY_TYPES.COLLECTIBLE && !e.isCollected && e.x === px && e.y === py && (e.elevation ?? ELEVATION.GROUND) === pe
  );
  if (collectible) {
    const data = collectible.collect(loop.player);
    const cWx = loop.player.worldX;
    const cWy = loop.player.worldY;
    loop.renderer.spawnParticles(cWx, cWy, collectible.color || '#fbbf24', 25);
    loop.renderer.spawnShockwave(cWx, cWy, collectible.color || '#fbbf24', 32);

    if (data.isCarriable) {
      loop.renderer.spawnFloatingText(cWx, cWy, `🔥 Equipped: ${data.name}`, '#f97316');
      loop.updateFog();
    } else {
      loop.renderer.spawnFloatingText(cWx, cWy, `+${data.scoreValue} pts (${data.name})`, collectible.color || '#fbbf24');
    }

    globalEvents.emit('collectible:collected', data);
    if (loop.uiCallbacks.onCollectibleCollected) {
      loop.uiCallbacks.onCollectibleCollected(data);
    }
  }

  // 7. Check RiddleItem floor pickup
  const riddleItemOnCell = loop.entities.find(
    e => e.type === ENTITY_TYPES.RIDDLE_ITEM && !e.isCarried && !e.isSlotted && e.x === px && e.y === py && (e.elevation ?? ELEVATION.GROUND) === pe
  );
  if (riddleItemOnCell && !loop.player.hasCarriedRiddleItem()) {
    loop.player.pickUpRiddleItem(riddleItemOnCell);
    const cWx = loop.player.worldX;
    const cWy = loop.player.worldY;
    loop.renderer.spawnParticles(cWx, cWy, riddleItemOnCell.color || '#38bdf8', 25);
    loop.renderer.spawnShockwave(cWx, cWy, riddleItemOnCell.color || '#38bdf8', 30);
    loop.renderer.spawnFloatingText(cWx, cWy, `🗿 Found ${riddleItemOnCell.name}`, riddleItemOnCell.color || '#38bdf8');
    globalEvents.emit('riddle_item:collected', {
      itemId: riddleItemOnCell.id,
      name: riddleItemOnCell.name,
      symbol: riddleItemOnCell.symbol,
      itemType: riddleItemOnCell.itemType,
    });
    if (loop.uiCallbacks.onRiddleItemCollected) {
      loop.uiCallbacks.onRiddleItemCollected(riddleItemOnCell);
    }
  }

  loop.notifyUI();
}

/**
 * Handle teleporter warp mechanics
 * @param {Teleporter} teleporter
 * @param {{ x: number, y: number, z: number, elevation: number }} dest
 */
export function handleTeleport(loop, teleporter, dest) {
  const fromWx = loop.player.worldX;
  const fromWy = loop.player.worldY;
  loop.renderer.spawnParticles(fromWx, fromWy, teleporter.color || '#38bdf8', 25);
  loop.renderer.spawnShockwave(fromWx, fromWy, teleporter.color || '#38bdf8', 36);

  // Relocate player to destination
  loop.player.gridX = dest.x;
  loop.player.gridY = dest.y;
  loop.player.fromGridX = dest.x;
  loop.player.fromGridY = dest.y;
  loop.player.targetGridX = dest.x;
  loop.player.targetGridY = dest.y;
  loop.player.elevation = dest.elevation ?? dest.z ?? ELEVATION.GROUND;
  loop.player.gridZ = loop.player.elevation;
  loop.player.targetElevation = loop.player.elevation;
  loop.player.worldX = dest.x * loop.camera.tileSize + loop.camera.tileSize / 2;
  loop.player.worldY = dest.y * loop.camera.tileSize + loop.camera.tileSize / 2;

  const toWx = loop.player.worldX;
  const toWy = loop.player.worldY;
  loop.renderer.spawnParticles(toWx, toWy, teleporter.color || '#38bdf8', 30);
  loop.renderer.spawnShockwave(toWx, toWy, teleporter.color || '#38bdf8', 42);
  loop.renderer.spawnFloatingText(toWx, toWy, `🌀 Warped to (${dest.x}, ${dest.y}, ${dest.z})`, teleporter.color || '#38bdf8');

  // Trigger destination teleporter cooldown to avoid instant bounce loop
  const targetTeleporter = loop.entities.find(
    e => e.type === ENTITY_TYPES.TELEPORTER && e.x === dest.x && e.y === dest.y && (e.elevation ?? ELEVATION.GROUND) === dest.z
  );
  if (targetTeleporter) {
    targetTeleporter.triggerWarp();
  }

  loop.camera.snapTo(toWx, toWy, loop.level.dimensions.width, loop.level.dimensions.height);
  loop.updateFog();
  loop.notifyUI();

  loop.logger.log('teleport:warped', {
    teleporterId: teleporter.id,
    fromX: teleporter.x,
    fromY: teleporter.y,
    fromZ: teleporter.z,
    toX: dest.x,
    toY: dest.y,
    toZ: dest.z,
    elapsedMs: loop.elapsedTime,
  });

  globalEvents.emit('teleport:warped', {
    teleporterId: teleporter.id,
    name: teleporter.name,
    from: { x: teleporter.x, y: teleporter.y, z: teleporter.z },
    to: dest,
  });
}

/**
 * Handle hazard / patroller damage hit on player
 * @param {TimedHazard|Patroller} hazard
 */
export function handleHazardHit(loop, hazard) {
  const now = performance.now();
  if (loop.lastHazardHit && now - loop.lastHazardHit < 1000) return;
  loop.lastHazardHit = now;
  loop.hazardHits = (loop.hazardHits || 0) + 1;

  const wx = loop.player.worldX;
  const wy = loop.player.worldY;
  loop.renderer.spawnParticles(wx, wy, '#f43f5e', 35);
  loop.renderer.spawnShockwave(wx, wy, '#f43f5e', 42);
  loop.renderer.spawnFloatingText(wx, wy, `⚠️ Hit by ${hazard.name || 'Hazard'}!`, '#f43f5e');

  loop.logger.log('player:hazard_hit', {
    hazardId: hazard.id,
    hazardType: hazard.type,
    atX: loop.player.gridX,
    atY: loop.player.gridY,
    elevation: loop.player.elevation,
    elapsedMs: loop.elapsedTime,
  });

  globalEvents.emit('player:hazard_hit', {
    hazardId: hazard.id,
    name: hazard.name,
    x: loop.player.gridX,
    y: loop.player.gridY,
  });

  // Check if active checkpoint exists: respawn at checkpoint with restored snapshot!
  if (loop.activeCheckpoint && loop.checkpointSnapshot) {
    const snap = loop.checkpointSnapshot;
    loop.player.reset(snap.x, snap.y, snap.z, snap.inventory, snap.score, snap.carriedItems, snap.carriedRiddleItem);
    loop.camera.snapTo(loop.player.worldX, loop.player.worldY, loop.level.dimensions.width, loop.level.dimensions.height);
    loop.renderer.spawnFloatingText(loop.player.worldX, loop.player.worldY - 22, '🛡️ Respawned at Checkpoint', '#38bdf8');
    loop.updateFog();
    loop.notifyUI();
    return;
  }

  // Reset player back to starting spawn
  const spawnX = loop.level.testSpawn?.x ?? loop.level.spawn?.x ?? 1;
  const spawnY = loop.level.testSpawn?.y ?? loop.level.spawn?.y ?? 1;
  const spawnZ = loop.level.testSpawn?.elevation ?? loop.level.spawn?.elevation ?? 0;
  loop.player.reset(spawnX, spawnY, spawnZ, loop.player.inventory, loop.player.score, loop.player.carriedItems, null);
  loop.camera.snapTo(loop.player.worldX, loop.player.worldY, loop.level.dimensions.width, loop.level.dimensions.height);
  loop.updateFog();
  loop.notifyUI();
}
