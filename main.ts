// Lantern Harbor — Spot the Difference (Node 22, standard library only).
// The game is the static site in game/ (open game/index.html in desktop
// Chrome; no network, no build step). Running this program hands the entry
// in: it copies game/ and the screenshots into the output directory and
// writes dossier.json there with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output.
// The copy is deterministic: files are copied in sorted order, dot-files
// (such as screenshots/.gitkeep) are skipped, and dossier.json is built
// from the copied tree, so two runs produce byte-identical output.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(src: string, dst: string, imagesOnly = false): string[] {
  const copied: string[] = [];
  mkdirSync(dst, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) {
      if (!imagesOnly) copied.push(...copyTree(from, to));
    } else if (entry.isFile()) {
      if (imagesOnly && !/\.(jpe?g|png)$/i.test(entry.name)) continue;
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(from, to);
      copied.push(relative(here, from));
    }
  }
  return copied;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyTree(join(here, 'game'), join(out, 'game'));
const shotFiles = existsSync(join(here, 'screenshots'))
  ? copyTree(join(here, 'screenshots'), join(out, 'screenshots'), true)
  : (mkdirSync(join(out, 'screenshots'), { recursive: true }), [] as string[]);

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const bytes = (files: string[]) =>
    files.reduce((sum, f) => sum + statSync(join(here, f)).size, 0);
  console.log(
    `Lantern Harbor: copied ${gameFiles.length} game files (${bytes(gameFiles)} bytes) ` +
    `and ${shotFiles.length} screenshots (${bytes(shotFiles)} bytes); ` +
    `dossier.json is ${Buffer.byteLength(dossier)} bytes.`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
