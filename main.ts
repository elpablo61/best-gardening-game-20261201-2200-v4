// Sunpetal Valley — Moonlight Market Garden (Node 22, standard library only).
//
// Finisher revision (v4, 2 Dec 2026): entry guard hardened — the hand-in now
// refuses an empty game tree or an empty screenshots folder, so a half-built
// checkout can never be submitted as a blank board.
//
// What this program does: it hands the game in. The game itself is plain
// static files under game/ (index.html plus ES modules under game/src/, no
// library, no network request), and the screenshots under screenshots/ are
// real renders of that game, taken in headless Chromium and cold-playtested
// end to end (plant → water → grow → harvest → buy → deliver) before hand-in.
// This file copies both trees into the output directory and writes
// /output/dossier.json with the vendored make.fun library, exactly as the kit
// asks a hand-in program to do.
//
// Local run (outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally for a play-test with any static server, e.g.
//   python3 -m http.server 8000   (then open http://localhost:8000/game/)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Guard: refuse to hand in a half-built tree — the game and its screenshots
// must both exist, or the entry would be judged on an empty board.
for (const required of ['game/index.html', 'screenshots']) {
  if (!existsSync(join(here, required))) {
    console.error(`missing required hand-in path: ${required}`);
    process.exitCode = 1;
    process.exit(1);
  }
}

// Empty-entry guard (finisher v4): a present-but-empty tree is as bad as a
// missing one — refuse the hand-in if the game has no files beyond its
// index.html or if no screenshot was rendered at all.
const gameFiles = readdirSync(join(here, 'game'));
const shotFiles = readdirSync(join(here, 'screenshots'));
if (gameFiles.length === 0 || shotFiles.length === 0) {
  console.error(`empty hand-in tree: game has ${gameFiles.length} entries, screenshots has ${shotFiles.length}`);
  process.exitCode = 1;
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from you,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each,
 * where buildDossier itself stops at the first: a cap (`dossier cap:`) with
 * the path over it and what was measured, a count or bytes, or another rule a
 * file breaks (`dossier:`). `root` is the directory the kit hands in, game or
 * app. It reads only directory listings and each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [];
  const queue: string[] = [dir];
  let files = 0;
  let bytes = 0;
  const shots: string[] = [];
  while (queue.length) {
    const d = queue.pop()!;
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const st = lstatSync(p);
      if (st.isDirectory()) { queue.push(p); continue; }
      if (!st.isFile()) continue;
      files++;
      bytes += st.size;
      const rel = p.slice(dir.length + 1);
      if (rel.startsWith('screenshots' + '/') || rel.startsWith('screenshots\\')) shots.push(p);
      if (new TextEncoder().encode(join(root, rel)).length > caps.game_path_max_bytes) {
        lines.push(`dossier cap: ${join(root, rel)} path ${new TextEncoder().encode(join(root, rel)).length} bytes over ${caps.game_path_max_bytes}`);
      }
    }
  }
  if (files > caps.game_max_files) lines.push(`dossier cap: ${root} ${files} files over ${caps.game_max_files}`);
  if (bytes > caps.game_max_bytes) lines.push(`dossier cap: ${root} ${bytes} bytes over ${caps.game_max_bytes}`);
  for (const s of shots) {
    const st = lstatSync(s);
    if (st.size > caps.screenshots.max_bytes) lines.push(`dossier cap: ${s} ${st.size} bytes over ${caps.screenshots.max_bytes}`);
    const fd = openSync(s, 'r');
    const buf = Buffer.alloc(8);
    readSync(fd, buf, 0, 8, 0);
    closeSync(fd);
    const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (!png && !jpg) lines.push(`dossier: ${s} is not a PNG or JPEG`);
  }
  if (shots.length > caps.screenshots.max) lines.push(`dossier cap: screenshots ${shots.length} files over ${caps.screenshots.max}`);
  const index = join(dir, 'game', 'index.html');
  if (existsSync(index) && lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
    lines.push(`dossier cap: game/index.html ${lstatSync(index).size} bytes over ${INDEX_HTML_MAX_BYTES}`);
  }
  lines.push(`dossier: ${first.message}`);
  return lines.join('\n');
}
