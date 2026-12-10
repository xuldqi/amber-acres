// Amber Acres — the hand-in program (Node 22, standard library only). It copies this
// repository's game/ and screenshots/ beside it into /output (or MAKEFUN_OUTPUT_DIR outside
// the grader) and writes /output/dossier.json with the vendored make.fun library, which is
// the summary the judge reads. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, so a local run refuses exactly what the scorer would refuse:
// at most 4 screenshots of 256 KiB, at most 993 entries / 48 MiB under game/, paths short.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

/**
 * Every reason buildDossier would refuse `out`, one line each, so the maker sees all of
 * them at once instead of the first one buildDossier stops at. It only reads directory
 * listings, file sizes and each screenshot's first 8 bytes.
 */
function listRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexFound = false;
    const stack = [gameDir];
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        entries += 1;
        const full = join(current, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.isFile()) {
          bytes += lstatSync(full).size;
          if (full === join(gameDir, 'index.html')) indexFound = true;
        } else {
          found.push(`dossier: game/${entry.name} is a link or special file (plain files only)`);
        }
      }
    }
    if (entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ has ${entries} entries (max ${caps.game_max_files})`);
    }
    if (bytes > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (!indexFound) found.push('dossier: game/index.html is missing');
  }

  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: bad name (letters, digits and . _ -, not starting with . or -)`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
