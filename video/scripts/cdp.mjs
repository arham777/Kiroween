// Drives the Edge window opened for the recording (remote debugging on 9333):
//   node scripts/cdp.mjs shot <file.png> [url]   screenshot the Guardian/GitHub tab, optionally after navigating
//   node scripts/cdp.mjs eval "<js>"              run JS in that tab and print the result
// Raw CDP over Node's built-in WebSocket, because the browser CLI's daemon kept timing out on a backgrounded window.
import { writeFileSync } from 'node:fs';

const [, , command, ...args] = process.argv;
const targets = await (await fetch('http://127.0.0.1:9333/json/list')).json();
const page = targets.find((t) => t.type === 'page' && /vercel\.app|github\.com/.test(t.url));
if (!page) throw new Error('No Guardian or GitHub tab is open in the recording browser');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let nextId = 0;
const pending = new Map();
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (!pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else resolve(message.result);
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A backgrounded window throttles rendering; an emulated, focused viewport keeps frames fresh.
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 2, mobile: false });
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

if (command === 'shot') {
  const [file, url] = args;
  if (url) {
    await send('Page.navigate', { url });
    await sleep(6000);
  }
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`saved ${file} from ${url ?? page.url}`);
} else if (command === 'eval') {
  const { result } = await send('Runtime.evaluate', { expression: args[0], awaitPromise: true, returnByValue: true });
  console.log(JSON.stringify(result.value, null, 2));
} else {
  throw new Error(`Unknown command "${command}"`);
}
socket.close();
process.exit(0);
