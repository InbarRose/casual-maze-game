/**
 * Player Sprite Renderer (2.5D Angled & Top-Down Explorer)
 * Extracted from js/entities/player.js (BL-133, ADR-0007).
 */

import { ELEVATION, EXPLORER_OUTFITS, CHARACTER_CUSTOMIZATION } from '../core/constants.js';

function drawRoundRect(ctx, x, y, w, h, r = 0) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else if (typeof ctx.rect === 'function') {
    ctx.rect(x, y, w, h);
  }
}

/**
 * Render 2.5D Angled Explorer (Flannel shirt, blue jeans, brown backpack)
 * @param {import('./player.js').Player} player
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} screenX
 * @param {number} screenY
 * @param {number} tileSize
 * @param {number} [rotationAngle=0]
 */
export function renderAngledExplorer(player, ctx, screenX, screenY, tileSize, rotationAngle = 0) {
  const isOverhead = player.elevation === ELEVATION.OVERHEAD;
  const s = tileSize / 32;
  const stepCycle = player.isMoving ? player.moveProgress * Math.PI * 2 : 0;
  const walkBob = player.isMoving ? Math.abs(Math.sin(stepCycle)) * (2.5 * s) : Math.sin(player.pulseTimer * 1.5) * (0.6 * s);
  const legStride = player.isMoving ? Math.sin(stepCycle) * (4 * s) : 0;
  const armStride = player.isMoving ? -Math.sin(stepCycle) * (3.5 * s) : 0;
  const pulse = Math.sin(player.pulseTimer) * 0.15 + 0.85;

  ctx.save();

  // 1. Dual Elevation Drop Shadow (BL-147, ADR-0043)
  if (isOverhead) {
    // 1a. Detached ground shadow projected down onto ground floor below (Z=0)
    const groundShadowY = screenY + 23 * s;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(screenX, groundShadowY, 12 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1b. Crisp contact shadow on elevated bridge / battlement deck (Z=1)
    const deckShadowY = screenY + 11 * s;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(screenX, deckShadowY, 8.5 * s, 3.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1c. Ethereal Elevation Beacon Ring on elevated deck
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.75 * pulse})`;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 6;
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath();
    ctx.ellipse(screenX, deckShadowY, 13 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    // Ground floor contact shadow
    const shadowY = screenY + 11 * s;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(screenX, shadowY, 9 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const py = screenY - walkBob;

  // Directional flags mapped to screen orientation
  const screenFacing = player.getScreenFacing(player.facing, rotationAngle);
  const isNorth = screenFacing === 'north';
  const isSouth = screenFacing === 'south';
  const isEast = screenFacing === 'east';
  const isWest = screenFacing === 'west';

  const p = player.palette || EXPLORER_OUTFITS.classic;
  const custom = player.customization || {};
  const archetype = custom.archetype || 'adventurer';
  const primaryColor = custom.primaryColor || p.shirt;
  const secondaryColor = custom.secondaryColor || p.shirtDark;
  const skinColor = CHARACTER_CUSTOMIZATION?.SKIN_TONES?.[custom.skinTone]?.color || p.skin;
  const hairColor = CHARACTER_CUSTOMIZATION?.HAIR_COLORS?.[custom.hairColor]?.color || p.hair;
  const hairStyle = custom.hairStyle || 'short';
  const isFemale = custom.gender === 'female';

  // 3. Explorer Back Gear (Drawn behind body when facing south, or on back when facing north/east/west)
  const drawBackpack = (x, y, scale = 1, isBackView = false) => {
    ctx.save();

    if (archetype === 'fighter' || archetype === 'paladin') {
      // Shield strapped to back
      ctx.fillStyle = secondaryColor;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.ellipse(x, y, 7 * s * scale, 9 * s * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(x, y, 3 * s * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (archetype === 'wizard' || archetype === 'rogue') {
      // Flowing Cloak / Mantle
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.moveTo(x - 6.5 * s * scale, y - 6 * s * scale);
      ctx.lineTo(x + 6.5 * s * scale, y - 6 * s * scale);
      ctx.lineTo(x + 8 * s * scale, y + 10 * s * scale);
      ctx.lineTo(x - 8 * s * scale, y + 10 * s * scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    if (archetype === 'ranger') {
      // Wooden Quiver with Arrow Fletchings
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(x - 3 * s * scale, y - 8 * s * scale, 6 * s * scale, 14 * s * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 2 * s * scale, y - 11 * s * scale, 1.5 * s * scale, 3 * s * scale);
      ctx.fillRect(x + 0.8 * s * scale, y - 11 * s * scale, 1.5 * s * scale, 3 * s * scale);
      ctx.restore();
      return;
    }

    if (archetype === 'bard') {
      // Slung Lute Instrument
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(x, y + 2 * s * scale, 5 * s * scale, 7 * s * scale, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x - 1.5 * s * scale, y - 9 * s * scale, 3 * s * scale, 8 * s * scale);
      ctx.restore();
      return;
    }

    if (archetype === 'cleric') {
      // Sacred Relic Pouch
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(x - 5 * s * scale, y - 5 * s * scale, 10 * s * scale, 11 * s * scale);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x, y + 0.5 * s * scale, 2.5 * s * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Classic Adventurer Backpack
    ctx.fillStyle = p.pack;
    ctx.strokeStyle = p.packDark;
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    drawRoundRect(ctx, x - 6 * s * scale, y - 6 * s * scale, 12 * s * scale, 12 * s * scale, 3 * s);
    ctx.fill();
    ctx.stroke();

    // Flap
    ctx.fillStyle = p.packFlap;
    ctx.beginPath();
    drawRoundRect(ctx, x - 5.5 * s * scale, y - 6 * s * scale, 11 * s * scale, 5 * s * scale, 2 * s);
    ctx.fill();

    // Brass Buckle / clasp
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 1.5 * s * scale, y - 1.5 * s * scale, 3 * s * scale, 2 * s * scale);

    // Bedroll / blanket strapped to top
    ctx.fillStyle = p.bedroll;
    ctx.beginPath();
    drawRoundRect(ctx, x - 7 * s * scale, y - 9.5 * s * scale, 14 * s * scale, 4 * s * scale, 2 * s);
    ctx.fill();
    ctx.strokeStyle = p.packDark;
    ctx.stroke();

    // Bedroll tie straps
    ctx.fillStyle = p.packDark;
    ctx.fillRect(x - 4 * s * scale, y - 9.5 * s * scale, 1.5 * s * scale, 4 * s * scale);
    ctx.fillRect(x + 2.5 * s * scale, y - 9.5 * s * scale, 1.5 * s * scale, 4 * s * scale);

    ctx.restore();
  };

  // If facing South, draw backpack behind torso first so edges peek through
  if (isSouth) {
    drawBackpack(screenX, py - 4 * s, 0.95);
  }

  // 4. Pants & Boots (Legs)
  const drawLeg = (lx, ly, offset, footOffset) => {
    // Pants leg
    ctx.fillStyle = p.pants;
    ctx.fillRect(lx - 2.5 * s, ly, 5 * s, 6 * s);

    // Seam & cuff
    ctx.fillStyle = p.pantsDark;
    ctx.fillRect(lx - 2.5 * s, ly + 5 * s, 5 * s, 1.2 * s);

    // Hiking Boot
    ctx.fillStyle = p.boots;
    ctx.fillRect(lx - 3 * s + footOffset, ly + 6 * s, 6 * s, 3.2 * s);
    // Sole
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(lx - 3.2 * s + footOffset, ly + 8.2 * s, 6.4 * s, 1.4 * s);
    // Laces / highlight
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(lx - 1 * s + footOffset, ly + 6.5 * s, 2 * s, 1 * s);
  };

  if (isEast) {
    // Side profile: back leg + front leg
    drawLeg(screenX - 1 * s - legStride, py + 2 * s, 0, 1.5 * s);
    drawLeg(screenX + 1 * s + legStride, py + 2 * s, 0, 1.5 * s);
  } else if (isWest) {
    // Side profile: back leg + front leg
    drawLeg(screenX + 1 * s - legStride, py + 2 * s, 0, -1.5 * s);
    drawLeg(screenX - 1 * s + legStride, py + 2 * s, 0, -1.5 * s);
  } else {
    // South or North: two parallel legs
    drawLeg(screenX - 4 * s, py + 2 * s + legStride, 0, 0);
    drawLeg(screenX + 4 * s, py + 2 * s - legStride, 0, 0);
  }

  // Belt
  ctx.fillStyle = '#78350f';
  ctx.fillRect(screenX - 6.5 * s, py + 1.2 * s, 13 * s, 1.8 * s);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(screenX - 1.5 * s, py + 1.2 * s, 3 * s, 1.8 * s);

  // 5. Torso Garments (Archetype-specific)
  const torsoW = (isEast || isWest) ? 10 * s : 13 * s;
  const torsoH = 9 * s;
  const torsoX = screenX - torsoW / 2;
  const torsoY = py - 7 * s;

  if (archetype === 'fighter' || archetype === 'paladin') {
    // Plate Armor Breastplate
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, 2 * s);
    ctx.fillRect(torsoX, torsoY + torsoH - 2 * s, torsoW, 2 * s);
    ctx.fillRect(screenX - 1 * s, torsoY, 2 * s, torsoH);
    // Brass rivets
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(torsoX + 1.5 * s, torsoY + 3.5 * s, 1.5 * s, 1.5 * s);
    ctx.fillRect(torsoX + torsoW - 3 * s, torsoY + 3.5 * s, 1.5 * s, 1.5 * s);
  } else if (archetype === 'wizard' || archetype === 'cleric') {
    // Mystic Robes
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(screenX - 2.5 * s, torsoY, 5 * s, torsoH);
    // Holy/Mystic medallion
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(screenX, torsoY + 4 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === 'rogue') {
    // Leather Jerkin
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(torsoX, torsoY + 2 * s, torsoW, 2 * s);
    ctx.fillRect(torsoX + 2 * s, torsoY, 2 * s, torsoH);
    ctx.fillRect(torsoX + torsoW - 4 * s, torsoY, 2 * s, torsoH);
  } else if (archetype === 'ranger') {
    // Huntsman Tunic with diagonal quiver baldric
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(torsoX + 2 * s, torsoY + 1 * s, torsoW - 4 * s, 2.5 * s);
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(torsoX, torsoY);
    ctx.lineTo(torsoX + 3 * s, torsoY);
    ctx.lineTo(torsoX + torsoW, torsoY + torsoH);
    ctx.lineTo(torsoX + torsoW - 3 * s, torsoY + torsoH);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'bard') {
    // Doublet with ornate bands
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(screenX - 2 * s, torsoY, 4 * s, torsoH);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(screenX - 3.5 * s, torsoY + 2.5 * s, 7 * s, 1.5 * s);
    ctx.fillRect(screenX - 3.5 * s, torsoY + 5.5 * s, 7 * s, 1.5 * s);
  } else {
    // Adventurer Plaid Flannel Shirt
    ctx.fillStyle = primaryColor;
    ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(torsoX, torsoY + 2 * s, torsoW, 2 * s);
    ctx.fillRect(torsoX, torsoY + 6 * s, torsoW, 2 * s);
    if (isEast || isWest) {
      ctx.fillRect(torsoX + 3 * s, torsoY, 2 * s, torsoH);
      ctx.fillRect(torsoX + 7 * s, torsoY, 2 * s, torsoH);
    } else {
      ctx.fillRect(torsoX + 2.5 * s, torsoY, 2 * s, torsoH);
      ctx.fillRect(torsoX + 8.5 * s, torsoY, 2 * s, torsoH);
    }
  }

  // Details for South Facing (Front Buttons & Straps)
  if (isSouth) {
    if (archetype === 'adventurer') {
      // Placket
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(screenX - 1.2 * s, torsoY, 2.4 * s, torsoH);
      // Buttons
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(screenX - 0.7 * s, torsoY + 1.5 * s, 1.4 * s, 1.4 * s);
      ctx.fillRect(screenX - 0.7 * s, torsoY + 4 * s, 1.4 * s, 1.4 * s);
      ctx.fillRect(screenX - 0.7 * s, torsoY + 6.5 * s, 1.4 * s, 1.4 * s);
      // Backpack straps
      ctx.fillStyle = p.packDark;
      ctx.fillRect(screenX - 5 * s, torsoY, 2 * s, torsoH);
      ctx.fillRect(screenX + 3 * s, torsoY, 2 * s, torsoH);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(screenX - 5.2 * s, torsoY + 4 * s, 2.4 * s, 1.5 * s);
      ctx.fillRect(screenX + 2.8 * s, torsoY + 4 * s, 2.4 * s, 1.5 * s);
    }
  }

  // If facing North: Draw backpack ON TOP of the shirt back!
  if (isNorth) {
    drawBackpack(screenX, py - 4 * s, 1.05, true);
  }

  // If facing East: Draw backpack on the left (West side)
  if (isEast) {
    drawBackpack(screenX - 6 * s, py - 4 * s, 0.9);
  }

  // If facing West: Draw backpack on the right (East side)
  if (isWest) {
    drawBackpack(screenX + 6 * s, py - 4 * s, 0.9);
  }

  // 6. Arms & Sleeves
  const drawArm = (ax, ay, swing) => {
    ctx.fillStyle = primaryColor;
    ctx.fillRect(ax - 2 * s, ay, 4 * s, 7 * s);
    // Cuff
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(ax - 2 * s, ay + 5.5 * s, 4 * s, 1.5 * s);
    // Hand (Skin tone)
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(ax, ay + 8 * s + swing * 0.3, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  };

  if (isSouth || isNorth) {
    drawArm(screenX - 7.5 * s, torsoY + 1 * s, armStride);
    drawArm(screenX + 7.5 * s, torsoY + 1 * s, -armStride);
  } else if (isEast) {
    drawArm(screenX + 1 * s, torsoY + 1 * s, armStride);
  } else if (isWest) {
    drawArm(screenX - 1 * s, torsoY + 1 * s, -armStride);
  }

  // 7. Head & Adventure Hair (BL-95 Customization)
  const headY = py - 12.5 * s;
  const headR = isFemale ? 5.2 * s : 5.5 * s;

  // Face Skin Base
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(screenX + (isEast ? 1 * s : isWest ? -1 * s : 0), headY + 1 * s, headR, 0, Math.PI * 2);
  ctx.fill();

  // Hair Base & Texture (respecting hair style)
  if (hairStyle !== 'bald') {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    // Hair cap
    ctx.arc(screenX, headY - 1 * s, headR + 0.8 * s, Math.PI, Math.PI * 2);
    ctx.fill();

    // Side tufts / curls / bob
    if (hairStyle === 'bob') {
      ctx.fillRect(screenX - 5.5 * s, headY - 1 * s, 2.5 * s, 6 * s);
      ctx.fillRect(screenX + 3.0 * s, headY - 1 * s, 2.5 * s, 6 * s);
    } else if (hairStyle === 'curls') {
      ctx.beginPath();
      ctx.arc(screenX - 5 * s, headY - 1 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 5 * s, headY - 1 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(screenX - 4.5 * s, headY + 2 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 4.5 * s, headY + 2 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // short or ponytail tufts
      ctx.beginPath();
      ctx.arc(screenX - 4.5 * s, headY - 1 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 4.5 * s, headY - 1 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ponytail specific extension
    if (hairStyle === 'ponytail') {
      const ponySwing = player.isMoving ? Math.sin(stepCycle) * 3 * s : 0;
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      if (isNorth) {
        ctx.arc(screenX + ponySwing, headY - 5 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fillRect(screenX - 2.5 * s + ponySwing, headY - 5 * s, 5 * s, 7 * s);
      } else if (isSouth) {
        // Peek behind head
        ctx.arc(screenX + 3.5 * s + ponySwing, headY - 4 * s, 3 * s, 0, Math.PI * 2);
      } else if (isEast) {
        ctx.arc(screenX - 5 * s + ponySwing, headY - 3 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fillRect(screenX - 7 * s + ponySwing, headY - 3 * s, 4 * s, 6 * s);
      } else if (isWest) {
        ctx.arc(screenX + 5 * s + ponySwing, headY - 3 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fillRect(screenX + 3 * s + ponySwing, headY - 3 * s, 4 * s, 6 * s);
      }
      ctx.fill();
    }
  } else {
    // Bald / Cap: draw explorer cap
    ctx.fillStyle = p.cap || '#991b1b';
    ctx.beginPath();
    ctx.arc(screenX, headY - 0.5 * s, headR + 0.6 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    // Cap visor
    ctx.fillRect(screenX - (isWest ? 6.5 * s : 5 * s), headY - 1 * s, (isEast || isWest ? 11 * s : 10 * s), 2 * s);
  }

  if (isNorth) {
    if (hairStyle !== 'bald') {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(screenX, headY, headR + 0.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isSouth) {
    if (hairStyle !== 'bald') {
      // Bangs / fringe
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.moveTo(screenX - 5 * s, headY - 2 * s);
      ctx.lineTo(screenX - 2 * s, headY + 0.5 * s);
      ctx.lineTo(screenX, headY - 1 * s);
      ctx.lineTo(screenX + 3 * s, headY + 0.8 * s);
      ctx.lineTo(screenX + 5 * s, headY - 2 * s);
      ctx.closePath();
      ctx.fill();
    }

    // Expressive Eyes (with lashes for female presentation)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(screenX - 2.2 * s, headY + 2 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(screenX + 2.2 * s, headY + 2 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();

    if (isFemale) {
      // Eyelashes
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(screenX - 3.4 * s, headY + 1.2 * s);
      ctx.lineTo(screenX - 2.2 * s, headY + 0.9 * s);
      ctx.moveTo(screenX + 3.4 * s, headY + 1.2 * s);
      ctx.lineTo(screenX + 2.2 * s, headY + 0.9 * s);
      ctx.stroke();
    }

    // Eye catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(screenX - 2.6 * s, headY + 1.6 * s, 0.5 * s, 0, Math.PI * 2);
    ctx.arc(screenX + 1.8 * s, headY + 1.6 * s, 0.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = isFemale ? '#9f1239' : '#7c2d12';
    ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.arc(screenX, headY + 3.6 * s, 2 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (isEast) {
    // Profile eyes facing right
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(screenX + 3.5 * s, headY + 2 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
    if (isFemale) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(screenX + 4.5 * s, headY + 1.2 * s);
      ctx.lineTo(screenX + 3.5 * s, headY + 0.9 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(screenX + 3.8 * s, headY + 1.6 * s, 0.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (isWest) {
    // Profile eyes facing left
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(screenX - 3.5 * s, headY + 2 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
    if (isFemale) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(screenX - 4.5 * s, headY + 1.2 * s);
      ctx.lineTo(screenX - 3.5 * s, headY + 0.9 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(screenX - 3.8 * s, headY + 1.6 * s, 0.5 * s, 0, Math.PI * 2);
  }

  // 8. Archetype Headgear & Accents
  if (archetype === 'wizard') {
    // Conical Wizard Hat
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.moveTo(screenX - 7 * s, headY - 1.5 * s);
    ctx.lineTo(screenX + 7 * s, headY - 1.5 * s);
    ctx.lineTo(screenX, headY - 14 * s);
    ctx.closePath();
    ctx.fill();
    // Hat Brim
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(screenX - 8.5 * s, headY - 2.5 * s, 17 * s, 2.5 * s);
    // Gold Star / Rune
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(screenX, headY - 7 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === 'fighter') {
    // Warrior Iron Helm
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(screenX, headY - 1 * s, headR + 1 * s, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(screenX - (headR + 1 * s), headY - 2 * s, (headR + 1 * s) * 2, 2.5 * s);
  } else if (archetype === 'paladin') {
    // Greathelm with Golden Crest
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(screenX, headY - 1 * s, headR + 1 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    // Golden Crown Crest
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(screenX - 2 * s, headY - 9 * s, 4 * s, 5 * s);
    ctx.fillRect(screenX - 4 * s, headY - 7 * s, 8 * s, 3 * s);
  } else if (archetype === 'rogue') {
    // Shadow Cowl Hood
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(screenX, headY - 1.5 * s, headR + 1.2 * s, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
  } else if (archetype === 'cleric') {
    // Radiant Sun Circlet
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(screenX, headY - 5 * s, 7 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (archetype === 'ranger') {
    // Huntsman Cap with Plumage
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.ellipse(screenX, headY - 2 * s, 6.5 * s, 3.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crimson/Gold Feather
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(screenX + 3 * s, headY - 2 * s);
    ctx.lineTo(screenX + 7 * s, headY - 8 * s);
    ctx.lineTo(screenX + 4.5 * s, headY - 3 * s);
    ctx.closePath();
    ctx.fill();
  } else if (archetype === 'bard') {
    // Feathered Beret
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.ellipse(screenX + 1 * s, headY - 3 * s, 7 * s, 3.5 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(screenX - 2 * s, headY - 3 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Render Top-Down Explorer (Orthographic plan view of human explorer)
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} screenX
 * @param {number} screenY
 * @param {number} tileSize
 * @param {number} [rotationAngle=0]

/**
 * Render Top-Down Blueprint Explorer
 * @param {import('./player.js').Player} player
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} screenX
 * @param {number} screenY
 * @param {number} tileSize
 * @param {number} [rotationAngle=0]
 */
export function renderTopDownExplorer(player, ctx, screenX, screenY, tileSize, rotationAngle = 0) {
  const isOverhead = player.elevation === ELEVATION.OVERHEAD;
  const s = tileSize / 32;
  const stepBob = player.isMoving ? Math.sin(player.moveProgress * Math.PI) * (1.5 * s) : 0;
  const pulse = Math.sin(player.pulseTimer) * 0.15 + 0.85;

  ctx.save();

  // 1. Drop Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(screenX, screenY + 2 * s, 10 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Overhead indicator
  if (isOverhead) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.6 * pulse})`;
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath();
    ctx.arc(screenX, screenY, 14 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  const py = screenY - stepBob;
  const screenFacing = player.getScreenFacing(player.facing, rotationAngle);
  const p = player.palette || EXPLORER_OUTFITS.classic;
  const custom = player.customization || {};
  const primaryColor = custom.primaryColor || p.shirt;
  const secondaryColor = custom.secondaryColor || p.shirtDark;

  // 2. Backpack (offset opposite facing)
  let packX = screenX;
  let packY = py;
  if (screenFacing === 'south') packY -= 5 * s;
  else if (screenFacing === 'north') packY += 5 * s;
  else if (screenFacing === 'east') packX -= 5 * s;
  else if (screenFacing === 'west') packX += 5 * s;

  ctx.fillStyle = p.pack;
  ctx.strokeStyle = p.packDark;
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  drawRoundRect(ctx, packX - 6 * s, packY - 5 * s, 12 * s, 10 * s, 3 * s);
  ctx.fill();
  ctx.stroke();

  // Bedroll on backpack
  ctx.fillStyle = p.bedroll;
  ctx.beginPath();
  drawRoundRect(ctx, packX - 5 * s, packY - 6.5 * s, 10 * s, 3 * s, 1.5 * s);
  ctx.fill();

  // 3. Shoulders with Outfit Pattern
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.ellipse(screenX, py, 11 * s, 6.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outfit Secondary Trim / Plaid
  ctx.fillStyle = secondaryColor;
  ctx.fillRect(screenX - 8 * s, py - 1 * s, 16 * s, 2 * s);
  ctx.fillRect(screenX - 4 * s, py - 2 * s, 2 * s, 4 * s);
  ctx.fillRect(screenX + 2 * s, py - 2 * s, 2 * s, 4 * s);

  // 4. Pants Cuffs Peeking (when moving)
  if (player.isMoving) {
    const legOffset = Math.sin(player.moveProgress * Math.PI * 2) * 3 * s;
    ctx.fillStyle = p.pants;
    if (screenFacing === 'south' || screenFacing === 'north') {
      ctx.fillRect(screenX - 5 * s, py + 5 * s + legOffset, 3 * s, 2 * s);
      ctx.fillRect(screenX + 2 * s, py + 5 * s - legOffset, 3 * s, 2 * s);
    } else {
      ctx.fillRect(screenX - 2 * s + legOffset, py + 5 * s, 4 * s, 2 * s);
    }
  }

  // 5. Head with Hair (BL-95 Customization)
  const hairColor = CHARACTER_CUSTOMIZATION?.HAIR_COLORS?.[custom.hairColor]?.color || p.hair;
  const hairStyle = custom.hairStyle || 'short';

  if (hairStyle === 'bald') {
    ctx.fillStyle = p.cap || '#991b1b';
    ctx.beginPath();
    ctx.arc(screenX, py - 1 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(screenX, py - 1 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();

    // Hair texture & tufts
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    if (hairStyle === 'curls') {
      ctx.arc(screenX - 4 * s, py - 2 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 4 * s, py - 2 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.arc(screenX, py - 5 * s, 3.5 * s, 0, Math.PI * 2);
    } else if (hairStyle === 'ponytail') {
      // Ponytail tuft sticking out back
      let pX = screenX;
      let pY = py - 1 * s;
      if (screenFacing === 'north') pY += 6 * s;
      else if (screenFacing === 'south') pY -= 6 * s;
      else if (screenFacing === 'east') pX -= 6 * s;
      else if (screenFacing === 'west') pX += 6 * s;
      ctx.arc(pX, pY, 3.8 * s, 0, Math.PI * 2);
    } else if (hairStyle === 'bob') {
      ctx.arc(screenX - 4 * s, py - 1 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 4 * s, py - 1 * s, 3.5 * s, 0, Math.PI * 2);
    } else {
      ctx.arc(screenX - 2 * s, py - 2 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(screenX + 2 * s, py - 2 * s, 3 * s, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // 6. Directional Facing Compass / Visor
  let dirX = 0;
  let dirY = 0;
  if (screenFacing === 'north') dirY = -7 * s;
  else if (screenFacing === 'south') dirY = 7 * s;
  else if (screenFacing === 'east') dirX = 7 * s;
  else if (screenFacing === 'west') dirX = -7 * s;

  // Golden compass needle / directional indicator
  ctx.fillStyle = '#fbbf24';
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(screenX + dirX, py + dirY, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();

  // 7. Carried Riddle Item indicator floating above shoulder
  if (player.carriedRiddleItem) {
    const badgeX = screenX + 9 * s;
    const badgeY = py - 10 * s;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = player.carriedRiddleItem.color || '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 6.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(8 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(player.carriedRiddleItem.symbol || '🗿', badgeX, badgeY);
  }

  ctx.restore();
}
