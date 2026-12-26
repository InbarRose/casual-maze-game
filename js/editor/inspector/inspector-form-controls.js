/**
 * Entity Inspector Form Controls & Architecture Clash Helpers (BL-137, ADR-007)
 * Preserves updateArchitectureClashNotice / applySmartArchitectureSuggestion for reuse (BL-199).
 */

import {
  KEY_COLOR_PRESETS,
  LEVER_TILE_OPTIONS,
  LAYERS,
  TILES,
  INTERACT_APPROACHES,
  formatXYZ,
} from '../../core/constants.js';

export function createStyleSelectorRow(inspector, label, currentStyle, stylePresets, onSelect) {
  const row = document.createElement('div');
  row.className = 'form-row';

  let cardsHtml = '';
  stylePresets.forEach(preset => {
    const isSel = (currentStyle || stylePresets[0].id) === preset.id;
    cardsHtml += `
      <div class="style-choice-card ${isSel ? 'active' : ''}" data-style-id="${preset.id}" style="border:1px solid ${isSel ? 'var(--accent)' : 'var(--border)'}; background:${isSel ? 'rgba(56,189,248,0.12)' : 'rgba(255,255,255,0.03)'}; border-radius:var(--radius-sm); padding:0.5rem 0.6rem; cursor:pointer; display:flex; align-items:center; gap:0.6rem; transition:all 0.15s ease;">
        <span style="font-size:1.4rem;">${preset.icon}</span>
        <div style="flex:1; min-width:0;">
          <div style="font-size:0.82rem; font-weight:700; color:${isSel ? 'var(--accent)' : 'var(--text-main)'};">${preset.label}</div>
          <div style="font-size:0.7rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${preset.desc}</div>
        </div>
      </div>
    `;
  });

  row.innerHTML = `
    <label>${label}</label>
    <div class="style-cards-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:0.45rem; max-height:190px; overflow-y:auto; padding-right:0.2rem;">
      ${cardsHtml}
    </div>
  `;

  const cards = row.querySelectorAll('.style-choice-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const styleId = card.dataset.styleId;
      cards.forEach(c => {
        const match = c.dataset.styleId === styleId;
        c.classList.toggle('active', match);
        c.style.border = match ? '1px solid var(--accent)' : '1px solid var(--border)';
        c.style.background = match ? 'rgba(56,189,248,0.12)' : 'rgba(255,255,255,0.03)';
        const title = c.querySelector('div > div:first-child');
        if (title) title.style.color = match ? 'var(--accent)' : 'var(--text-main)';
      });
      const matchPreset = stylePresets.find(p => p.id === styleId);
      if (matchPreset && onSelect) {
        onSelect(matchPreset);
      }
    });
  });

  return row;
}

export function createSelectRow(inspector, label, id, value, options, onChange) {
  const row = document.createElement('div');
  row.className = 'form-row';

  let optsHtml = '';
  options.forEach(opt => {
    optsHtml += `<option value="${opt.value}" ${opt.value === value ? 'selected' : ''}>${opt.label}</option>`;
  });

  row.innerHTML = `
    <label for="${id}">${label}</label>
    <select id="${id}" class="select-field">${optsHtml}</select>
  `;

  const sel = row.querySelector(`#${id}`);
  sel.addEventListener('change', () => {
    if (onChange) onChange(sel.value);
  });

  return row;
}

