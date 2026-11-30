// Ember Clash — main.ts
// The entry's program: copies game/ and screenshots/ into the output
// directory and writes dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts. Node 22 standard library only; no network,
// no build step, deterministic: the same repository writes the same
// bytes on every run. Run it as: mkdir -p out && MAKEFUN_OUTPUT_DIR=out
// node main.ts — the grader runs it twice and compares the two outputs
// byte for byte, so the copy and the dossier write must be pure.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);

const gameFiles = existsSync(join(outDir, 'game', 'index.html'));
console.log(`Ember Clash: wrote ${dossier.length} byte dossier.json; game/index.html present: ${gameFiles}`);
