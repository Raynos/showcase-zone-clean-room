import { lstatSync, readdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin, ResolvedConfig } from 'vite';

/** Only replace regular, byte-identical copies from public/models. A link in either
 * tree, a different file or an existing pack is a build error. Never scan outDir
 * for unrelated models or follow a directory link out of the build. */
export function packModelCopies(publicDir: string, outDir: string) {
  const copies: string[] = [];
  function visit(src: string, dst: string) {
    if (!lstatSync(src).isDirectory() || !lstatSync(dst).isDirectory() || realpathSync(src) === realpathSync(dst)) {
      throw new Error(`Expected separate model directories: ${src} and ${dst}`);
    }
    for (const item of readdirSync(src, { withFileTypes: true })) {
      const from = join(src, item.name), to = join(dst, item.name);
      if (item.isSymbolicLink()) throw new Error(`Unexpected model link: ${from}`);
      if (item.isDirectory()) { visit(from, to); continue; }
      if (!item.name.endsWith('.glb')) continue;
      const target = lstatSync(to);
      if (!item.isFile() || !target.isFile() || target.nlink !== 1 || !readFileSync(from).equals(readFileSync(to))) {
        throw new Error(`Expected an unmodified build copy: ${to}`);
      }
      copies.push(to);
    }
  }
  if (!lstatSync(publicDir).isDirectory() || !lstatSync(outDir).isDirectory()) throw new Error('Expected real build directories');
  visit(join(publicDir, 'models'), join(outDir, 'models'));
  // .gz can trigger automatic HTTP decoding before offline cache verification.
  for (const file of copies) writeFileSync(file + '.pack', gzipSync(readFileSync(file), { level: 9 }), { flag: 'wx' });
  for (const file of copies) unlinkSync(file);
}

/** Vite has copied public by writeBundle. The offline inventory runs later in closeBundle. */
export function modelPacks(): Plugin {
  let cfg: ResolvedConfig;
  return {
    name: 'cratefall:model-packs',
    apply: 'build',
    configResolved(config) { cfg = config; },
    writeBundle({ dir }) {
      const out = resolve(cfg.root, cfg.build.outDir);
      if (!dir || resolve(dir) !== out || !cfg.build.copyPublicDir) throw new Error('Expected a build with public assets');
      packModelCopies(cfg.publicDir, out);
    },
  };
}
