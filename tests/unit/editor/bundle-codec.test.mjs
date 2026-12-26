import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import {
  BUNDLE_FORMAT,
  BUNDLE_VERSION,
  computeBundleChecksum,
  createLevelBundle,
  parseLevelBundle,
} from '../../../js/editor/bundle-codec.js';
import { JsonExporter } from '../../../js/editor/json-exporter.js';
import { ENGINE_VERSION } from '../../../js/core/version.js';

describe('Editor: Universal .cmg.json Bundle Codec (BL-144)', () => {
  const sampleLevel = {
    id: 'bundle_test_vault',
    title: 'Bundle Test Vault',
    author: 'QA Architect',
    dimensions: { width: 11, height: 11 },
    config: { theme: 'dungeon', fogOfWar: true },
    spawn: { x: 1, y: 1, elevation: 0, style: 'stairs_down' },
    exit: { x: 9, y: 9, elevation: 0, style: 'portal' },
    layers: { ground: [], overhead: [] },
    entities: [{ id: 'k1', type: 'key', x: 3, y: 1, color: 'gold' }],
  };

  it('produces deterministic 64-bit FNV-1a checksums', () => {
    const a = computeBundleChecksum('{"id":"vault"}');
    const b = computeBundleChecksum('{"id":"vault"}');
    const c = computeBundleChecksum('{"id":"vault2"}');
    assertEqual(a, b, 'Same input produces identical checksum');
    assertEqual(a.length, 16, 'Checksum is 16 hex characters');
    assert(a !== c, 'Different input produces distinct checksum');
  });

  it('round-trips a single-room level bundle with verified metadata', () => {
    const bundle = createLevelBundle(sampleLevel, { note: 'Unit test export' });
    assertEqual(bundle.format, BUNDLE_FORMAT);
    assertEqual(bundle.bundleVersion, BUNDLE_VERSION);
    assertEqual(bundle.engineVersion, ENGINE_VERSION);
    assertEqual(bundle.meta.roomCount, 1);
    assertEqual(bundle.meta.isMultiRoom, false);

    const parsed = parseLevelBundle(JSON.stringify(bundle));
    assertEqual(parsed.isBundle, true);
    assertEqual(parsed.bundleMeta.checksumValid, true);
    assertEqual(parsed.level.id, 'bundle_test_vault');
    assertEqual(parsed.level.entities.length, 1);
  });

  it('rejects tampered bundle checksums by default', () => {
    const bundle = createLevelBundle(sampleLevel);
    bundle.level.title = 'Tampered Vault';
    let threw = false;
    try {
      parseLevelBundle(JSON.stringify(bundle));
    } catch (err) {
      threw = true;
      assert(err.message.includes('integrity check failed'), 'Error reports integrity failure');
    }
    assertEqual(threw, true, 'Tampered bundle must throw');
  });

  it('allows legacy flat JSON levels through JsonExporter.importFromText', () => {
    const flatJson = JSON.stringify(sampleLevel);
    const level = JsonExporter.importFromText(flatJson);
    assertEqual(level.id, 'bundle_test_vault');

    const bundleResult = JsonExporter.importBundleFromText(flatJson);
    assertEqual(bundleResult.isBundle, false);
    assertEqual(bundleResult.bundleMeta, null);
  });

  it('preserves multi-room structures inside .cmg.json bundles', () => {
    const multiLevel = {
      ...sampleLevel,
      id: 'multi_bundle_story',
      initialRoom: 'entry',
      rooms: {
        entry: {
          id: 'entry',
          title: 'Entry Hall',
          theme: 'dungeon',
          dimensions: { width: 9, height: 9 },
          spawn: { x: 1, y: 1, elevation: 0 },
          exits: [{ x: 7, y: 7, targetRoom: 'vault', targetSpawn: { x: 1, y: 1, elevation: 0 } }],
          layers: { ground: [], overhead: [] },
          entities: [],
        },
        vault: {
          id: 'vault',
          title: 'Inner Vault',
          theme: 'cave',
          dimensions: { width: 11, height: 11 },
          spawn: { x: 1, y: 1, elevation: 0 },
          exits: [{ x: 9, y: 9, elevation: 0 }],
          layers: { ground: [], overhead: [] },
          entities: [],
        },
      },
    };
    const bundle = JsonExporter.createBundle(multiLevel);
    assertEqual(bundle.meta.roomCount, 2);
    assertEqual(bundle.meta.isMultiRoom, true);
    const restored = JsonExporter.importBundleFromText(JSON.stringify(bundle));
    assertEqual(restored.isBundle, true);
    assertEqual(restored.bundleMeta.roomCount, 2);
    assert(Boolean(restored.level.rooms.entry), 'Entry room restored');
    assert(Boolean(restored.level.rooms.vault), 'Vault room restored');
  });
});
