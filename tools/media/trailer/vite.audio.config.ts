import { defineConfig } from 'vite';

// The soundtrack page (tools/media/trailer/audio.html) on a dev server of its
// own: no HMR and its own cache, so it never disturbs other dev servers. The
// root is the repo, so audio.ts can import the game's audio modules. Vite's
// cache stays in node_modules (render.mjs runs it from a scratch copy whose
// node_modules is the repo's, so point the cache elsewhere there if needed).
export default defineConfig({
  base: './',
  root: new URL('../../..', import.meta.url).pathname,
  cacheDir: 'node_modules/.vite-media-audio',
  server: { host: '127.0.0.1', hmr: false },
});
