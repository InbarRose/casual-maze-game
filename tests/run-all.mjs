/**
 * Master Test Suite Runner for Casual Maze Game
 * Discovers and executes all unit tests and end-to-end user journeys.
 *
 * Usage:
 *   node tests/run-all.mjs
 *   node tests/run-all.mjs --suite=collision
 *   node tests/run-all.mjs --grep=deadlock
 *   node tests/run-all.mjs --verbose
 */

import { run } from './harness/index.mjs';

// 1. Core Subsystem Unit Tests
import './unit/core/prng.test.mjs';
import './unit/core/events.test.mjs';
import './unit/core/storage.test.mjs';
import './unit/core/constants.test.mjs';
import './unit/core/coordinates-xyz.test.mjs';
import './unit/core/versioning.test.mjs';
import './unit/core/storage-migration-and-diagnostics.test.mjs';
import './unit/core/storage-backup-restore.test.mjs';
import './unit/core/geometry.test.mjs';
import './unit/core/maze-generator.test.mjs';
import './unit/core/storage-metadata-snapshot.test.mjs';
import './unit/core/explorer-outfits.test.mjs';
import './unit/core/smart-test-runner.test.mjs';
import './unit/core/diagnostics.test.mjs';

// 2. Engine Subsystem Unit Tests
import './unit/engine/collision.test.mjs';
import './unit/engine/fog.test.mjs';
import './unit/engine/camera.test.mjs';
import './unit/engine/camera-rotation.test.mjs';
import './unit/engine/camera-zoom.test.mjs';
import './unit/engine/debug-logger.test.mjs';
import './unit/engine/perspective-renderer.test.mjs';
import './unit/engine/depth-sorting.test.mjs';
import './unit/renderer/vector-rendering.test.mjs';
import './unit/renderer/particles-lighting.test.mjs';
import './unit/renderer/weather-particles.test.mjs';
import './unit/engine/solver.test.mjs';
import './unit/engine/replay-player.test.mjs';
import './unit/engine/click-to-move-and-hotkeys.test.mjs';
import './unit/engine/secret-wall.test.mjs';
import './unit/engine/scoring-medals.test.mjs';
import './unit/engine/input-manager.test.mjs';
import './unit/engine/tactical-minimap.test.mjs';
import './unit/engine/multi-elevation-pathfinding.test.mjs';
import './unit/engine/canvas-visual-regression.test.mjs';
import './unit/engine/entrance-exit-visuals.test.mjs';
import './unit/engine/interact-directions-disambiguation.test.mjs';
import './unit/engine/fog-expansion.test.mjs';
import './unit/engine/game-state-manager.test.mjs';
import './unit/engine/biome-surface-shaders.test.mjs';
import './unit/engine/dynamic-lighting-and-juice.test.mjs';
import './unit/engine/inventory-journal-and-visual-noise.test.mjs';
import './unit/engine/game-presenter.test.mjs';

// 3. Entity Subsystem Unit Tests
import './unit/entities/base-entity.test.mjs';
import './unit/entities/player.test.mjs';
import './unit/entities/entities.test.mjs';
import './unit/entities/dynamic-activities.test.mjs';
import './unit/entities/signpost.test.mjs';
import './unit/entities/wall-decor.test.mjs';
import './unit/entities/checkpoint.test.mjs';
import './unit/entities/collectible.test.mjs';
import './unit/entities/riddle-item.test.mjs';
import './unit/entities/pedestal.test.mjs';

// 4. Level & Story Subsystem Unit Tests
import './unit/levels/level-loader.test.mjs';
import './unit/levels/json-integrity.test.mjs';
import './unit/levels/campaign-levels.test.mjs';
import './unit/levels/tutorial-levels.test.mjs';
import './unit/levels/multi-room.test.mjs';
import './unit/levels/level-drift.test.mjs';
import './unit/stories/storylines.test.mjs';
import './unit/levels/story-1-unbypassable.test.mjs';
import './unit/levels/story-2-unbypassable.test.mjs';
import './unit/levels/story-3-unbypassable.test.mjs';
import './unit/stories/story-4-sunken-vaults.test.mjs';
import './unit/levels/chapter-1.test.mjs';
import './unit/levels/chapter-2.test.mjs';
import './unit/levels/chapter-3.test.mjs';
import './unit/levels/chapter-4.test.mjs';
import './unit/levels/chapter-5.test.mjs';
import './unit/levels/chapter-6.test.mjs';
import './unit/levels/chapter-7.test.mjs';
import './unit/levels/chapter-8.test.mjs';
import './unit/levels/chapter-9.test.mjs';
import './unit/levels/chapter-10.test.mjs';
import './unit/levels/package-architecture.test.mjs';
import './unit/levels/level-scoring-framework.test.mjs';

// 5. Editor Subsystem Unit Tests
import './unit/editor/level-validator.test.mjs';
import './unit/editor/json-exporter.test.mjs';
import './unit/editor/editor-canvas.test.mjs';
import './unit/editor/editor-buttons-and-functions.test.mjs';
import './unit/editor/history-stack.test.mjs';
import './unit/editor/prefabs-and-autofix.test.mjs';
import './unit/editor/bridge-ramp-guide.test.mjs';
import './unit/editor/generator-integration.test.mjs';
import './unit/editor/custom-prefabs.test.mjs';
import './unit/editor/diagnostic-pins-validation.test.mjs';
import './unit/editor/entrance-exit-clash.test.mjs';
import './unit/editor/editor-perspective-and-ui.test.mjs';
import './unit/editor/architecture-assistant.test.mjs';
import './unit/editor/bundle-codec.test.mjs';
import './unit/editor/multi-room-manager.test.mjs';

