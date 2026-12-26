/**
 * Entity Inspector & Lever Wiring Component
 */

import {
  ENTITY_TYPES,
  KEY_COLOR_PRESETS,
  LEVER_TILE_OPTIONS,
  LAYERS,
  TILES,
  KEY_STYLES,
  DOOR_STYLES,
  LEVER_STYLES,
  PEDESTAL_STYLES,
  RIDDLE_ITEM_STYLES,
  SPAWN_STYLE_PRESETS,
  EXIT_STYLE_PRESETS,
  WALL_DIRECTIONS,
  INTERACT_APPROACHES,
  formatXYZ,
  getElevationLabel,
} from '../core/constants.js';
import { renderEntityForm } from './inspector/inspector-entity-forms.js';
import {
  createStyleSelectorRow as _createStyleSelectorRow,
  createSelectRow as _createSelectRow,
  renderTargetsList as _renderTargetsList,
  createInputRow as _createInputRow,
  createColorPaletteRow as _createColorPaletteRow,
  createKeySelectorRow as _createKeySelectorRow,
  createTextareaRow as _createTextareaRow,
  createEntitySelectorRow as _createEntitySelectorRow,
  createApproachSelectorRow as _createApproachSelectorRow,
  updateArchitectureClashNotice as _updateArchitectureClashNotice,
  applySmartArchitectureSuggestion as _applySmartArchitectureSuggestion,
} from './inspector/inspector-form-controls.js';

export class EntityInspector {
  /**
   * @param {object} options
   * @param {HTMLElement} options.modalContainer
   * @param {Function} options.onUpdate
   * @param {Function} options.onDelete
   * @param {Function} options.onStartPickTarget
   * @param {Function} [options.onTestToggle]
   */
  constructor({ modalContainer, onUpdate, onDelete, onStartPickTarget, onTestToggle }) {
    this.modal = modalContainer;
    this.onUpdate = onUpdate;
    this.onDelete = onDelete;
    this.onStartPickTarget = onStartPickTarget;
    this.onTestToggle = onTestToggle;
    this.currentEntity = null;
    this.levelRef = null;

    this.initElements();
  }

