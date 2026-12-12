import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const isWatch = process.argv.includes('--watch');

const sharedOptions = {
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  sourcemap: true,
  logLevel: 'info',
  alias: {
    '@shared': path.resolve(rootDir, 'electron/shared'),
  },
};

const mainOptions = {
  ...sharedOptions,
  entryPoints: [path.resolve(rootDir, 'electron/main/index.ts')],
  outfile: path.resolve(rootDir, 'dist-electron/main/index.js'),
  external: ['electron', 'better-sqlite3'],
};

const preloadOptions = {
  ...sharedOptions,
  entryPoints: [path.resolve(rootDir, 'electron/preload/index.ts')],
  outfile: path.resolve(rootDir, 'dist-electron/preload/index.js'),
  external: ['electron'],
};

async function run() {
  if (isWatch) {
    const [mainCtx, preloadCtx] = await Promise.all([
      esbuild.context(mainOptions),
      esbuild.context(preloadOptions),
    ]);
    await Promise.all([mainCtx.watch(), preloadCtx.watch()]);
    console.log('[build-electron] Watching main and preload...');
  } else {
    await Promise.all([esbuild.build(mainOptions), esbuild.build(preloadOptions)]);
    console.log('[build-electron] Built main and preload successfully.');
  }
}

run().catch((err) => {
  console.error('[build-electron] Build failed:', err);
  process.exit(1);
});
