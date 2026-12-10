// Amber Acres — take the four screenshots through Chrome DevTools Protocol, loading the
// single-file screenshot build (shot-bundle.mjs) from file://, because this machine's
// headless Chrome cannot navigate to the localhost server (Local Network Access checks).
// Chrome must already be running headless with remote debugging on port 9222.
// Run: node shot-bundle.mjs && node shot-capture.mjs
// Uses only Node's standard library (global WebSocket) — no dependencies.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SCENES = [
  { name: '1-start.jpg', shot: 'start' },
  { name: '2-play.jpg', shot: 'play' },
  { name: '3-harvest.jpg', shot: 'harvest' },
  { name: '4-seasons.jpg', shot: 'seasons' },
];
const OUT = new URL('./screenshots/', import.meta.url).pathname;

async function createTarget(url) {
  const response = await fetch(`http://localhost:9222/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!response.ok) throw new Error(`create target failed: ${response.status}`);
  return response.json();
}

async function closeTarget(id) {
  await fetch(`http://localhost:9222/json/close/${id}`).catch(() => {});
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.addEventListener('open', () => resolve(ws));
    ws.addEventListener('error', reject);
  });
}

async function send(ws, id, method, params = {}) {
  return new Promise((resolve, reject) => {
    const listener = (event) => {
      const message = JSON.parse(event.data);
      if (message.id === id) {
        ws.removeEventListener('message', listener);
        if (message.error) reject(new Error(`${method}: ${JSON.stringify(message.error)}`));
        else resolve(message.result);
      }
    };
    ws.addEventListener('message', listener);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function waitForReady(ws, timeoutMs = 20000) {
  const started = Date.now();
  let id = 100;
  while (Date.now() - started < timeoutMs) {
    const result = await send(ws, id++, 'Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (result?.result?.value === true) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

async function captureScene(scene) {
  const url = `file:///tmp/amber-shot.html?shot=${scene.shot}&seed=1`;
  const target = await createTarget(url);
  const ws = await connect(target.webSocketDebuggerUrl);
  try {
    await send(ws, 1, 'Page.enable');
    await send(ws, 2, 'Runtime.enable');
    await send(ws, 3, 'Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const ready = await waitForReady(ws);
    if (!ready) throw new Error(`__shotReady never became true for ${scene.shot}`);
    const shot = await send(ws, 4, 'Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const bytes = Buffer.from(shot.data, 'base64');
    writeFileSync(join(OUT, scene.name), bytes);
    console.log(`${scene.name}: ${bytes.length} bytes`);
  } finally {
    ws.close();
    await closeTarget(target.id);
  }
}

for (const scene of SCENES) {
  await captureScene(scene);
}
console.log('All screenshots taken.');