export function renderTargetsList(inspector, container, targets) {
  container.innerHTML = '';

  if (targets.length === 0) {
    container.innerHTML = '<div style="font-size:0.78rem; color:var(--text-muted); padding:0.6rem; text-align:center; border:1px dashed var(--border); border-radius:var(--radius-sm);">No target tiles linked yet. Click <strong>"+ Pick Target Tile"</strong> to wire tiles on the canvas!</div>';
    return;
  }

  targets.forEach((t, idx) => {
    // Default fallback values
    if (t.stateA === undefined) t.stateA = 0; // Floor when active
    if (t.stateB === undefined) t.stateB = 1; // Wall when inactive
    if (!t.layer) t.layer = LAYERS.GROUND;

    const item = document.createElement('div');
    item.className = 'target-item-card';
    item.style.cssText = 'background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:var(--radius-sm); padding:0.6rem; margin-bottom:0.5rem; display:flex; flex-direction:column; gap:0.4rem;';

    let optionsA = '';
    let optionsB = '';
    LEVER_TILE_OPTIONS.forEach(opt => {
      optionsA += `<option value="${opt.value}" ${String(t.stateA) === String(opt.value) ? 'selected' : ''}>${opt.label}</option>`;
      optionsB += `<option value="${opt.value}" ${String(t.stateB) === String(opt.value) ? 'selected' : ''}>${opt.label}</option>`;
    });

    item.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div style="display:flex; align-items:center; gap:0.4rem; font-family:var(--font-mono); font-size:0.8rem; font-weight:700; color:var(--accent);">
          <span>🎯 Target #${idx + 1}: (${t.x}, ${t.y})</span>
          <select class="select-field sel-target-layer" style="padding:0.1rem 0.4rem; font-size:0.72rem; width:auto;">
            <option value="ground" ${t.layer === 'ground' ? 'selected' : ''}>Ground (0)</option>
            <option value="overhead" ${t.layer === 'overhead' ? 'selected' : ''}>Overhead (1)</option>
          </select>
        </div>
        <button type="button" class="btn btn-danger btn-sm btn-del-target" title="Remove target" style="padding:0.15rem 0.45rem; font-size:0.7rem;">✕</button>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; font-size:0.75rem;">
        <div>
          <label style="font-size:0.7rem; color:var(--emerald); margin-bottom:0.15rem; display:block;">Active / Pulled State (State A):</label>
          <select class="select-field sel-target-state-a" style="font-size:0.75rem; padding:0.25rem 0.4rem;">${optionsA}</select>
        </div>
        <div>
          <label style="font-size:0.7rem; color:var(--rose); margin-bottom:0.15rem; display:block;">Inactive / Rest State (State B):</label>
          <select class="select-field sel-target-state-b" style="font-size:0.75rem; padding:0.25rem 0.4rem;">${optionsB}</select>
        </div>
      </div>
    `;

    const selLayer = item.querySelector('.sel-target-layer');
    selLayer.addEventListener('change', () => {
      t.layer = selLayer.value;
    });

    const selA = item.querySelector('.sel-target-state-a');
    selA.addEventListener('change', () => {
      const val = selA.value;
      t.stateA = !isNaN(Number(val)) ? Number(val) : val;
    });

    const selB = item.querySelector('.sel-target-state-b');
    selB.addEventListener('change', () => {
      const val = selB.value;
      t.stateB = !isNaN(Number(val)) ? Number(val) : val;
    });

    item.querySelector('.btn-del-target').addEventListener('click', () => {
      targets.splice(idx, 1);
      inspector.renderTargetsList(container, targets);
      const countSpan = inspector.modal.querySelector('#targets-count');
      if (countSpan) countSpan.textContent = targets.length;
    });

    container.appendChild(item);
  });
}

export function createInputRow(inspector, label, id, value, type = 'text') {
  const row = document.createElement('div');
  row.className = 'form-row';
  row.innerHTML = `
    <label for="${id}">${label}</label>
    <input type="${type}" id="${id}" class="input-field" value="${value}" />
  `;
  return row;
}

export function createColorPaletteRow(inspector, label, id, value, onPresetSelected) {
  const row = document.createElement('div');
  row.className = 'form-row';

  let swatchesHtml = '';
  KEY_COLOR_PRESETS.forEach(p => {
    swatchesHtml += `
      <button type="button" class="color-swatch-chip" data-color="${p.color}" data-name="${p.name}" title="${p.name} (${p.label})" style="background:${p.color}; width:24px; height:24px; border-radius:50%; border:2px solid ${value === p.color ? '#ffffff' : 'transparent'}; cursor:pointer; box-shadow: 0 0 6px ${p.color}40;"></button>
    `;
  });

  row.innerHTML = `
    <label for="${id}">${label}</label>
    <div style="display:flex; flex-direction:column; gap:0.4rem;">
      <div style="display:flex; gap:0.5rem; align-items:center;">
        <input type="color" id="${id}" class="input-field" value="${value}" style="width:44px; height:34px; padding:2px; cursor:pointer;" />
        <input type="text" id="${id}-hex" class="input-field" value="${value}" style="flex:1;" />
      </div>
      <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap; padding-top:0.2rem;">
        <span style="font-size:0.75rem; color:var(--text-muted);">Quick Presets:</span>
        ${swatchesHtml}
      </div>
    </div>
  `;

  const colorInput = row.querySelector(`#${id}`);
  const hexInput = row.querySelector(`#${id}-hex`);
  const swatchBtns = row.querySelectorAll('.color-swatch-chip');

  const updateActiveSwatches = (hex) => {
    swatchBtns.forEach(btn => {
      btn.style.border = btn.dataset.color.toLowerCase() === hex.toLowerCase() ? '2px solid #ffffff' : '2px solid transparent';
    });
  };

  colorInput.addEventListener('input', () => {
    hexInput.value = colorInput.value;
    updateActiveSwatches(colorInput.value);
  });

  hexInput.addEventListener('input', () => {
    if (/^#[0-9A-Fa-f]{6}$/.test(hexInput.value)) {
      colorInput.value = hexInput.value;
      updateActiveSwatches(hexInput.value);
    }
  });

  swatchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.color;
      const name = btn.dataset.name;
      colorInput.value = col;
      hexInput.value = col;
      updateActiveSwatches(col);
      if (onPresetSelected) {
        onPresetSelected({ color: col, name });
      }
    });
  });

  return row;
}

