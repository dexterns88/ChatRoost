// Starts a packaged ChatRoost with an empty profile and checks that the window
// comes up and the default services load. Usage: node scripts/smoke.mjs <executable> [screenshot.png]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [executable, screenshot] = process.argv.slice(2);
const PORT = 9377;
const profile = mkdtempSync(path.join(tmpdir(), 'chatroost-smoke-'));
const app = spawn(executable, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`], { stdio: 'inherit' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function finish(error) {
  app.kill('SIGKILL');
  if (error) console.error(`FAILED: ${error}`);
  process.exit(error ? 1 : 0);
}
app.on('error', (error) => finish(error.message));
app.on('exit', (code) => finish(`the app exited early with code ${code}`));

async function pages() {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    return targets.filter((target) => target.type === 'page');
  } catch {
    return []; // Not listening yet.
  }
}

async function command(page, method, params = {}) {
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
  const reply = new Promise((resolve) => { socket.onmessage = (event) => resolve(JSON.parse(event.data).result); });
  socket.send(JSON.stringify({ id: 1, method, params }));
  const result = await reply;
  socket.close();
  return result;
}

const EXPECTED = ['web.whatsapp.com', 'www.messenger.com'];
let open = [];
let services = 0;
for (let attempt = 0; attempt < 90; attempt++) {
  await sleep(500);
  open = await pages();
  const ui = open.find((page) => page.url.startsWith('file:'));
  if (!ui) continue;
  const { result } = await command(ui, 'Runtime.evaluate', { expression: "document.querySelectorAll('.service').length" });
  services = result.value;
  if (services !== 2 || !EXPECTED.every((host) => open.some((page) => page.url.includes(host)))) continue;
  await sleep(1000);
  if (screenshot) writeFileSync(screenshot, Buffer.from((await command(ui, 'Page.captureScreenshot')).data, 'base64'));
  console.log(`OK: ${open.map((page) => `${page.title} <${page.url}>`).join(', ')}`);
  finish();
}
finish(`services shown: ${services}, pages: ${open.map((page) => page.url).join(', ') || 'none'}`);
