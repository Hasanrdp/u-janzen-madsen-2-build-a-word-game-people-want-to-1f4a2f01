// Syllable Splice, handed in: a Node 22 program, standard library only, that
// copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun dossier library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// In the grader's container MAKEFUN_OUTPUT_DIR is unset and /output is used.
// The program runs with no network, on 1 CPU, inside 10 seconds.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps for this competition's dossier house (best-game-01's
// gate.json): the text cap shapes the dossier's bytes; the rest refuse an
// entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Empty a directory's contents without removing the directory itself: the
 *  grader mounts /output, so removing it would fail the run. */
function emptyDir(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

mkdirSync(outputDir, { recursive: true });
emptyDir(join(outputDir, 'game'));
emptyDir(join(outputDir, 'screenshots'));
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

let dossier: string;
try {
  dossier = buildDossier(outputDir, caps);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exit(1);
}

const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
const written = readFileSync(dossierPath);
const dossierBytes = written.length;
const dossierHash = sha256(written);

// The expected output, pinned after the first verified local run: the dossier
// is deterministic from the files in this repository, so a different hash or
// size here means the hand-in changed and must be looked at before it ships.
const EXPECTED_DOSSIER_SHA256 = '884d04365ef67eec2a2949cb94af1775c5b15e2345a2803a6c3f49c42579ab79';
const EXPECTED_DOSSIER_BYTES = 305023;
if (EXPECTED_DOSSIER_SHA256 !== '' && dossierHash !== EXPECTED_DOSSIER_SHA256) {
  console.error(`main.ts: dossier sha256 ${dossierHash} does not match the pinned ${EXPECTED_DOSSIER_SHA256}`);
  process.exit(1);
}
if (EXPECTED_DOSSIER_BYTES !== 0 && dossierBytes !== EXPECTED_DOSSIER_BYTES) {
  console.error(`main.ts: dossier is ${dossierBytes} bytes, expected ${EXPECTED_DOSSIER_BYTES}`);
  process.exit(1);
}

console.log(`main.ts: wrote ${dossierPath} (${dossierBytes} bytes, sha256 ${dossierHash})`);
console.log(`main.ts: index.html is ${INDEX_HTML_MAX_BYTES} bytes at most; dossier cap ${DOSSIER_MAX_BYTES} bytes, ${DOSSIER_MAX_IMAGES} images at most, paths ${GAME_PATH_MAX_BYTES} bytes at most.`);