// 6. Asset & Vector Pipeline Unit Tests
import './unit/assets/asset-catalog.test.mjs';
import './unit/assets/asset-drift.test.mjs';

// 7. Modular Campaign Chapter Playthrough Tests (Levels 1–40)
import './integration/campaign/chapter-1.test.mjs';
import './integration/campaign/chapter-2.test.mjs';
import './integration/campaign/chapter-3.test.mjs';
import './integration/campaign/chapter-4.test.mjs';
import './integration/campaign/chapter-5.test.mjs';
import './integration/campaign/chapter-6.test.mjs';
import './integration/campaign/chapter-7.test.mjs';
import './integration/campaign/chapter-8.test.mjs';
import './integration/campaign/chapter-9.test.mjs';
import './integration/campaign/chapter-10.test.mjs';
import './unit/levels/wave5-verticality-and-traps.test.mjs';
import './unit/levels/secret-bonus-levels.test.mjs';

// 8. End-to-End User Journey Tests
import './integration/journeys/tutorial-progression.journey.test.mjs';
import './integration/journeys/campaign-solvability.journey.test.mjs';
import './integration/journeys/editor-authoring.journey.test.mjs';
import './integration/journeys/fog-exploration.journey.test.mjs';
import './integration/journeys/multi-elevation.journey.test.mjs';
import './integration/journeys/interactive-activities.journey.test.mjs';
import './integration/journeys/campaign-progression.journey.test.mjs';
import './integration/journeys/obstacle-interactions.journey.test.mjs';
import './integration/journeys/checkpoints-and-lore.journey.test.mjs';
import './integration/journeys/riddle-pedestals.journey.test.mjs';
import './integration/journeys/storylines-progression.journey.test.mjs';
import './integration/journeys/camera-rotation.journey.test.mjs';
import './integration/journeys/multi-room-dungeon.journey.test.mjs';

// 9. Modern UI & Audio Engine Subsystem Unit Tests
import './unit/ui/audio-fx.test.mjs';
import './unit/ui/audio-ambience.test.mjs';
import './unit/ui/audio-reverb.test.mjs';
import './unit/ui/dialogue-tree.test.mjs';
import './unit/ui/game-menu.test.mjs';
import './unit/ui/app-header.test.mjs';
import './unit/ui/touch-controls.test.mjs';
import './unit/ui/maze-html-bootstrap.test.mjs';
import './unit/ui/hub-dynamic-counts.test.mjs';
import './unit/ui/blueprint-tooltip.test.mjs';
import './unit/ui/victory-quick-advance.test.mjs';
import './unit/ui/victory-modal-streamline.test.mjs';
import './unit/ui/breadcrumbs-navigation.test.mjs';
import './unit/ui/high-contrast-mode.test.mjs';
import './unit/ui/mobile-controls.test.mjs';
import './unit/ui/mobile-movement-and-minimap.test.mjs';
import './unit/ui/feedback-modal.test.mjs';
import './unit/ui/guide-modal.test.mjs';
import './unit/ui/elevation-audio.test.mjs';
import './unit/ui/hero-ambient-canvas.test.mjs';
import './unit/ui/lore-journal.test.mjs';
import './unit/ui/architect-codex.test.mjs';
import './unit/ui/celestial-cipher-dials.test.mjs';
import './unit/ui/profile-customization.test.mjs';
import './unit/ui/mobile-feed-and-download.test.mjs';
import './unit/ui/replay-theater-and-feed.test.mjs';
import './unit/ui/overlay-manager.test.mjs';
import './unit/ui/avatar-presets.test.mjs';
import './unit/ui/mobile-topbar-and-minimal-exit.test.mjs';
import './unit/ui/compact-topbar-and-menus.test.mjs';
import './unit/ui/zoom-reset-and-mobile-controls.test.mjs';
import './unit/ui/drag-scroll-and-dynamic-menu.test.mjs';
import './unit/ui/github-issues-89-90-91.test.mjs';

// 10. Platform Component Audited Unit Test Suites (CMP-01 to CMP-19)
import './unit/components/cmp-01-app-shell.test.mjs';
import './unit/components/cmp-05-06-hud-and-action-feedback.test.mjs';
import './unit/components/cmp-07-pause-and-victory.test.mjs';
import './unit/components/cmp-08-10-editor-studio.test.mjs';
import './unit/components/cmp-11-asset-pipeline-and-scoring.test.mjs';
import './unit/components/cmp-14-profile-and-progression.test.mjs';
import './unit/components/cmp-15-settings-system.test.mjs';
import './unit/components/cmp-16-18-guide-and-feedback.test.mjs';
import './unit/components/cmp-17-diagnostic-lab-theater.test.mjs';

// 11. Headless Browser End-to-End User Journey (BL-114, ADR-0026)
if (!process.argv.includes('--skip-e2e') && !process.argv.includes('--fast')) {
  await import('./e2e/headless-hub-and-gameplay.test.mjs');
}

// Run registered suites

await run();

