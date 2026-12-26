/**
 * Editor Toolbar, Sidebar, Mini-Map, Perspective, Shortcuts & Custom Prefabs (BL-58, ADR-007)
 */

import { TILES, LAYERS } from '../../core/constants.js';
import { getCustomPrefabs, deleteCustomPrefab, captureLevelRegionAsPrefab } from '../prefabs.js';
import { bindMultiRoomControls, MultiRoomManager } from './multi-room-manager.js';

export function initUI(ui) {
  // 1. Level Title Input
  const titleInput = document.getElementById('level-title-input');
  if (titleInput) {
    titleInput.value = ui.level.title;
    titleInput.addEventListener('input', () => {
      ui.level.title = titleInput.value.trim() || 'Untitled Labyrinth';
      console.info(`[MazeGame:Editor] Labyrinth renamed to "${ui.level.title}"`);
      ui.autoSave();
    });
    titleInput.addEventListener('change', () => {
      ui.pushHistory();
    });
  }

  // 2. Visual Theme & Tileset Quick Switcher
  const quickTheme = document.getElementById('quick-theme-select');
  if (quickTheme) {
    quickTheme.value = ui.level.config.theme || 'dungeon';
    quickTheme.addEventListener('change', () => {
      ui.level.config.theme = quickTheme.value;
      const setTheme = document.getElementById('set-theme');
      if (setTheme) setTheme.value = quickTheme.value;
      ui.pushHistory();
      ui.autoSave();
      ui.editorCanvas.render();
      console.info(`[MazeGame:Editor] Visual tileset switched to "${quickTheme.value}"`);
      ui.showToast(`Tileset switched to ${quickTheme.options[quickTheme.selectedIndex].text}!`, 'info');
    });
  }

  // 2b. Official Level Quick Loader Dropdown
  const quickPreset = document.getElementById('quick-preset-select');
  if (quickPreset) {
    quickPreset.addEventListener('change', () => {
      const val = quickPreset.value;
      if (val) {
        ui.loadPresetLevel(val, false);
        quickPreset.value = '';
      }
    });
  }

  // 3. Layer Switcher Tabs & Floating HUD (BL-22)
  bindMultiRoomControls(ui);
  const tabGround = document.getElementById('tab-layer-ground');
  const tabOverhead = document.getElementById('tab-layer-overhead');
  const statusLayer = document.getElementById('status-layer');
  const hudIndicator = document.getElementById('layer-hud-indicator');
  const hudTitle = document.getElementById('layer-hud-title');
  const btnHudGround = document.getElementById('btn-hud-ground');
  const btnHudOverhead = document.getElementById('btn-hud-overhead');

  const setLayer = (layer) => {
    tabGround?.classList.toggle('active', layer === LAYERS.GROUND);
    tabOverhead?.classList.toggle('active', layer === LAYERS.OVERHEAD);
    btnHudGround?.classList.toggle('active', layer === LAYERS.GROUND);
    btnHudOverhead?.classList.toggle('active', layer === LAYERS.OVERHEAD);

    if (hudIndicator) {
      hudIndicator.className = `layer-hud-indicator ${layer === LAYERS.OVERHEAD ? 'overhead' : 'ground'}`;
    }
    if (hudTitle) {
      hudTitle.textContent = layer === LAYERS.OVERHEAD ? 'Overhead (Z=1)' : 'Ground (Z=0)';
    }

    ui.editorCanvas.setActiveLayer(layer);
    const z = layer === LAYERS.OVERHEAD ? 1 : 0;
    if (statusLayer) {
      statusLayer.innerHTML = `<span class="status-pip ${layer === LAYERS.OVERHEAD ? 'overhead' : 'ground'}">●</span> Layer: ${layer.toUpperCase()}`;
    }
    console.info(`[MazeGame:Editor] Active layer switched to "${layer.toUpperCase()}" (Z-Level: ${z})`);
  };

  tabGround?.addEventListener('click', () => setLayer(LAYERS.GROUND));
  tabOverhead?.addEventListener('click', () => setLayer(LAYERS.OVERHEAD));
  btnHudGround?.addEventListener('click', () => setLayer(LAYERS.GROUND));
  btnHudOverhead?.addEventListener('click', () => setLayer(LAYERS.OVERHEAD));

  // Floating HUD View Mode Buttons (Focus / All / Solo)
  const btnHudFocus = document.getElementById('btn-hud-view-focus');
  const btnHudAll = document.getElementById('btn-hud-view-all');
  const btnHudSolo = document.getElementById('btn-hud-view-solo');

  const setLayerViewMode = (mode) => {
    btnHudFocus?.classList.toggle('active', mode === 'focus');
    btnHudAll?.classList.toggle('active', mode === 'all');
    btnHudSolo?.classList.toggle('active', mode === 'solo');
    ui.editorCanvas.setLayerViewMode(mode);
    console.info(`[MazeGame:Editor] Layer view mode set to "${mode}"`);
  };

  btnHudFocus?.addEventListener('click', () => setLayerViewMode('focus'));
  btnHudAll?.addEventListener('click', () => setLayerViewMode('all'));
  btnHudSolo?.addEventListener('click', () => setLayerViewMode('solo'));

  // 4. Palette Buttons Binding (BL-20 Architectural Prefabs included)
  const paletteButtons = document.querySelectorAll(
    '.palette-btn[data-tool], .palette-btn[data-tile], .palette-btn[data-entity], .palette-btn[data-prefab]'
  );
  paletteButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      paletteButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const tool = btn.dataset.tool;
      const tile = btn.dataset.tile;
      const entity = btn.dataset.entity;
      const prefab = btn.dataset.prefab;
      const color = btn.dataset.color;
      const name = btn.dataset.name;
      const symbol = btn.dataset.symbol;
      const itemType = btn.dataset.itemtype;
      const style = btn.dataset.style;

      if (tool) {
        ui.editorCanvas.setTool(tool);
        ui.editorCanvas.selectedEntity = null;
        ui.editorCanvas.selectedPrefab = null;
        console.info(`[MazeGame:Editor] Active draw tool: "${tool.toUpperCase()}"`);
      } else if (tile !== undefined) {
        const parsedTile = !isNaN(Number(tile)) ? Number(tile) : tile;
        ui.editorCanvas.setSelectedTile(parsedTile);
        ui.editorCanvas.selectedPrefab = null;
        console.info(`[MazeGame:Editor] Selected tile for painting: "${parsedTile}"`);
      } else if (entity) {
        const entityData = { color, name, symbol, itemType, style };
        ui.editorCanvas.setSelectedEntity(entity, entityData);
        ui.editorCanvas.selectedPrefab = null;
        console.info(`[MazeGame:Editor] Selected entity for placement: "${entity}" (${name || symbol || color || 'Default'})`);
      } else if (prefab) {
        ui.editorCanvas.setPrefab(prefab);
        console.info(`[MazeGame:Editor] Selected architectural prefab for stamping: "${prefab}"`);
        ui.showToast(`Selected "${btn.textContent.trim()}" prefab. Click canvas to stamp!`, 'info', 1500);
      }
    });
  });

  // 5. Header Actions
  document.getElementById('btn-auto-fix')?.addEventListener('click', () => {
    console.info('[MazeGame:Editor] Auto-fix action clicked');
    ui.runAutoFix();
  });

  // Procedural Maze Generator (BL-50)
  document.getElementById('btn-generate-maze')?.addEventListener('click', () => {
    ui.openGeneratorModal();
  });
  document.getElementById('generator-btn-close')?.addEventListener('click', () => {
    ui.closeGeneratorModal();
  });
  document.getElementById('generator-btn-cancel')?.addEventListener('click', () => {
    ui.closeGeneratorModal();
  });
  document.getElementById('generator-btn-submit')?.addEventListener('click', () => {
    ui.generateProceduralMaze();
  });

  // Custom Prefab Palette & Capture Modal (BL-39)
  ui.renderCustomPrefabs();
  document.getElementById('btn-open-save-prefab')?.addEventListener('click', () => {
    ui.openSavePrefabModal();
  });
  document.getElementById('save-prefab-btn-close')?.addEventListener('click', () => {
    ui.closeSavePrefabModal();
  });
  document.getElementById('save-prefab-btn-cancel')?.addEventListener('click', () => {
    ui.closeSavePrefabModal();
  });
  document.getElementById('save-prefab-btn-submit')?.addEventListener('click', () => {
    ui.saveCustomPrefabFromModal();
  });

  document.querySelectorAll('.gen-size-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.gen-size-preset').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const w = btn.dataset.w;
      const h = btn.dataset.h;
      const wInput = document.getElementById('gen-width');
      const hInput = document.getElementById('gen-height');
      if (wInput) wInput.value = w;
      if (hInput) hInput.value = h;
    });
  });

  const braidSlider = document.getElementById('gen-braid');
  const braidVal = document.getElementById('gen-braid-val');
  braidSlider?.addEventListener('input', () => {
    if (braidVal) braidVal.textContent = `${braidSlider.value}%`;
  });

  document.getElementById('btn-playtest')?.addEventListener('click', () => {
    console.info('[MazeGame:Editor] Playtest launch triggered');
    ui.playTest();
  });
  document.getElementById('btn-playtest-opts')?.addEventListener('click', () => {
    console.info('[MazeGame:Editor] Playtest options modal opened');
    ui.openPlaytestModal();
  });
  document.getElementById('btn-guide')?.addEventListener('click', () => {
    console.info('[MazeGame:Editor] Architect handbook opened');
    ui.openGuideModal();
  });

  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    MultiRoomManager.snapshotActiveRoom(ui.level, ui.activeRoomId);
    const report = LevelValidator.validate(ui.level);
    if (!report.valid) {
      console.warn('[MazeGame:Editor] Export requested on invalid level:', report.errors);
      if (!confirm('⚠️ This maze currently has validation errors. Do you still want to export?')) {
        ui.openValidationModal();
        return;
      }
    }
    console.info('[MazeGame:Editor] Exporting level JSON to file:', ui.level.title);
    const filename = JsonExporter.exportToFile(ui.level);
    ui.showToast(`📥 Exported ${filename} (saved to Downloads folder)!`, 'success');
  });

  document.getElementById('btn-export-bundle')?.addEventListener('click', () => {
    MultiRoomManager.snapshotActiveRoom(ui.level, ui.activeRoomId);
    console.info('[MazeGame:Editor] Exporting universal .cmg.json bundle:', ui.level.title);
    const filename = JsonExporter.exportBundleToFile(ui.level);
    ui.showToast(`📦 Exported bundle ${filename} with integrity checksum!`, 'success');
  });

  document.getElementById('btn-copy-json')?.addEventListener('click', async () => {
    const ok = await JsonExporter.copyToClipboard(ui.level);
    console.info(`[MazeGame:Editor] Level JSON clipboard copy status: ${ok ? 'SUCCESS' : 'FAILED'}`);
    ui.showToast(ok ? 'JSON copied to clipboard!' : 'Failed to copy', ok ? 'success' : 'error');
  });

  // Quick Save button
  document.getElementById('btn-save-project')?.addEventListener('click', () => {
    console.info('[MazeGame:Editor] Quick save button clicked');
    ui.quickSaveProject();
  });

  // Import file (.json or .cmg.json universal bundle)
  const fileInput = document.getElementById('editor-file-input');
  document.getElementById('btn-import-json')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      console.info(`[MazeGame:Editor] Importing file "${file.name}"...`);
      const { level: imported, isBundle, bundleMeta } = await JsonExporter.importBundleFromFile(file);
      ui.loadLevel(imported);
      console.info(`[MazeGame:Editor] File "${file.name}" imported successfully as "${imported.title}" (bundle=${isBundle})`);
      const msg = isBundle
        ? `CMG bundle loaded (${bundleMeta?.roomCount || 1} room(s), checksum verified)!`
        : 'Labyrinth loaded successfully!';
      ui.showToast(msg, 'success');
    } catch (err) {
      console.error('[MazeGame:Editor] File import error:', err);
      alert(err.message);
    }
    fileInput.value = '';
  });

  // Undo / Redo
  document.getElementById('btn-undo')?.addEventListener('click', () => ui.undo());
  document.getElementById('btn-redo')?.addEventListener('click', () => ui.redo());

  // Clear / Reset (Inline Confirmation BL-64, BL-73)
  const clearModal = document.getElementById('modal-clear-confirm');
  const clearProceedBtn = document.getElementById('clear-confirm-btn-proceed');
  const clearCancelBtn = document.getElementById('clear-confirm-btn-cancel');
  const clearCloseBtn = document.getElementById('clear-confirm-btn-close');

  const executeClear = () => {
    const { width, height } = ui.level.dimensions;
    ui.level.layers.ground = LevelLoader.normalizeGrid([], width, height, TILES.FLOOR);
    ui.level.layers.overhead = LevelLoader.normalizeGrid([], width, height, 0);
    ui.level.entities = [];
    console.warn(`[MazeGame:Editor] Labyrinth canvas cleared to empty floor (${width}x${height})`);
    ui.pushHistory();
    ui.autoSave();
    ui.updateValidationState();
    ui.editorCanvas.render();
    if (clearModal) clearModal.style.display = 'none';
    ui.showToast('Labyrinth cleared to empty floor.', 'info');
  };

  document.getElementById('btn-clear')?.addEventListener('click', () => {
    if (clearModal) {
      clearModal.style.display = 'flex';
    } else if (typeof confirm === 'function' && confirm('Are you sure you want to reset the maze to empty floor?')) {
      executeClear();
    }
  });

  clearProceedBtn?.addEventListener('click', executeClear);
  clearCancelBtn?.addEventListener('click', () => {
    if (clearModal) clearModal.style.display = 'none';
  });
  clearCloseBtn?.addEventListener('click', () => {
    if (clearModal) clearModal.style.display = 'none';
  });

  // Playtest Unsolvable Warning Modal (BL-75)
  const playtestConfirmModal = document.getElementById('modal-playtest-confirm');
  const playtestProceedBtn = document.getElementById('playtest-confirm-btn-proceed');
  const playtestIssuesBtn = document.getElementById('playtest-confirm-btn-issues');
  const playtestCloseBtn = document.getElementById('playtest-confirm-btn-close');

  playtestIssuesBtn?.addEventListener('click', () => {
    if (playtestConfirmModal) playtestConfirmModal.style.display = 'none';
    ui.openValidationModal();
  });
  playtestCloseBtn?.addEventListener('click', () => {
    if (playtestConfirmModal) playtestConfirmModal.style.display = 'none';
  });
  playtestProceedBtn?.addEventListener('click', () => {
    if (playtestConfirmModal) playtestConfirmModal.style.display = 'none';
    ui.executePlayTest(ui.pendingPlayTestParams);
  });

  // Brush Size Buttons
  document.querySelectorAll('.brush-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const size = parseInt(btn.dataset.size, 10);
      ui.setBrushSize(size);
    });
  });

  // Settings Modal
  ui.initSettingsModal();

  // Zoom buttons in viewport overlay (BL-116: discrete stepped zoom)
  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    ui.editorCanvas.zoomIn();
    ui.updateZoomBadge();
    ui.updateMiniMap();
    console.info(`[MazeGame:Editor] Zoom In: ${Math.round(ui.editorCanvas.zoom * 100)}%`);
  });
  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    ui.editorCanvas.zoomOut();
    ui.updateZoomBadge();
    ui.updateMiniMap();
    console.info(`[MazeGame:Editor] Zoom Out: ${Math.round(ui.editorCanvas.zoom * 100)}%`);
  });
  document.getElementById('zoom-badge')?.addEventListener('click', () => {
    ui.editorCanvas.resetZoom();
    ui.updateZoomBadge();
    ui.updateMiniMap();
    console.info(`[MazeGame:Editor] Reset Zoom: ${Math.round(ui.editorCanvas.zoom * 100)}%`);
  });
  document.getElementById('btn-zoom-fit')?.addEventListener('click', () => {
    ui.editorCanvas.zoomToFit();
    ui.updateZoomBadge();
    ui.updateMiniMap();
    console.info(`[MazeGame:Editor] Zoom to Fit: ${Math.round(ui.editorCanvas.zoom * 100)}%`);
  });
  ui.updateZoomBadge();

  // Accordion Tool Palette Collapsible Headers (BL-104)
  document.querySelectorAll('.sidebar-accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const accordion = header.closest('.sidebar-accordion');
      if (accordion) {
        accordion.classList.toggle('active');
      }
    });
  });

  // Interactive Floating Mini-Map Overview HUD (BL-103)
  ui.initMiniMap();

  // 2D / 2.5D Perspective Controls (BL-110)
  ui.initPerspectiveControls();

  // Sidebar Category Navigation & Live Search (BL-110)
  ui.initSidebarCategoryAndSearch();
}