export function createKeySelectorRow(inspector, label, id, value, existingKeys, onSelectKey) {
  const row = document.createElement('div');
  row.className = 'form-row';

  let options = `<option value="">-- Select or Type Key ID --</option>`;
  for (const k of existingKeys) {
    options += `<option value="${k.id}" ${k.id === value ? 'selected' : ''}>${k.name || k.id} (${k.id})</option>`;
  }

  row.innerHTML = `
    <label for="${id}">${label}</label>
    <select id="${id}-select" class="select-field" style="margin-bottom:0.35rem;">${options}</select>
    <input type="text" id="${id}" class="input-field" value="${value}" placeholder="or enter custom key ID" />
  `;

  const select = row.querySelector(`#${id}-select`);
  const input = row.querySelector(`#${id}`);

  select.addEventListener('change', () => {
    if (select.value) {
      input.value = select.value;
      const match = existingKeys.find(k => k.id === select.value);
      if (match && onSelectKey) {
        onSelectKey(match);
      }
    }
  });

  return row;
}

export function createTextareaRow(inspector, label, id, value) {
  const row = document.createElement('div');
  row.className = 'form-row';
  row.innerHTML = `
    <label for="${id}">${label}</label>
    <textarea id="${id}" class="input-field" rows="2" style="resize:vertical;">${value || ''}</textarea>
  `;
  return row;
}

export function createEntitySelectorRow(inspector, label, id, value, items, placeholder = 'Select or enter ID...') {
  const row = document.createElement('div');
  row.className = 'form-row';

  let options = `<option value="">-- ${placeholder} --</option>`;
  for (const item of items) {
    options += `<option value="${item.id}" ${item.id === value ? 'selected' : ''}>${item.label}</option>`;
  }

  row.innerHTML = `
    <label for="${id}">${label}</label>
    <select id="${id}-select" class="select-field" style="margin-bottom:0.35rem;">${options}</select>
    <input type="text" id="${id}" class="input-field" value="${value}" placeholder="or custom ID" />
  `;

  const select = row.querySelector(`#${id}-select`);
  const input = row.querySelector(`#${id}`);

  select?.addEventListener('change', () => {
    if (select.value) {
      input.value = select.value;
    }
  });

  return row;
}

