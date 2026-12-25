/**
 * Test Harness Helper: Read Composed HTML & CSS Files (BL-192)
 * Resolves standard CSS @import chains and external page <script type="module" src="...">
 * so static-contract unit tests stay accurate after monolith modularization.
 */

import { readFileSync, existsSync } from 'fs';
import { dirname, join, resolve } from 'path';

export function readCssWithImports(filePath, seen = new Set()) {
  const abs = resolve(filePath);
  if (seen.has(abs) || !existsSync(abs)) return '';
  seen.add(abs);
  const raw = readFileSync(abs, 'utf8');
  return raw.replace(/@import\s+url\(['"]?([^'")]+)['"]?\)\s*;/g, (_, rel) => {
    return readCssWithImports(join(dirname(abs), rel), seen);
  });
}

export function readHtmlWithScripts(filePath) {
  const abs = resolve(filePath);
  const raw = readFileSync(abs, 'utf8');
  const extras = [];
  for (const m of raw.matchAll(/<script\s+type="module"\s+src="([^"]+)"><\/script>/gi)) {
    const scriptPath = join(dirname(abs), m[1]);
    if (existsSync(scriptPath)) extras.push(readFileSync(scriptPath, 'utf8'));
  }
  for (const m of raw.matchAll(/<link\s+rel="stylesheet"\s+href="([^"?]+)(?:\?[^"]*)?"\s*\/?>/gi)) {
    if (m[1].includes('test-lab.css')) {
      const cssPath = join(dirname(abs), m[1]);
      if (existsSync(cssPath)) extras.push(readCssWithImports(cssPath));
    }
  }
  return extras.length ? `${raw}\n${extras.join('\n')}` : raw;
}