/**
 * Initialize interactive mini-map HUD and events (BL-103, BL-110)
 */

export function initMiniMap(ui) {
  const miniHud = document.getElementById('editor-minimap-hud');
  const miniCanvas = document.getElementById('editor-minimap-canvas');
  const btnToggle = document.getElementById('btn-toggle-minimap');

  if (btnToggle && miniHud) {
    btnToggle.addEventListener('click', () => {
      miniHud.classList.toggle('minimized');
      const isMin = miniHud.classList.contains('minimized');
      btnToggle.textContent = isMin ? '▲' : '−';
      btnToggle.title = isMin ? 'Expand Mini-Map Overview [_]' : 'Collapse Mini-Map Overview [_]';
    });
  }

  if (miniCanvas) {
    let isMiniMouseDown = false;

    const handleMiniNav = (e) => {
      if (!ui.editorCanvas) return;
      ui.editorCanvas.handleMiniMapNavigation(e.clientX, e.clientY, miniCanvas);
      ui.updateMiniMap();
    };

    miniCanvas.addEventListener('mousedown', (e) => {
      isMiniMouseDown = true;
      handleMiniNav(e);
    });

    window.addEventListener('mousemove', (e) => {
      if (isMiniMouseDown) {
        handleMiniNav(e);
      }
    });

    window.addEventListener('mouseup', () => {
      if (isMiniMouseDown) {
        isMiniMouseDown = false;
      }
    });
  }

  ui.updateMiniMap();
}

