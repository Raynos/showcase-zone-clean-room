import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

test('GLSL smoothstep literal edges are strictly increasing', () => {
  // Skip THREE.MathUtils.smoothstep(x, min, max). GLSL puts both edges first.
  const number = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?`;
  const pair = new RegExp(String.raw`(?<!\.)\bsmoothstep\s*\(\s*(${number})\s*,\s*(${number})\s*,`, 'g');
  const root = new URL('../src/', import.meta.url);
  const invalid = [];
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.ts')) continue;
    const source = readFileSync(new URL(file, root), 'utf8');
    for (const m of source.matchAll(pair)) {
      if (+m[1] >= +m[2]) invalid.push(`src/${file}:${source.slice(0, m.index).split('\n').length} ${m[0]}`);
    }
  }
  assert.deepEqual(invalid, []);
});
