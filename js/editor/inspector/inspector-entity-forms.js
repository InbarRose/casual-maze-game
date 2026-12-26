/**
 * Entity Inspector Per-Type Property Form Renderer (BL-137, ADR-007)
 */

import {
  ENTITY_TYPES,
  LEVER_TILE_OPTIONS,
  KEY_STYLES,
  DOOR_STYLES,
  LEVER_STYLES,
  PEDESTAL_STYLES,
  RIDDLE_ITEM_STYLES,
  SPAWN_STYLE_PRESETS,
  EXIT_STYLE_PRESETS,
  WALL_DIRECTIONS,
  formatXYZ,
  getElevationLabel,
} from '../../core/constants.js';

export function renderEntityForm(inspector) {
  const e = inspector.currentEntity;
  if (!e) return;

  const isSystemObj = ['spawn', 'test_spawn', 'exit'].includes(e.type);
  inspector.titleEl.textContent = `Configure ${e.type ? e.type.toUpperCase() : 'OBJECT'}: ${e.id || e.name || ''}`;
  inspector.bodyEl.innerHTML = '';

  if (inspector.btnDelete) {
    inspector.btnDelete.style.display = isSystemObj ? 'none' : 'inline-flex';
  }

  const container = document.createElement('div');
  container.className = 'entity-props-form';

  // 1. Common: ID & Location
  const ez = e.z ?? e.elevation ?? 0;
  if (!isSystemObj) {
    container.appendChild(inspector.createInputRow('ID / Code', 'entity-id', e.id || '', 'text'));
  }

  // Common: Z-Level / Elevation
  container.appendChild(inspector.createSelectRow(`Location: ${formatXYZ(e.x, e.y, ez)} • Elevation (Z-Level)`, 'entity-z-level', String(ez), [
    { value: '1', label: 'Overhead / Bridge / Canopy (Z = 1)' },
    { value: '0', label: 'Ground Floor (Z = 0)' },
    { value: '-1', label: 'Basement / Crypt (Z = -1)' },
  ], (val) => {
    e.z = Number(val) || 0;
    e.elevation = e.z;
  }));

  // 2. Type Specific: Key
  if (e.type === ENTITY_TYPES.KEY) {
    container.appendChild(inspector.createInputRow('Key / Item Name', 'entity-name', e.name || 'Golden Key', 'text'));
    
    // Art Style Variant
    container.appendChild(inspector.createStyleSelectorRow('Alternative Art / Item Style', e.style || 'classic', KEY_STYLES, (sel) => {
      e.style = sel.id;
    }));

    // Glow Intensity Setting
    container.appendChild(inspector.createSelectRow('Aura Glow Intensity', 'entity-glow', e.glowEffect || 'vibrant', [
      { value: 'subtle', label: 'Subtle Glow (6px)' },
      { value: 'vibrant', label: 'Vibrant Glow (14px)' },
      { value: 'pulse', label: 'Pulsing Aura (18px Dynamic)' },
    ], (val) => {
      e.glowEffect = val;
    }));

    // Color Theme Palette
    container.appendChild(inspector.createColorPaletteRow('Key Color & Preset', 'entity-color', e.color || '#fbbf24', (preset) => {
      const nameInput = container.querySelector('#entity-name');
      if (nameInput && (!nameInput.value || nameInput.value.includes('Key'))) {
        nameInput.value = preset.name;
      }
    }));
  }

  // 3. Type Specific: Door
  if (e.type === ENTITY_TYPES.DOOR) {
    const existingKeys = (inspector.levelRef?.entities || []).filter(item => item.type === ENTITY_TYPES.KEY);
    container.appendChild(inspector.createKeySelectorRow('Required Key ID', 'entity-requires-key', e.requiresKey || '', existingKeys, (selectedKey) => {
      if (selectedKey?.color) {
        const colorInput = container.querySelector('#entity-color');
        const hexInput = container.querySelector('#entity-color-hex');
        if (colorInput) colorInput.value = selectedKey.color;
        if (hexInput) hexInput.value = selectedKey.color;
      }
    }));

    // Art Style Variant
    container.appendChild(inspector.createStyleSelectorRow('Alternative Barrier Style', e.style || 'classic', DOOR_STYLES, (sel) => {
      e.style = sel.id;
    }));

    // Orientation Setting
    container.appendChild(inspector.createSelectRow('Gate Orientation', 'entity-orientation', e.orientation || 'auto', [
      { value: 'auto', label: 'Auto (Detect walls)' },
      { value: 'vertical', label: 'Vertical (Portcullis)' },
      { value: 'horizontal', label: 'Horizontal (Crossbar)' },
    ], (val) => {
      e.orientation = val;
    }));

    container.appendChild(inspector.createColorPaletteRow('Door Theme Color', 'entity-color', e.color || '#fbbf24'));
  }

  // 4. Type Specific: Lever
  if (e.type === ENTITY_TYPES.LEVER) {
    container.appendChild(inspector.createInputRow('Switch / Mechanism Name', 'entity-name', e.name || 'Floor Switch', 'text'));

    // Art Style Variant
    container.appendChild(inspector.createStyleSelectorRow('Alternative Mechanism Style', e.style || 'switch_lever', LEVER_STYLES, (sel) => {
      e.style = sel.id;
    }));

    // One-Way / Reversible Trigger Setting
    const modeRow = document.createElement('div');
    modeRow.className = 'form-row';
    modeRow.innerHTML = `
      <label>Mechanism Behavior</label>
      <div style="display:flex; gap:1.2rem; align-items:center; background:rgba(255,255,255,0.03); padding:0.6rem 0.8rem; border-radius:var(--radius-sm); border:1px solid var(--border);">
        <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; font-size:0.82rem; margin:0;">
          <input type="checkbox" id="entity-one-way" ${e.oneWay ? 'checked' : ''} style="width:16px; height:16px; cursor:pointer;" />
          <span>Single-Use Trigger (One-Way lock)</span>
        </label>
      </div>
    `;
    const chkOneWay = modeRow.querySelector('#entity-one-way');
    chkOneWay.addEventListener('change', () => {
      e.oneWay = chkOneWay.checked;
    });
    container.appendChild(modeRow);

    // Initial State Switch & Test Trigger Button
    const stateRow = document.createElement('div');
    stateRow.className = 'form-row';
    stateRow.innerHTML = `
      <label>Initial State &amp; Preview</label>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; background:rgba(255,255,255,0.03); padding:0.6rem 0.8rem; border-radius:var(--radius-sm); border:1px solid var(--border);">
        <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; font-size:0.85rem; font-weight:600; margin:0;">
          <input type="checkbox" id="entity-state" ${e.state ? 'checked' : ''} style="width:18px; height:18px; cursor:pointer;" />
          <span style="color:${e.state ? 'var(--accent)' : 'var(--text-muted)'}">${e.state ? 'ACTIVE / OPEN' : 'INACTIVE / CLOSED'}</span>
        </label>
        <button type="button" id="btn-test-toggle-lever" class="btn btn-secondary btn-sm" title="Toggle switch to preview linked labyrinth changes">⚡ Test Toggle</button>
      </div>
    `;

    const chkState = stateRow.querySelector('#entity-state');
    chkState.addEventListener('change', () => {
      e.state = chkState.checked;
      const lbl = stateRow.querySelector('span');
      if (lbl) {
        lbl.textContent = e.state ? 'ACTIVE / OPEN' : 'INACTIVE / CLOSED';
        lbl.style.color = e.state ? 'var(--accent)' : 'var(--text-muted)';
      }
    });

    stateRow.querySelector('#btn-test-toggle-lever').addEventListener('click', () => {
      if (inspector.onTestToggle) {
        inspector.onTestToggle(e);
        chkState.checked = e.state;
        const lbl = stateRow.querySelector('span');
        if (lbl) {
          lbl.textContent = e.state ? 'ACTIVE / OPEN' : 'INACTIVE / CLOSED';
          lbl.style.color = e.state ? 'var(--accent)' : 'var(--text-muted)';
        }
      }
    });

    container.appendChild(stateRow);

    // Wiring Targets List
    const targetsContainer = document.createElement('div');
    targetsContainer.className = 'form-row';
    targetsContainer.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
        <label style="margin:0;">Linked Mechanism Target Tiles (${e.targets ? e.targets.length : 0})</label>
        <button type="button" id="btn-add-target" class="btn btn-primary btn-sm" style="font-size:0.75rem; padding:0.25rem 0.5rem;">+ Wire Target</button>
      </div>
      <div id="lever-targets-list" style="display:flex; flex-direction:column; gap:0.4rem; max-height:160px; overflow-y:auto;"></div>
    `;

    inspector.renderTargetsList(targetsContainer.querySelector('#lever-targets-list'), e);
    container.appendChild(targetsContainer);

    targetsContainer.querySelector('#btn-add-target').addEventListener('click', () => {
      inspector.saveCurrentForm();
      inspector.close();
      if (inspector.onStartPickTarget) {
        inspector.onStartPickTarget(e);
      }
    });
  }

  // 5. Type Specific: Spawn Point
  if (e.type === 'spawn' || e.type === 'test_spawn') {
    container.appendChild(inspector.createStyleSelectorRow('Entrance Visual Style', e.style || 'stairs_down', SPAWN_STYLE_PRESETS, (sel) => {
      e.style = sel.id;
      inspector.updateArchitectureClashNotice(container, e);
    }));

    container.appendChild(inspector.createSelectRow('Wall Anchor Orientation', 'entity-wall-direction', e.wallDirection || 'none', WALL_DIRECTIONS.map(d => ({
      value: d.id,
      label: d.label,
    })), (val) => {
      e.wallDirection = val;
      inspector.updateArchitectureClashNotice(container, e);
    }));

    // Smart Suggestion & Clash Detection Container
    const suggestRow = document.createElement('div');
    suggestRow.className = 'form-row';
    suggestRow.style.cssText = 'background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:var(--radius-sm); padding:0.6rem 0.8rem; display:flex; flex-direction:column; gap:0.4rem;';
    suggestRow.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.78rem; font-weight:600; color:var(--text-muted);">Architectural Assistant</span>
        <button type="button" class="btn btn-secondary btn-sm btn-suggest-spawn" style="padding:0.2rem 0.5rem; font-size:0.75rem;">💡 Suggest Style &amp; Wall</button>
      </div>
      <div class="clash-notice" style="font-size:0.75rem;"></div>
    `;
    container.appendChild(suggestRow);

    suggestRow.querySelector('.btn-suggest-spawn').addEventListener('click', () => {
      inspector.applySmartArchitectureSuggestion(e, 'spawn', container);
    });

    inspector.updateArchitectureClashNotice(container, e);
  }

  // 6. Type Specific: Exit Portal
  if (e.type === 'exit') {
    container.appendChild(inspector.createStyleSelectorRow('Exit Visual Style', e.style || 'portal', EXIT_STYLE_PRESETS, (sel) => {
      e.style = sel.id;
      inspector.updateArchitectureClashNotice(container, e);
    }));

    container.appendChild(inspector.createSelectRow('Wall Anchor Orientation', 'entity-wall-direction', e.wallDirection || 'none', WALL_DIRECTIONS.map(d => ({
      value: d.id,
      label: d.label,
    })), (val) => {
      e.wallDirection = val;
      inspector.updateArchitectureClashNotice(container, e);
    }));

    // Smart Suggestion & Clash Detection Container
    const suggestRow = document.createElement('div');
    suggestRow.className = 'form-row';
    suggestRow.style.cssText = 'background:rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:var(--radius-sm); padding:0.6rem 0.8rem; display:flex; flex-direction:column; gap:0.4rem;';
    suggestRow.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.78rem; font-weight:600; color:var(--text-muted);">Architectural Assistant</span>
        <button type="button" class="btn btn-secondary btn-sm btn-suggest-exit" style="padding:0.2rem 0.5rem; font-size:0.75rem;">💡 Suggest Style &amp; Wall</button>
      </div>
      <div class="clash-notice" style="font-size:0.75rem;"></div>
    `;
    container.appendChild(suggestRow);

    suggestRow.querySelector('.btn-suggest-exit').addEventListener('click', () => {
      inspector.applySmartArchitectureSuggestion(e, 'exit', container);
    });

    inspector.updateArchitectureClashNotice(container, e);
  }

  // 7. Type Specific: Riddle Pedestal
  if (e.type === ENTITY_TYPES.PEDESTAL) {
    container.appendChild(inspector.createInputRow('Pedestal Title / Name', 'entity-name', e.name || 'Stone Pedestal', 'text'));
    container.appendChild(inspector.createTextareaRow('Riddle Inscription / Hint', 'entity-riddle-hint', e.riddleHint || ''));
    container.appendChild(inspector.createInputRow('Puzzle Group ID', 'entity-puzzle-group', e.puzzleGroupId || 'pedestal_group_1', 'text'));

    const existingRiddleItems = (inspector.levelRef?.entities || []).filter(item => item.type === ENTITY_TYPES.RIDDLE_ITEM);
    container.appendChild(inspector.createEntitySelectorRow(
      'Accepted Riddle Item',
      'entity-accepted-item',
      e.acceptedItemId || '',
      existingRiddleItems.map(item => ({
        id: item.id,
        label: `${item.symbol || '🦅'} ${item.name || item.id} (${item.id})`
      })),
      'Select or enter required Riddle Item ID...'
    ));

    const existingDoors = (inspector.levelRef?.entities || []).filter(item => item.type === ENTITY_TYPES.DOOR);
    container.appendChild(inspector.createEntitySelectorRow(
      'Target Door to Unlock upon Group Solve',
      'entity-target-door',
      e.targetDoorId || '',
      existingDoors.map(d => ({
        id: d.id,
        label: `🚪 ${d.id} (${d.name || d.color || 'Door'})`
      })),
      'Select or enter target Door ID...'
    ));

    container.appendChild(inspector.createStyleSelectorRow('Pedestal Visual Style', e.styleId || 'pedestal_stone', PEDESTAL_STYLES, (sel) => {
      e.styleId = sel.id;
    }));
  }

  // 8. Type Specific: Carryable Riddle Item / Relic
  if (e.type === ENTITY_TYPES.RIDDLE_ITEM) {
    container.appendChild(inspector.createInputRow('Item / Statue Name', 'entity-name', e.name || 'Falcon Statue', 'text'));
    container.appendChild(inspector.createInputRow('Glyph / Emoji Symbol', 'entity-symbol', e.symbol || '🦅', 'text'));
    container.appendChild(inspector.createInputRow('Item Type Identifier', 'entity-item-type', e.itemType || 'falcon_statue', 'text'));
    container.appendChild(inspector.createTextareaRow('Lore / Inspection Clue', 'entity-desc', e.description || ''));

    container.appendChild(inspector.createStyleSelectorRow('Relic Art Style', e.styleId || 'statue_falcon', RIDDLE_ITEM_STYLES, (sel) => {
      e.styleId = sel.id;
      const symInput = container.querySelector('#entity-symbol');
      if (symInput && sel.icon) {
        symInput.value = sel.icon;
        e.symbol = sel.icon;
      }
    }));
  }

  // 9. Type Specific: Checkpoint
  if (e.type === ENTITY_TYPES.CHECKPOINT) {
    container.appendChild(inspector.createInputRow('Beacon / Checkpoint Name', 'entity-name', e.name || 'Sanctuary Beacon', 'text'));
  }

  // 10. Type Specific: Wall Note / Lore
  if (e.type === ENTITY_TYPES.NOTE) {
    container.appendChild(inspector.createInputRow('Note / Inscription Title', 'entity-note-title', e.title || 'Carved Inscription', 'text'));
    container.appendChild(inspector.createTextareaRow('Inscription / Lore Text', 'entity-note-text', e.text || ''));
  }

  // 11. Type Specific: Bonus Item
  if (e.type === ENTITY_TYPES.BONUS_ITEM) {
    container.appendChild(inspector.createInputRow('Item Name', 'entity-name', e.name || 'Sapphire Gem', 'text'));
    container.appendChild(inspector.createInputRow('Score Points', 'entity-points', String(e.points || 100), 'number'));
  }

  // 12. Allowed Approach Directions for Interactables (BL-85)
  const interactableTypes = [ENTITY_TYPES.LEVER, 'lever', ENTITY_TYPES.SIGNPOST, ENTITY_TYPES.WALL_DECOR, ENTITY_TYPES.PUZZLE_GATE, ENTITY_TYPES.PEDESTAL, ENTITY_TYPES.RIDDLE_ITEM, ENTITY_TYPES.DOOR];
  if (interactableTypes.includes(e.type)) {
    container.appendChild(inspector.createApproachSelectorRow('Allowed Interaction Approaches', e.interactDirections, (dirs) => {
      e.interactDirections = dirs;
    }));
  }

  inspector.bodyEl.appendChild(container);
}