/**
 * Refresh mini-map overview render pass (BL-103)
 */

export function updateMiniMap(ui) {
  const miniCanvas = document.getElementById('editor-minimap-canvas');
  if (miniCanvas && ui.editorCanvas) {
    ui.editorCanvas.renderMiniMap(miniCanvas);
  }
}

/**
 * Initialize 2D / 2.5D Perspective Switcher (BL-110)
 */

export function initPerspectiveControls(ui) {
  const btnPerspective = document.getElementById('btn-perspective');
  const btnHudPerspective = document.getElementById('btn-hud-perspective');

  btnPerspective?.addEventListener('click', () => {
    ui.togglePerspective();
  });

  btnHudPerspective?.addEventListener('click', () => {
    ui.togglePerspective();
  });

  ui.updatePerspectiveUI(ui.editorCanvas?.getPerspective?.() || '2d');
}

/**
 * Toggle editor perspective between 2D and 2.5D (BL-110)
 */

export function togglePerspective(ui) {
  if (!ui.editorCanvas) return;
  const newMode = ui.editorCanvas.togglePerspective();
  ui.updatePerspectiveUI(newMode);
  const label = newMode === '2.5d' ? '2.5D Angled View' : '2D Blueprint View';
  ui.showToast(`Switched to ${label}`, 'info', 1500);
  console.info(`[MazeGame:Editor] View perspective toggled to "${newMode}"`);
}

