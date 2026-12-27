/**
 * Zero-Dependency Static File & Architecture Integrity Checker
 * Verifies critical static assets, manifest consistency, and ensures zero production runtime dependencies.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { dirname, join, resolve } from 'path';

const ROOT_DIR = process.cwd();

console.log('=== CASUAL MAZE GAME: STATIC INTEGRITY CHECK ===\n');

let failed = false;

function check(desc, condition) {
  if (condition) {
    console.log(`  ✓ ${desc}`);
  } else {
    console.error(`  ✗ FAIL: ${desc}`);
    failed = true;
  }
}

// 1. Critical Root Assets
console.log('[Phase 1] Checking Core Web Assets...');
check('CNAME exists for custom domain routing', existsSync(join(ROOT_DIR, 'CNAME')));
check('index.html exists (Hub / Level Select)', existsSync(join(ROOT_DIR, 'index.html')));
check('maze.html exists (Game Viewport)', existsSync(join(ROOT_DIR, 'maze.html')));
check('editor.html exists (Level Architect)', existsSync(join(ROOT_DIR, 'editor.html')));
check('package.json exists', existsSync(join(ROOT_DIR, 'package.json')));
check('assets/schema.json exists', existsSync(join(ROOT_DIR, 'assets', 'schema.json')));
check('assets/manifest.json exists', existsSync(join(ROOT_DIR, 'assets', 'manifest.json')));

// 2. Pure Static Dependency Rule
console.log('\n[Phase 2] Enforcing Pure Static (Zero Backend & Zero External CDN) Architecture...');
const pkg = JSON.parse(readFileSync(join(ROOT_DIR, 'package.json'), 'utf8'));
const hasProdDependencies = pkg.dependencies && Object.keys(pkg.dependencies).length > 0;
check('Zero production runtime dependencies in package.json', !hasProdDependencies);

const htmlPages = ['index.html', 'maze.html', 'editor.html', 'test.html', 'art-catalog.html'];
for (const page of htmlPages) {
  const pagePath = join(ROOT_DIR, page);
  if (!existsSync(pagePath)) continue;
  const html = readFileSync(pagePath, 'utf8');
  const hasExternalCdn = /(href|src)=["']https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.|unpkg\.com|cdnjs\.cloudflare\.com)/i.test(html);
  check(`Zero external CDN links in ${page}`, !hasExternalCdn);
}

// 3. Manifest & Level JSON Verification
console.log('\n[Phase 3] Checking Level Manifest & Files...');
const manifestPath = join(ROOT_DIR, 'levels', 'manifest.json');
check('levels/manifest.json exists', existsSync(manifestPath));

if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const tutorials = manifest.filter(m => m.category === 'tutorial');
  const stories = manifest.filter(m => m.category === 'story');
  const campaign = manifest.filter(m => m.category === 'campaign');

  check(`manifest.json is an array of ${manifest.length} levels`, Array.isArray(manifest) && manifest.length === (tutorials.length + stories.length + campaign.length));
  check('manifest contains 6 tutorial/novice levels', tutorials.length === 6);
  check('manifest contains story levels (>= 4)', stories.length >= 4);
  check(`manifest contains campaign levels (${campaign.length} >= 32)`, campaign.length >= 32);

  // Check each level file exists on disk
  for (const item of manifest) {
    const filePath = join(ROOT_DIR, item.file);
    const fileExists = existsSync(filePath);
    check(`Level file exists: ${item.file}`, fileExists);
    if (fileExists) {
      const data = JSON.parse(readFileSync(filePath, 'utf8'));
      check(`  -> ${item.file} matches id "${item.id}"`, String(data.id) === String(item.id));
      check(`  -> ${item.file} has valid SHA-256 hash`, typeof item.hash === 'string' && item.hash.length === 64);
    }
  }
}

// 4. ADR-007 Source File Size Guardrail (<= 1,500 LOC ceiling for non-generated files)
console.log('\n[Phase 4] Enforcing ADR-007 Source File Size Guardrail (<= 1,500 LOC)...');
const MAX_SOURCE_LINES = 1500;
const GENERATED_ALLOWLIST = [
  /^js\/levels\/campaign-ch\d+\.js$/,
  /^js\/levels\/tutorials\.js$/,
  /^js\/stories\/.+\.js$/,
];
function walkSourceFiles(dir) {
  let results = [];
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`.replace(/\\/g, '/');
    if (entry.isDirectory()) {
      results = results.concat(walkSourceFiles(rel));
    } else if (/\.(js|mjs|css)$/.test(entry.name)) {
      results.push(rel);
    }
  }
  return results;
}
const auditedSourceFiles = [
  ...htmlPages.filter(p => existsSync(join(ROOT_DIR, p))),
  ...walkSourceFiles('js'),
  ...walkSourceFiles('css'),
  ...walkSourceFiles('scripts'),
];
const oversizedFiles = [];
for (const rel of auditedSourceFiles) {
  if (GENERATED_ALLOWLIST.some(re => re.test(rel))) continue;
  const lineCount = readFileSync(join(ROOT_DIR, rel), 'utf8').split('\n').length;
  if (lineCount > MAX_SOURCE_LINES) {
    oversizedFiles.push(`${rel} (${lineCount} LOC)`);
  }
}
check(
  `All ${auditedSourceFiles.length} non-generated source files are <= ${MAX_SOURCE_LINES} LOC` +
    (oversizedFiles.length ? ` — offending: ${oversizedFiles.join(', ')}` : ''),
  oversizedFiles.length === 0
);

// 5. Markdown Relative Link Integrity Gate (BL-207)
console.log('\n[Phase 5] Checking Markdown Relative Link Integrity...');
function walkMarkdownFiles(dir) {
  let results = [];
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkMarkdownFiles(full));
    } else if (/\.md$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}
const mdFiles = [
  ...['README.md', 'AGENTS.md', 'SECURITY.md', 'CONTRIBUTING.md']
    .map(f => join(ROOT_DIR, f))
    .filter(p => existsSync(p)),
  ...walkMarkdownFiles(join(ROOT_DIR, 'docs')),
];
const brokenLinks = [];
const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
for (const mdPath of mdFiles) {
  const raw = readFileSync(mdPath, 'utf8').replace(/```[\s\S]*?```/g, '');
  let m;
  while ((m = linkRe.exec(raw)) !== null) {
    const target = m[1].trim().split(/\s+/)[0].replace(/^<|>$/g, '');
    if (
      !target ||
      target.startsWith('#') ||
      /^(https?:|mailto:|file:|data:|javascript:|conversation:)/i.test(target)
    ) {
      continue;
    }
    const cleanRel = decodeURIComponent(target.split('#')[0].split('?')[0]);
    if (!cleanRel) continue;
    const resolved = cleanRel.startsWith('/')
      ? join(ROOT_DIR, cleanRel.slice(1))
      : resolve(dirname(mdPath), cleanRel);
    if (!existsSync(resolved) || (!statSync(resolved).isFile() && !statSync(resolved).isDirectory())) {
      const relMd = mdPath.replace(ROOT_DIR, '').replace(/^[\\/]/, '').replace(/\\/g, '/');
      brokenLinks.push(`${relMd} -> ${target}`);
    }
  }
}
check(
  `All relative Markdown links valid across ${mdFiles.length} doc files` +
    (brokenLinks.length ? ` — broken (${brokenLinks.length}): ${brokenLinks.slice(0, 10).join(', ')}` : ''),
  brokenLinks.length === 0
);

console.log('\n----------------------------------------');
if (failed) {
  console.error('❌ Static integrity verification failed!\n');
  process.exit(1);
} else {
  console.log('✨ All static integrity and architecture checks passed!\n');
  process.exit(0);
}
