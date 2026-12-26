// Bundle the game into game/bundle.min.js (vendored class in the dossier,
// so source text stays under the cap). Run: node tools/build.mjs
//
// The game's own source is split into single-purpose files under
// game/src/ (terrain, town, railway, landmarks, horse, rider,
// residents, train, canoe, quests, minimap, hud, camera, input, save,
// main). They share one scope, so this build reassembles their
// `// ribbon-chunk NN <file>` sections in the original numbered order
// before bundling: the split is a pure source-outline refactor and the
// running game is byte-for-byte the same program as the single-file
// build. Chunk order below is the order the sections first ran in.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const srcDir = join(root, 'game', 'src');
const FILES = ['terrain', 'town', 'railway', 'landmarks', 'horse',
  'rider', 'residents', 'train', 'canoe', 'quests', 'minimap', 'hud',
  'camera', 'input', 'save', 'main'];

const chunks = [];
for (const name of FILES) {
  const text = readFileSync(join(srcDir, name + '.js'), 'utf8');
  const parts = text.split(/^\/\/ ribbon-chunk (\d+) \w+\n/m);
  // parts[0] is the file header (descriptive declaration + comment);
  // it rides with the file's first chunk so each header runs once.
  for (let i = 1; i < parts.length; i += 2) {
    const header = i === 1 ? parts[0] : '';
    chunks.push({ n: Number(parts[i]), code: header + parts[i + 1] });
  }
}
chunks.sort((a, b) => a.n - b.n);
if (chunks.length !== 33 || chunks.some((c, i) => c.n !== i + 1)) {
  throw new Error('ribbon-chunk order broken: ' +
    chunks.map((c) => c.n).join(','));
}
const entry = chunks.map((c) => c.code).join('');

await esbuild.build({
  stdin: { contents: entry, resolveDir: srcDir, loader: 'js' },
  bundle: true,
  minify: true,
  outfile: join(root, 'game', 'bundle.min.js'),
});
console.log('built game/bundle.min.js from 16 source files, 33 chunks');