/**
 * Update Perspective UI indicators across HUD, buttons, and status bar (BL-110)
 * @param {'2d'|'2.5d'} mode
 */

export function updatePerspectiveUI(ui, mode) {
  const is25D = mode === '2.5d';
  const btnPerspective = document.getElementById('btn-perspective');
  const btnHudPerspective = document.getElementById('btn-hud-perspective');
  const labelEl = document.getElementById('perspective-label');
  const statusPerspective = document.getElementById('status-perspective');

  if (btnPerspective) {
    btnPerspective.classList.toggle('active', is25D);
    btnPerspective.title = is25D
      ? 'Current: 2.5D Angled View (Click or Press 3 for 2D Blueprint)'
      : 'Current: 2D Blueprint View (Click or Press 3 for 2.5D Angled)';
  }

  if (labelEl) {
    labelEl.textContent = is25D ? '2.5D' : '2D';
  }

  if (btnHudPerspective) {
    btnHudPerspective.classList.toggle('active', is25D);
    btnHudPerspective.textContent = is25D ? '📐 2.5D' : '📐 2D';
  }

  if (statusPerspective) {
    statusPerspective.textContent = is25D ? '📐 Mode: 2.5D Angled' : '📐 Mode: 2D Blueprint';
  }
}

/**
 * Initialize sidebar category navigation pills and real-time asset search (BL-110)
 */

