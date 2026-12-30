import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const outDir = path.join(root, 'work/undertow-viewer')
const bundlePath = path.join(outDir, 'bundle.js')

execFileSync(
  path.join(root, 'node_modules/.bin/esbuild'),
  [
    path.join(outDir, 'viewer.mjs'),
    '--bundle',
    '--format=esm',
    '--minify',
    `--outfile=${bundlePath}`,
  ],
  { stdio: 'inherit' },
)

const js = fs.readFileSync(bundlePath, 'utf8').replace(/<\/script/gi, '<\\/script')
const rigB64 = fs.readFileSync(path.join(root, 'public/assets/rig.glb')).toString('base64')
const tideB64 = fs.readFileSync(path.join(root, 'public/assets/undertow.glb')).toString('base64')
const tideBinB64 = fs.readFileSync(path.join(root, 'public/assets/undertow.bin')).toString('base64')

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Hải Táng (Undertow) • Anim Viewer</title>
<style>
  :root { --bg:#0b0f1a; --panel:rgba(13,18,32,.88); --line:#283352; --accent:#9f6cff; --gold:#f0c47a; --text:#eef1f8; --dim:#8e9ab8; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html, body { width:100%; height:100%; overflow:hidden; background:var(--bg); color:var(--text); font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  #c { width:100%; height:100%; display:block; }
  #side { position:fixed; top:12px; left:12px; bottom:12px; width:240px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:12px; display:flex; flex-direction:column; backdrop-filter:blur(10px); }
  #side h1 { font-size:15px; font-weight:700; letter-spacing:.02em; margin-bottom:2px; color:#fff; }
  #side .sub { font-size:11px; color:var(--dim); margin-bottom:10px; }
  #moves { overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:4px; padding-right:2px; }
  .grp { font-size:10px; text-transform:uppercase; letter-spacing:.09em; color:var(--gold); margin:10px 0 3px 4px; font-weight:600; }
  .move { display:flex; justify-content:space-between; align-items:center; width:100%; background:#141b2d; border:1px solid transparent; color:var(--text); border-radius:8px; padding:7px 9px; font-size:12px; cursor:pointer; text-align:left; }
  .move em { font-style:normal; color:var(--dim); font-size:11px; }
  .move:hover { border-color:#44527a; }
  .move.active { background:#23183a; border-color:var(--accent); color:#fff; }
  .move.active em { color:#d2bcff; }
  #top { position:fixed; top:12px; right:12px; display:flex; gap:6px; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:6px; backdrop-filter:blur(10px); }
  #top button, #bar button { background:#182138; border:1px solid var(--line); color:var(--text); border-radius:7px; padding:5px 10px; font-size:12px; cursor:pointer; }
  #top button.active, #bar button.active { background:var(--accent); border-color:var(--accent); color:#0d0917; font-weight:700; }
  #bar { position:fixed; left:264px; right:12px; bottom:12px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:10px 14px; backdrop-filter:blur(10px); display:flex; flex-direction:column; gap:8px; }
  .row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  #sources { display:inline-flex; gap:4px; }
  #sources[hidden] { display:none; }
  #sources button.active { background:#f0c47a; border-color:#f0c47a; }
  #move-title { font-weight:700; font-size:14px; }
  #move-meta { color:var(--dim); font-size:11.5px; }
  #hit-pill { margin-left:auto; font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; background:#1a2238; color:var(--dim); border:1px solid var(--line); }
  #hit-pill.on { background:#ff4a6a; color:#fff; border-color:#ff4a6a; }
  .timeline { position:relative; flex:1; min-width:180px; display:flex; align-items:center; }
  #scrub { width:100%; accent-color:var(--accent); cursor:pointer; }
  #markers { position:absolute; left:0; right:0; top:0; bottom:0; pointer-events:none; }
  .marker { position:absolute; top:2px; width:4px; height:calc(100% - 4px); background:#ff5a76; border-radius:2px; transform:translateX(-2px); opacity:.9; }
  #time-read { font-variant-numeric:tabular-nums; color:var(--gold); font-size:12px; min-width:140px; text-align:right; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<aside id="side">
  <h1>Hải Táng</h1>
  <div class="sub">Undertow • Liora • No-FX Anim</div>
  <div id="moves"></div>
</aside>
<div id="top">
  <button data-cam="front">Front</button>
  <button data-cam="rear">Sau lưng</button>
  <button data-cam="side">Side</button>
  <button data-cam="fixed">Cố định</button>
  <button data-cam="34" class="active">3/4</button>
  <button data-cam="top">Top</button>
  <button data-cam="close">Close</button>
  <button data-cam="right">Tay phải</button>
  <button data-cam="left">Tay trái</button>
</div>
<div id="bar">
  <div class="row">
    <span id="move-title">—</span>
    <div id="sources" hidden role="group" aria-label="Dáng chạy">
      <button data-source="rig" title="Run • rig.glb">Chạy mẫu</button>
      <button data-source="kit">Hải Táng</button>
    </div>
    <span id="move-meta"></span>
    <span id="hit-pill">—</span>
  </div>
  <div class="row">
    <button id="prev">‹</button>
    <button id="play">⏸ Pause</button>
    <button id="next">›</button>
    <div class="timeline">
      <div id="markers"></div>
      <input id="scrub" type="range" min="0" max="1" step="0.005" value="0">
    </div>
    <span id="time-read">0.00 / 0.00s</span>
  </div>
  <div class="row">
    <span style="color:var(--dim);font-size:11px;">Speed:</span>
    <button data-speed="0.25">0.25×</button>
    <button data-speed="0.5">0.5×</button>
    <button data-speed="1" class="active">1×</button>
    <button data-speed="1.5">1.5×</button>
    <button data-speed="2">2×</button>
    <span style="margin-left:auto;color:var(--dim);font-size:11px;">Space: Play/Pause · ←/→: Step · Drag: Orbit</span>
  </div>
</div>
<script>
window.__RIG_B64__ = "${rigB64}";
window.__TIDE_B64__ = "${tideB64}";
window.__TIDE_BIN_B64__ = "${tideBinB64}";
</script>
<script type="module">${js}</script>
</body>
</html>
`

const outPath = path.join(outDir, 'Undertow-Anim-Viewer.html')
fs.writeFileSync(outPath, html)
fs.unlinkSync(bundlePath)
console.log(`Built ${outPath} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`)
