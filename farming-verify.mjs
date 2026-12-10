// Amber Acres — self-checks for the entry. Run from the project root:
//   node farming-verify.mjs
// It checks: every game JS parses, main.ts writes a dossier without errors, the four
// screenshots meet the gate's size rules, nothing references the network, and the world
// logic survives 40 simulated days of random play without crashing.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('.', import.meta.url).pathname;
let failures = 0;

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

function run(command, args, options = {}) {
  return execFileSync(command, args, { cwd: ROOT, encoding: 'utf8', ...options });
}

// 1. Every game script parses (node --check each .js under game/src).
const srcFiles = readdirSync(join(ROOT, 'game', 'src')).filter((f) => f.endsWith('.js'));
for (const file of srcFiles) {
  try {
    run('node', ['--check', join('game', 'src', file)]);
    check(`parses game/src/${file}`, true);
  } catch (err) {
    check(`parses game/src/${file}`, false, String(err.message).split('\n')[0]);
  }
}

// 2. main.ts writes out/dossier.json without errors.
try {
  run('bash', ['-c', 'rm -rf out && mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts']);
  const dossier = JSON.parse(readFileSync(join(ROOT, 'out', 'dossier.json'), 'utf8'));
  check('main.ts writes dossier.json', true, `${statSync(join(ROOT, 'out', 'dossier.json')).size} bytes`);
  void dossier;
} catch (err) {
  check('main.ts writes dossier.json', false, String(err.stderr ?? err.message).split('\n')[0]);
}

// 3. Screenshots: 4 JPEGs, each <= 256 KiB, long side <= 1280, short side >= 480.
const shots = readdirSync(join(ROOT, 'screenshots')).filter((f) => !f.startsWith('.')).sort();
check('4 screenshots present', shots.length === 4, shots.join(', '));
for (const name of shots) {
  const path = join(ROOT, 'screenshots', name);
  const size = statSync(path).size;
  const bytes = readFileSync(path);
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  let width = 0;
  let height = 0;
  if (isJpeg) {
    // Walk JPEG markers for the SOF0/SOF2 frame header carrying width and height.
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      const length = bytes.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        height = bytes.readUInt16BE(offset + 5);
        width = bytes.readUInt16BE(offset + 7);
        break;
      }
      offset += 2 + length;
    }
  }
  const dimsOk = width > 0 && Math.max(width, height) <= 1280 && Math.min(width, height) >= 480;
  check(`screenshot ${name}`, isJpeg && size <= 262144 && dimsOk, `${width}x${height}, ${size} bytes`);
}

// 4. No external references: no http(s):, //host or other scheme in game files.
const gameFiles = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(html|js|mjs|css|json)$/.test(entry.name)) gameFiles.push(full);
  }
})(join(ROOT, 'game'));
let badRefs = [];
for (const file of gameFiles) {
  const text = readFileSync(file, 'utf8');
  const hits = text.match(/https?:\/\/[^\s"'<>]+|src\s*=\s*["']\/\//g);
  if (hits) badRefs.push(`${file}: ${hits.join(', ')}`);
}
check('no network references in game/', badRefs.length === 0, badRefs.join('; ') || 'clean');

// 5. World logic: 40 simulated days of random play, headless, no crash (farming-sim.mjs).
try {
  const out = run('node', ['farming-sim.mjs']);
  check('world sim: 40 days of random play', true, out.trim().split('\n').pop());
} catch (err) {
  check('world sim: 40 days of random play', false, String(err.stderr ?? err.message).split('\n').slice(0, 3).join(' '));
}

// 6. owner.json is exactly the 57-byte claim file.
const owner = readFileSync(join(ROOT, '.makefun', 'owner.json'));
check('.makefun/owner.json is 57 bytes', owner.length === 57 && owner.toString() === '{"wallet":"25A8wp6WuySfBpq7gPFyrpr5YVt67gNYjPSLYNX3SZnv"}', `${owner.length} bytes`);

// 7. shots.json lists the same 4 scenes as the screenshots on disk.
const listed = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8')).map((s) => s.name).sort();
check('shots.json matches screenshots/', JSON.stringify(listed) === JSON.stringify(shots), listed.join(', '));

if (!existsSync(join(ROOT, 'screenshots', '1-start.jpg'))) {
  console.log('NOTE  screenshots not taken yet — run the headless Chrome captures first.');
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exitCode = failures === 0 ? 0 : 1;