export function initSidebarCategoryAndSearch(ui) {
  const categoryPills = document.querySelectorAll('#sidebar-category-nav .category-pill');
  const searchInput = document.getElementById('sidebar-asset-search');
  const clearBtn = document.getElementById('btn-clear-asset-search');
  const accordions = document.querySelectorAll('.sidebar-accordion');

  // 1. Category Filtering
  const filterCategory = (category) => {
    categoryPills.forEach(p => p.classList.toggle('active', p.dataset.category === category));

    accordions.forEach(acc => {
      const accType = acc.dataset.accordion;
      let visible = false;
      let shouldOpen = false;

      if (category === 'all') {
        visible = true;
        // In 'all' mode, tools and tiles open, others collapsed
        shouldOpen = (accType === 'tools' || accType === 'tiles');
      } else if (category === 'tools') {
        visible = (accType === 'tools');
        shouldOpen = true;
      } else if (category === 'tiles') {
        visible = (accType === 'tiles' || accType === 'ramps');
        shouldOpen = true;
      } else if (category === 'prefabs') {
        visible = (accType === 'prefabs' || accType === 'custom-prefabs');
        shouldOpen = true;
      } else if (category === 'entities') {
        visible = (accType === 'entities');
        shouldOpen = true;
      }

      acc.style.display = visible ? '' : 'none';
      if (visible && shouldOpen) {
        acc.classList.add('active');
      }
    });
  };

  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterCategory(pill.dataset.category);
      if (searchInput) searchInput.value = '';
      if (clearBtn) clearBtn.style.display = 'none';
    });
  });

  // 2. Real-Time Search Filter
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase();
      if (clearBtn) clearBtn.style.display = query ? 'block' : 'none';

      if (!query) {
        // Restore active category view
        const activePill = document.querySelector('#sidebar-category-nav .category-pill.active');
        filterCategory(activePill?.dataset.category || 'all');
        return;
      }

      // Search mode: show all accordions containing matches and filter palette buttons
      accordions.forEach(acc => {
        const buttons = acc.querySelectorAll('.palette-btn');
        let matchCount = 0;

        buttons.forEach(btn => {
          const text = (btn.textContent || '').toLowerCase();
          const tool = (btn.dataset.tool || '').toLowerCase();
          const tile = (btn.dataset.tile || '').toLowerCase();
          const entity = (btn.dataset.entity || '').toLowerCase();
          const prefab = (btn.dataset.prefab || '').toLowerCase();
          const name = (btn.dataset.name || '').toLowerCase();
          const itemType = (btn.dataset.itemtype || '').toLowerCase();
          const title = (btn.getAttribute('title') || '').toLowerCase();

          const isMatch = text.includes(query) || tool.includes(query) || tile.includes(query) ||
            entity.includes(query) || prefab.includes(query) || name.includes(query) ||
            itemType.includes(query) || title.includes(query);

          if (isMatch) {
            btn.style.display = '';
            matchCount++;
          } else {
            btn.style.display = 'none';
          }
        });

        // Show & expand accordion if it has matches
        if (matchCount > 0) {
          acc.style.display = '';
          acc.classList.add('active');
        } else {
          acc.style.display = 'none';
        }
      });
    });

    clearBtn?.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      const activePill = document.querySelector('#sidebar-category-nav .category-pill.active');
      filterCategory(activePill?.dataset.category || 'all');
      // Restore all button displays
      document.querySelectorAll('.palette-btn').forEach(b => b.style.display = '');
      searchInput.focus();
    });
  }
}