  initElements() {
    this.titleEl = this.modal.querySelector('#inspector-title');
    this.formEl = this.modal.querySelector('#inspector-form');
    this.bodyEl = this.modal.querySelector('#inspector-body');
    this.btnSave = this.modal.querySelector('#inspector-btn-save');
    this.btnDelete = this.modal.querySelector('#inspector-btn-delete');
    this.btnClose = this.modal.querySelector('#inspector-btn-close');

    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => this.close());
    }

    if (this.btnDelete) {
      this.btnDelete.addEventListener('click', () => {
        if (this.currentEntity && this.onDelete) {
          this.onDelete(this.currentEntity);
          this.close();
        }
      });
    }

    if (this.btnSave) {
      this.btnSave.addEventListener('click', () => {
        this.saveCurrentForm();
        this.close();
      });
    }
  }

  /**
   * Open inspector for an entity
   * @param {object} entity
   * @param {object} level
   */
  open(entity, level) {
    this.currentEntity = entity;
    this.levelRef = level;
    this.renderForm();
    this.modal.classList.add('active');
  }

  /**
   * Close inspector modal
   */
  close() {
    this.modal.classList.remove('active');
    this.currentEntity = null;
  }

  /**
   * Render dynamic form fields based on entity type
   */
  renderForm() { return renderEntityForm(this); }

  /**
   * Create interactive grid of style cards with icons and descriptions
   */
  createStyleSelectorRow(label, currentStyle, stylePresets, onSelect) { return _createStyleSelectorRow(this, label, currentStyle, stylePresets, onSelect); }

  createSelectRow(label, id, value, options, onChange) { return _createSelectRow(this, label, id, value, options, onChange); }

  /**
   * Render list of lever targets with customizable state transitions
   */
  renderTargetsList(container, targets) { return _renderTargetsList(this, container, targets); }

  createInputRow(label, id, value, type = 'text') { return _createInputRow(this, label, id, value, type); }

  createColorPaletteRow(label, id, value, onPresetSelected) { return _createColorPaletteRow(this, label, id, value, onPresetSelected); }

  createKeySelectorRow(label, id, value, existingKeys, onSelectKey) { return _createKeySelectorRow(this, label, id, value, existingKeys, onSelectKey); }

  createTextareaRow(label, id, value) { return _createTextareaRow(this, label, id, value); }

  createEntitySelectorRow(label, id, value, items, placeholder = 'Select or enter ID...') { return _createEntitySelectorRow(this, label, id, value, items, placeholder); }

  createApproachSelectorRow(label, currentDirections, onChange) { return _createApproachSelectorRow(this, label, currentDirections, onChange); }

  /**
   * Save form values back to currentEntity
   */
  saveCurrentForm() {
    const e = this.currentEntity;
    if (!e) return;

    const idInput = this.bodyEl.querySelector('#entity-id');
    if (idInput && idInput.value.trim()) {
      e.id = idInput.value.trim();
    }

    const nameInput = this.bodyEl.querySelector('#entity-name');
    if (nameInput) {
      e.name = nameInput.value.trim();
    }

    const colorInput = this.bodyEl.querySelector('#entity-color-hex') || this.bodyEl.querySelector('#entity-color');
    if (colorInput) {
      e.color = colorInput.value.trim();
    }

    const reqKeyInput = this.bodyEl.querySelector('#entity-requires-key');
    if (reqKeyInput) {
      e.requiresKey = reqKeyInput.value.trim();
    }

    const chkState = this.bodyEl.querySelector('#entity-state');
    if (chkState) {
      e.state = chkState.checked;
    }

    const chkOneWay = this.bodyEl.querySelector('#entity-one-way');
    if (chkOneWay) {
      e.oneWay = chkOneWay.checked;
    }

    const selGlow = this.bodyEl.querySelector('#entity-glow');
    if (selGlow) {
      e.glowEffect = selGlow.value;
    }

    const selOrientation = this.bodyEl.querySelector('#entity-orientation');
    if (selOrientation) {
      e.orientation = selOrientation.value;
    }

    const selZ = this.bodyEl.querySelector('#entity-z-level');
    if (selZ) {
      e.z = Number(selZ.value) || 0;
      e.elevation = e.z;
    }

    const riddleHintInput = this.bodyEl.querySelector('#entity-riddle-hint');
    if (riddleHintInput) {
      e.riddleHint = riddleHintInput.value.trim();
    }

    const acceptedItemInput = this.bodyEl.querySelector('#entity-accepted-item');
    if (acceptedItemInput) {
      e.acceptedItemId = acceptedItemInput.value.trim();
    }

    const puzzleGroupInput = this.bodyEl.querySelector('#entity-puzzle-group');
    if (puzzleGroupInput) {
      e.puzzleGroupId = puzzleGroupInput.value.trim();
    }

    const targetDoorInput = this.bodyEl.querySelector('#entity-target-door');
    if (targetDoorInput) {
      e.targetDoorId = targetDoorInput.value.trim();
    }

    const symbolInput = this.bodyEl.querySelector('#entity-symbol');
    if (symbolInput) {
      e.symbol = symbolInput.value.trim();
    }

    const itemTypeInput = this.bodyEl.querySelector('#entity-item-type');
    if (itemTypeInput) {
      e.itemType = itemTypeInput.value.trim();
    }

    const descInput = this.bodyEl.querySelector('#entity-desc');
    if (descInput) {
      e.description = descInput.value.trim();
    }

    const noteTitleInput = this.bodyEl.querySelector('#entity-note-title');
    if (noteTitleInput) {
      e.title = noteTitleInput.value.trim();
    }

    const noteTextInput = this.bodyEl.querySelector('#entity-note-text');
    if (noteTextInput) {
      e.text = noteTextInput.value.trim();
    }

    const pointsInput = this.bodyEl.querySelector('#entity-points');
    if (pointsInput) {
      e.points = parseInt(pointsInput.value, 10) || 100;
    }

    const wallDirSelect = this.bodyEl.querySelector('#entity-wall-direction');
    if (wallDirSelect) {
      e.wallDirection = wallDirSelect.value;
    }

    const approachCheckboxes = this.bodyEl.querySelectorAll('.chk-approach-dir');
    if (approachCheckboxes.length > 0) {
      const checkedVals = Array.from(approachCheckboxes).filter(c => c.checked).map(c => c.value);
      e.interactDirections = (checkedVals.length === (INTERACT_APPROACHES?.length || 5) || checkedVals.length === 0) ? null : checkedVals;
    }

    if (this.onUpdate) {
      this.onUpdate(e);
    }
  }

  /**
   * Check for architectural clashes between spawn/exit doorway and adjacent entities.
   * @param {HTMLElement} container
   * @param {object} entity
   */
  updateArchitectureClashNotice(container, entity) { return _updateArchitectureClashNotice(this, container, entity); }

  /**
   * Automatically suggest best entrance/exit architecture based on surrounding geometry & clash safety.
   * @param {object} entity
   * @param {'spawn'|'exit'} kind
   * @param {HTMLElement} container
   */
  applySmartArchitectureSuggestion(entity, kind, container) { return _applySmartArchitectureSuggestion(this, entity, kind, container); }
}
