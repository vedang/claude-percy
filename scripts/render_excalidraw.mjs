#!/usr/bin/env node
// Render .excalidraw files to PNG previews next to them, with headless Chrome.
//
//   node scripts/render_excalidraw.mjs docs/architecture/diagrams/*.excalidraw
//
// Excalidraw's exportToSvg runs in a local page; only the library and its
// fonts are fetched from esm.sh. The scene itself never leaves this machine.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: render_excalidraw.mjs FILE.excalidraw…");
  process.exit(2);
}

const CHROME = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].find(existsSync);
if (!CHROME) {
  throw new Error(
    "Rendering needs an installed Chrome, Brave, or Chromium browser.",
  );
}
const work = mkdtempSync(join(tmpdir(), "excalidraw-render-"));
const profile = join(work, "profile");
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const page = (scene) => `<!doctype html><meta charset=utf-8>
<style>html,body{margin:0;background:#fff}</style><div id=o></div>
<script type="importmap">{"imports":{"react":"https://esm.sh/react@18.3.1","react/jsx-runtime":"https://esm.sh/react@18.3.1/jsx-runtime","react-dom":"https://esm.sh/react-dom@18.3.1","react-dom/client":"https://esm.sh/react-dom@18.3.1/client"}}</script>
<script type=module>
try {
  const m = await import('https://esm.sh/@excalidraw/excalidraw@0.18.0?external=react,react-dom');
  const scene = ${scene};
  const svg = await m.exportToSvg({ elements: scene.elements, files: scene.files || {},
    appState: { ...scene.appState, exportBackground: true, exportPadding: 20 } });
  document.getElementById('o').appendChild(svg);
  document.title = 'OK ' + svg.getAttribute('width') + 'x' + svg.getAttribute('height');
} catch (e) { document.title = 'ERR ' + e; }
</script>`;

// Read only this child browser's chosen port. A random fixed port could
// accidentally connect to a different browser that already owns that port.
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const port = Number(
      readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0],
    );
    const targets = await (
      await fetch(`http://127.0.0.1:${port}/json/list`)
    ).json();
    ws = targets.find((t) => t.type === "page")?.webSocketDebuggerUrl;
  } catch {}
  await sleep(200);
}
if (!ws) {
  chrome.kill();
  throw new Error(
    "The isolated headless browser did not expose its local debug endpoint.",
  );
}
const sock = new WebSocket(ws);
await new Promise((r) => (sock.onopen = r));
let seq = 0;
const pending = new Map();
sock.onmessage = (e) => {
  const m = JSON.parse(e.data);
  pending.get(m.id)?.(m);
  pending.delete(m.id);
};
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++seq;
    pending.set(id, r);
    sock.send(JSON.stringify({ id, method, params }));
  });
await send("Page.enable");

let failed = 0;
for (const file of files) {
  const html = join(work, "page.html");
  writeFileSync(html, page(readFileSync(file, "utf8")));
  let title = "";
  for (let attempt = 0; attempt < 3 && !title.startsWith("OK"); attempt++) {
    // esm.sh fetches can fail transiently
    title = "";
    await send("Page.navigate", { url: pathToFileURL(html).href });
    for (let i = 0; i < 120 && !/^(OK|ERR)/.test(title); i++) {
      await sleep(500);
      title =
        (await send("Runtime.evaluate", { expression: "document.title" }))
          .result?.result?.value || "";
    }
  }
  if (!title.startsWith("OK")) {
    console.error(`${file}: ${title || "timed out"}`);
    failed++;
    continue;
  }
  const [w, h] = title
    .slice(3)
    .split("x")
    .map((n) => Math.ceil(Number(n)));
  await send("Emulation.setDeviceMetricsOverride", {
    width: w,
    height: h,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(300);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
    captureBeyondViewport: true,
  });
  const out = resolve(file).replace(/\.excalidraw$/, ".png");
  writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  console.log(`${out} ${w}x${h}`);
}
sock.close();
chrome.kill();
process.exit(failed ? 1 : 0);