export function initKeyboardShortcuts(ui) {
  window.addEventListener('keydown', (e) => {
    // Ignore if typing inside input or textarea
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      return;
    }

    // Undo: Ctrl+Z
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      ui.undo();
      return;
    }

    // Redo: Ctrl+Y or Ctrl+Shift+Z
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
      e.preventDefault();
      ui.redo();
      return;
    }

    // Save: Ctrl+S
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      ui.quickSaveProject();
      return;
    }

    // Tool shortcuts
    if (e.key.toLowerCase() === 'p') {
      ui.selectToolBtn('pencil');
    } else if (e.key.toLowerCase() === 'l') {
      ui.selectToolBtn('line');
    } else if (e.key.toLowerCase() === 'f') {
      ui.selectToolBtn('fill');
    } else if (e.key.toLowerCase() === 'e') {
      ui.selectToolBtn('eraser');
    } else if (e.key.toLowerCase() === 's') {
      ui.selectToolBtn('select');
    } else if (e.key.toLowerCase() === 'g' || e.key.toLowerCase() === 'm') {
      ui.selectToolBtn('move');
    } else if (e.key === '[') {
      ui.setBrushSize((ui.editorCanvas?.brushSize || 1) - 1);
    } else if (e.key === ']') {
      ui.setBrushSize((ui.editorCanvas?.brushSize || 1) + 1);
    } else if (e.key === '1') {
      document.getElementById('tab-layer-ground')?.click();
    } else if (e.key === '2') {
      document.getElementById('tab-layer-overhead')?.click();
    } else if (e.key === '3') {
      ui.togglePerspective();
    } else if (e.key.toLowerCase() === 'v') {
      ui.openValidationModal();
    } else if (e.key.toLowerCase() === 't') {
      ui.openPlaytestModal();
    } else if (e.key.toLowerCase() === 'h' || e.key === '?') {
      ui.openGuideModal();
    }
  });
}


