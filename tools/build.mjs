// Bundle the game into game/bundle.min.js (vendored class in the dossier,
// so source text stays under the cap). Run: node tools/build.mjs
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
execFileSync(join(root, 'node_modules', '.bin', 'esbuild'),
  [join(root, 'game/src/main-game.js'), '--bundle', '--minify',
   '--outfile=' + join(root, 'game/bundle.min.js')],
  { stdio: 'inherit' });
console.log('built game/bundle.min.js');
