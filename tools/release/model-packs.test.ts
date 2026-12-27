import assert from 'node:assert/strict';
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { packModelCopies } from './model-packs';

function scratch(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'cratefall-models-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const src = join(root, 'public'), out = join(root, 'build');
  for (const dir of [src, out]) mkdirSync(join(dir, 'models'), { recursive: true });
  return { src, out };
}

test('all shipped GLBs round-trip through the production decoder, including the late cast and scans', t => {
  const { src, out } = scratch(t);
  const models = fileURLToPath(new URL('../../public/models/', import.meta.url));
  const files = readdirSync(models, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.glb'));
  assert.ok(files.includes('rook.glb') && files.includes('titan.glb') && files.includes(join('world', 'fieldstone.glb')));
  for (const dir of [src, out]) {
    mkdirSync(join(dir, 'models/world'));
    for (const f of files) copyFileSync(join(models, f), join(dir, 'models', f));
  }
  const extra = join(out, 'models/other.glb');
  writeFileSync(extra, 'unrelated');
  packModelCopies(src, out);
  for (const f of files) {
    const copy = join(out, 'models', f), original = readFileSync(join(models, f));
    assert.deepEqual(readFileSync(join(src, 'models', f)), original);
    assert.ok(!existsSync(copy));
    const bytes = gunzipSync(readFileSync(copy + '.pack'));
    assert.ok(original.equals(Buffer.from(bytes.buffer)), f);
  }
  assert.equal(readFileSync(extra, 'utf8'), 'unrelated');
});

test('packing rejects aliases, changed output and symlinks without touching their targets', t => {
  const { src, out } = scratch(t);
  const file = join(src, 'models/test.glb'), copy = join(out, 'models/test.glb');
  writeFileSync(file, 'source');
  assert.throws(() => packModelCopies(src, src), /separate/);
  writeFileSync(copy, 'changed');
  assert.throws(() => packModelCopies(src, out), /unmodified/);
  assert.equal(readFileSync(copy, 'utf8'), 'changed');
  rmSync(copy);
  linkSync(file, copy);
  assert.throws(() => packModelCopies(src, out), /unmodified/);
  rmSync(copy);
  symlinkSync(file, copy);
  assert.throws(() => packModelCopies(src, out), /unmodified/);
  rmSync(copy);
  copyFileSync(file, copy);
  symlinkSync(file, copy + '.pack');
  assert.throws(() => packModelCopies(src, out), { code: 'EEXIST' });
  mkdirSync(join(src, 'models/world'));
  symlinkSync(join(src, 'models/world'), join(out, 'models/world'), 'dir');
  assert.throws(() => packModelCopies(src, out), /separate/);
  assert.equal(readFileSync(file, 'utf8'), 'source');
  assert.equal(readFileSync(copy, 'utf8'), 'source');
});
