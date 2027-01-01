import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const outDir = path.join(root, 'work/icequeen-viewer')
const bundlePath = path.join(outDir, 'bundle.js')

execFileSync(
  path.join(root, 'node_modules/.bin/esbuild'),
  [
    path.join(outDir, 'viewer.mjs'),
    '--bundle',
    '--format=esm',
    '--loader:.bin=dataurl',
    '--minify',
    `--outfile=${bundlePath}`,
  ],
  { stdio: 'inherit' },
)

const js = fs.readFileSync(bundlePath, 'utf8').replace(/<\/script/gi, '<\\/script')
const iqB64 = fs.readFileSync(path.join(root, 'public/assets/icequeen.glb')).toString('base64')
const polarB64 = fs.readFileSync(path.join(root, 'public/assets/ice-polar.glb')).toString('base64')

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Ice Queen • Anim & VFX Viewer</title>
<style>
  :root { --bg:#0c121b; --panel:rgba(13,21,34,.88); --line:#273b59; --accent:#7cd4ff; --gold:#ffd37a; --text:#e8f1fb; --dim:#8ca2bf; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html, body { width:100%; height:100%; overflow:hidden; background:var(--bg); color:var(--text); font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  #c { width:100%; height:100%; display:block; }
  #side { position:fixed; top:12px; left:12px; bottom:12px; width:246px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:12px; display:flex; flex-direction:column; backdrop-filter:blur(10px); }
  #side h1 { font-size:15px; font-weight:700; letter-spacing:.02em; margin-bottom:2px; color:#fff; }
  #side .sub { font-size:11px; color:var(--dim); margin-bottom:10px; }
  #moves { overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:4px; padding-right:2px; }
  .grp { font-size:10px; text-transform:uppercase; letter-spacing:.09em; color:var(--accent); margin:10px 0 3px 4px; font-weight:600; }
  .move { display:flex; justify-content:space-between; align-items:center; width:100%; background:#142033; border:1px solid transparent; color:var(--text); border-radius:8px; padding:7px 9px; font-size:12px; cursor:pointer; text-align:left; }
  .move em { font-style:normal; color:var(--dim); font-size:11px; }
  .move:hover { border-color:#3a567d; }
  .move.active { background:#18304d; border-color:var(--accent); color:#fff; }
  .move.active em { color:var(--accent); }
  #top { position:fixed; top:12px; right:12px; display:flex; gap:6px; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:6px; backdrop-filter:blur(10px); }
  #top button, #bar button { background:#17263d; border:1px solid var(--line); color:var(--text); border-radius:7px; padding:5px 10px; font-size:12px; cursor:pointer; }
  #top button.active, #bar button.active { background:var(--accent); border-color:var(--accent); color:#0b1320; font-weight:700; }
  #bar { position:fixed; left:270px; right:12px; bottom:12px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:10px 14px; backdrop-filter:blur(10px); display:flex; flex-direction:column; gap:8px; }
  .row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  #move-title { font-weight:700; font-size:14px; }
  #move-meta { color:var(--dim); font-size:11.5px; }
  #hit-pill { margin-left:auto; font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; background:#19283f; color:var(--dim); border:1px solid var(--line); }
  #hit-pill.on { background:#ff4a5a; color:#fff; border-color:#ff4a5a; }
  .timeline { position:relative; flex:1; min-width:180px; display:flex; align-items:center; }
  #scrub { width:100%; accent-color:var(--accent); cursor:pointer; }
  #markers { position:absolute; left:0; right:0; top:0; bottom:0; pointer-events:none; }
  .marker { position:absolute; top:2px; width:4px; height:calc(100% - 4px); background:#ff5a6b; border-radius:2px; transform:translateX(-2px); opacity:.9; }
  #time-read { font-variant-numeric:tabular-nums; color:var(--accent); font-size:12px; min-width:130px; text-align:right; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<aside id="side">
  <h1>Ice Queen</h1>
  <div class="sub"><span id="joint-count">…</span> Bones • 4 Spells + 2 Ults + Hard • Real VFX</div>
  <div id="moves"></div>
</aside>
<div id="top">
  <button data-cam="front">Front</button>
  <button data-cam="side">Side</button>
  <button data-cam="back">Back</button>
  <button data-cam="34" class="active">3/4</button>
  <button data-cam="top">Top</button>
  <button data-cam="close">Close</button>
  <button data-cam="wide">Wide</button>
  <button id="vfx" class="active">VFX</button>
  <button id="lake" class="active">Hồ băng</button>
  <button id="bones">Xương</button>
</div>
<div id="bar">
  <div class="row">
    <span id="move-title">—</span>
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
<script>window.__IQ_B64__ = "${iqB64}"; window.__POLAR_B64__ = "${polarB64}";</script>
<script type="module">${js}</script>
</body>
</html>
`

const outPath = path.join(outDir, 'IceQueen-Anim-Viewer.html')
fs.writeFileSync(outPath, html)
fs.unlinkSync(bundlePath)
console.log(`Built ${outPath} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`)