export function renderCustomPrefabs(ui) {
  const container = document.getElementById('custom-prefab-palette');
  if (!container) return;
  container.innerHTML = '';

  const customPrefabs = getCustomPrefabs();
  if (customPrefabs.length === 0) {
    const emptyNote = document.createElement('div');
    emptyNote.style.cssText = 'font-size: 0.72rem; color: var(--text-muted); padding: 6px; text-align: center; border: 1px dashed var(--border-color); border-radius: var(--radius-sm);';
    emptyNote.textContent = 'No custom prefabs yet. Click "Save Region" to create one.';
    container.appendChild(emptyNote);
    return;
  }

  customPrefabs.forEach((p) => {
    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 4px; align-items: center; width: 100%;';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'palette-btn custom-prefab-btn';
    btn.dataset.prefab = p.id;
    btn.title = `${p.name} (${p.width}×${p.height})`;
    btn.style.cssText = 'flex: 1; text-align: left; padding: 4px 8px; font-size: 0.75rem; display: flex; align-items: center; gap: 6px; overflow: hidden;';
    btn.innerHTML = `<span class="palette-icon" style="font-size: 0.9rem;">📦</span> <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${ui.escapeHtml(p.name)}</span> <span style="font-size: 0.65rem; color: var(--text-muted);">${p.width}×${p.height}</span>`;

    btn.addEventListener('click', () => {
      document.querySelectorAll('.palette-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ui.editorCanvas.setPrefab(p.id);
      console.info(`[MazeGame:Editor] Selected custom prefab for stamping: "${p.id}"`);
      ui.showToast(`Selected "${p.name}" (${p.width}×${p.height}). Click canvas to stamp!`, 'info', 1500);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-secondary btn-xs';
    delBtn.title = `Delete ${p.name}`;
    delBtn.style.cssText = 'padding: 2px 6px; color: var(--danger, #f43f5e); font-size: 0.7rem;';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof confirm === 'function' && !confirm(`⚠️ Are you sure you want to delete custom prefab "${p.name}"?`)) {
        return;
      }
      deleteCustomPrefab(p.id);
      ui.renderCustomPrefabs();
      ui.showToast(`Deleted custom prefab "${p.name}"`, 'info');
    });

    row.appendChild(btn);
    row.appendChild(delBtn);
    container.appendChild(row);
  });
}


