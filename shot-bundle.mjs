// Amber Acres — screenshot helper only (not part of the entry): concatenate the game's
// own ES modules into one self-contained HTML file, so it can be opened from file://
// where this machine's headless Chrome cannot navigate to a localhost server
// (Local Network Access checks block http://127.0.0.1). The game code is unchanged:
// imports are stripped, exports become plain declarations, nothing else is edited.
// Run: node shot-bundle.mjs  →  writes /tmp/amber-shot.html
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = new URL('./game/src/', import.meta.url).pathname;
// Dependency order: config first, the boot file last.
const ORDER = ['config.js', 'random.js', 'world.js', 'input.js', 'audio.js', 'render.js', 'shots.js', 'main.js'];

const parts = [];
for (const file of ORDER) {
  let code = readFileSync(join(SRC, file), 'utf8');
  code = code.replace(/import\s*\{[^}]*\}\s*from\s*['"][^'"]+['"];?/gs, '');
  code = code.replace(/import\s+[^;]+?from\s*['"][^'"]+['"];?/gs, '');
  code = code.replace(/^export\s+(?=const|let|var|function|class)/gm, '');
  code = code.replace(/^export\s*\{[^}]*\};?/gm, '');
  if (/^\s*import\s/m.test(code) || /^\s*export\s/m.test(code)) {
    throw new Error(`unresolved import/export left in ${file}`);
  }
  parts.push(`\n// ---- ${file} ----\n${code}`);
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Amber Acres — screenshot build</title>
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #2c1e10; }
  #game { position: fixed; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  #status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
</head>
<body>
<canvas id="game" width="1280" height="800"></canvas>
<p id="status" role="status" aria-live="polite"></p>
<script type="module">${parts.join('\n')}
</script>
</body>
</html>
`;
writeFileSync('/tmp/amber-shot.html', html);
console.log(`wrote /tmp/amber-shot.html (${html.length} bytes)`);