export function createApproachSelectorRow(inspector, label, currentDirections, onChange) {
  const row = document.createElement('div');
  row.className = 'form-row';
  const active = Array.isArray(currentDirections) && currentDirections.length > 0 ? currentDirections : ['north', 'south', 'east', 'west', 'self'];

  let checkboxesHtml = '';
  (INTERACT_APPROACHES || []).forEach(app => {
    const isChecked = active.includes(app.id);
    checkboxesHtml += `
      <label style="display:inline-flex; align-items:center; gap:0.35rem; font-size:0.75rem; margin-right:0.6rem; cursor:pointer;">
        <input type="checkbox" class="chk-approach-dir" value="${app.id}" ${isChecked ? 'checked' : ''} />
        <span>${app.label}</span>
      </label>
    `;
  });

  row.innerHTML = `
    <label>${label}</label>
    <div style="display:flex; flex-wrap:wrap; gap:0.4rem; padding:0.3rem 0;">
      ${checkboxesHtml}
    </div>
    <div style="font-size:0.7rem; color:var(--text-muted); margin-top:0.2rem;">
      Uncheck directions to restrict which sides the player can interact from (e.g. only from the South wall or front).
    </div>
  `;

  const checkboxes = row.querySelectorAll('.chk-approach-dir');
  checkboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      const checkedValues = Array.from(checkboxes).filter(c => c.checked).map(c => c.value);
      if (onChange) {
        onChange(checkedValues.length === (INTERACT_APPROACHES?.length || 5) ? null : checkedValues);
      }
    });
  });

  return row;
}

export function updateArchitectureClashNotice(inspector, container, entity) {
  const noticeEl = container.querySelector('.clash-notice');
  if (!noticeEl) return;

  const level = inspector.levelRef;
  if (!level) {
    noticeEl.innerHTML = '';
    return;
  }

  const ground = level.layers?.ground || [];
  const entities = level.entities || [];
  const isSpawn = entity.type === 'spawn' || entity.type === 'test_spawn';
  const isWallPortal = (isSpawn && (entity.style === 'wall_doorway' || entity.wallDirection === 'north')) ||
                       (!isSpawn && (entity.style === 'wall_archway' || entity.wallDirection === 'north'));

  if (!isWallPortal) {
    noticeEl.innerHTML = '<span style="color:var(--text-muted);">✨ Freestanding architecture active (no wall anchor).</span>';
    return;
  }

  // Check if North tile is actually a wall
  const northTile = ground[entity.y - 1]?.[entity.x];
  const isNorthWall = northTile === TILES.WALL || northTile === TILES.SECRET_WALL;

  if (!isNorthWall) {
    noticeEl.innerHTML = '<span style="color:var(--amber); font-weight:600;">⚠️ No wall exists at (' + entity.x + ', ' + (entity.y - 1) + ') to mount this doorway onto!</span>';
    return;
  }

  // Check if another entity clashes on the doorway wall or threshold
  const clash = entities.find(e => (e.x === entity.x && e.y === entity.y - 1) || (e.x === entity.x && e.y === entity.y && e.id !== entity.id));
  if (clash) {
    noticeEl.innerHTML = `<span style="color:var(--rose); font-weight:600;">❌ Clash: Doorway overlaps "${clash.id}" (${clash.type}) at (${clash.x}, ${clash.y})!</span>`;
    return;
  }

  noticeEl.innerHTML = '<span style="color:var(--emerald); font-weight:600;">✓ Doorway cleanly anchored to North wall drop face with 0 clashes.</span>';
}

export function applySmartArchitectureSuggestion(inspector, entity, kind, container) {
  const level = inspector.levelRef;
  if (!level) return;

  const ground = level.layers?.ground || [];
  const entities = level.entities || [];
  const isWall = (x, y) => ground[y]?.[x] === TILES.WALL || ground[y]?.[x] === TILES.SECRET_WALL;

  const hasNorthWall = isWall(entity.x, entity.y - 1);
  const hasClashOnNorth = entities.some(e => (e.x === entity.x && e.y === entity.y - 1) || (e.x === entity.x && e.y === entity.y && e.id !== entity.id));

  if (hasNorthWall && !hasClashOnNorth) {
    // Clean North wall available -> Wall Doorway / Archway
    entity.wallDirection = 'north';
    entity.style = kind === 'spawn' ? 'wall_doorway' : 'wall_archway';
  } else {
    // Surrounded by open air or wall face occupied -> Freestanding
    entity.wallDirection = 'none';
    entity.style = kind === 'spawn' ? 'stairs_down' : 'portal';
  }

  // Refresh UI controls
  const wallDirSelect = container.querySelector('#entity-wall-direction');
  if (wallDirSelect) {
    wallDirSelect.value = entity.wallDirection;
  }

  if (inspector.bodyEl) {
    inspector.renderForm();
  } else {
    inspector.updateArchitectureClashNotice(container, entity);
  }
}
