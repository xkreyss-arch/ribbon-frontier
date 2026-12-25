// Ribbon Frontier v2 — hand-in program for the best-open-world-game bounty.
// Built on the concept scene: same main street, trestle railway, canyon,
// lighting and cover camera, extended into a playable game.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier with the kit's buildDossier. Source paths resolve from this
// file's own URL, never from the working directory, and the output
// directory itself is never removed or re-permissioned: in the grader it
// is a root-owned mount point that starts empty.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`ribbon-frontier-v2: wrote game, screenshots and dossier.json (${dossier.length} bytes) to ${outputDir}`);
