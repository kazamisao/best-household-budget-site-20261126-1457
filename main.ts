// Tanggal Napas — hand-in program (Node 22, standard library only).
// The site itself is the app/ folder beside this file: plain static
// files, no build step, nothing loaded over the network. This program
// copies app/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library — the file
// the judge reads. vendor/makefun-frontend.ts stays exactly as the
// kit hands it out, because the scorer rebuilds the dossier with its
// own copy and compares the two byte for byte.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the result's app/ folder with any static server.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// Read the dossier back and say what was handed in. A hand-in that
// cannot be read back is not a hand-in: fail loudly here rather than
// let the scorer find an empty or malformed file first.
const handedIn = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
const shotCount = readdirSync(join(out, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f)).length;
if (!handedIn || shotCount < 3) throw new Error(`dossier incomplete: ${shotCount} screenshots copied`);
console.log(`Tanggal Napas handed in: app/ copied, ${shotCount} screenshots, dossier.json ${JSON.stringify(handedIn).length} bytes.`);