export function openSavePrefabModal(ui) {
  const modal = document.getElementById('modal-save-prefab');
  if (!modal) return;

  const maxW = ui.level.dimensions.width;
  const maxH = ui.level.dimensions.height;
  const defaultW = Math.min(5, maxW);
  const defaultH = Math.min(5, maxH);

  const nameInput = document.getElementById('prefab-capture-name');
  const xInput = document.getElementById('prefab-capture-x');
  const yInput = document.getElementById('prefab-capture-y');
  const wInput = document.getElementById('prefab-capture-w');
  const hInput = document.getElementById('prefab-capture-h');

  if (nameInput) nameInput.value = 'Custom Module';
  if (xInput) { xInput.value = 0; xInput.max = maxW - 1; }
  if (yInput) { yInput.value = 0; yInput.max = maxH - 1; }
  if (wInput) { wInput.value = defaultW; wInput.max = maxW; }
  if (hInput) { hInput.value = defaultH; hInput.max = maxH; }

  modal.style.display = 'flex';
}


export function closeSavePrefabModal(ui) {
  const modal = document.getElementById('modal-save-prefab');
  if (modal) {
    modal.style.display = 'none';
  }
}


export function saveCustomPrefabFromModal(ui) {
  const nameInput = document.getElementById('prefab-capture-name');
  const xInput = document.getElementById('prefab-capture-x');
  const yInput = document.getElementById('prefab-capture-y');
  const wInput = document.getElementById('prefab-capture-w');
  const hInput = document.getElementById('prefab-capture-h');

  const name = nameInput?.value?.trim() || 'Custom Module';
  const x = Math.max(0, parseInt(xInput?.value, 10) || 0);
  const y = Math.max(0, parseInt(yInput?.value, 10) || 0);
  const w = Math.max(1, Math.min(ui.level.dimensions.width - x, parseInt(wInput?.value, 10) || 5));
  const h = Math.max(1, Math.min(ui.level.dimensions.height - y, parseInt(hInput?.value, 10) || 5));

  try {
    const saved = captureLevelRegionAsPrefab(ui.level, name, x, y, w, h);
    ui.closeSavePrefabModal();
    ui.renderCustomPrefabs();

    // Automatically select newly created custom prefab for immediate stamping
    ui.editorCanvas.setPrefab(saved.id);
    const activeBtn = document.querySelector(`.custom-prefab-btn[data-prefab="${saved.id}"]`);
    if (activeBtn) {
      document.querySelectorAll('.palette-btn').forEach(b => b.classList.remove('active'));
      activeBtn.classList.add('active');
    }

    ui.showToast(`💾 Saved custom prefab "${saved.name}" (${saved.width}×${saved.height})!`, 'success');
    console.info(`[MazeGame:Editor] Saved custom prefab "${saved.name}" from (${x}, ${y}, ${w}x${h})`);
  } catch (err) {
    console.error('[MazeGame:Editor] Failed to save custom prefab:', err);
    ui.showToast('Failed to save prefab: ' + (err.message || err), 'error');
  }
}

