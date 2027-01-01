import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const outDir = path.join(root, 'work/zephyr-viewer')
const bundlePath = path.join(outDir, 'vfx-bundle.js')

execFileSync(
  path.join(root, 'node_modules/.bin/esbuild'),
  [
    path.join(outDir, 'vfx.mjs'),
    '--bundle',
    '--format=esm',
    '--minify',
    `--outfile=${bundlePath}`,
  ],
  { stdio: 'inherit' },
)

const js = fs.readFileSync(bundlePath, 'utf8').replace(/<\/script/gi, '<\\/script')
const rigB64 = fs.readFileSync(path.join(root, 'public/assets/rig.glb')).toString('base64')
const glassB64 = fs.readFileSync(path.join(root, 'public/assets/zephyr.glb')).toString('base64')
const glassBinB64 = fs.readFileSync(path.join(root, 'public/assets/zephyr.bin')).toString('base64')
const glassWakeB64 = fs.readFileSync(path.join(root, 'public/assets/zephyr.wake.glb')).toString('base64')

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Thiên Kính (Zephyr) • Full VFX Viewer</title>
<style>
  :root { --bg:#09131c; --panel:rgba(9,19,29,.88); --line:#21415c; --accent:#4dd6ff; --gold:#ffd27a; --text:#eaf4fb; --dim:#86a3ba; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html, body { width:100%; height:100%; overflow:hidden; background:var(--bg); color:var(--text); font:12.5px/1.38 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
  #c { width:100%; height:100%; display:block; }
  #side { position:fixed; top:12px; left:12px; bottom:12px; width:256px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:6px; backdrop-filter:blur(10px); }
  #side h1 { font-size:15px; font-weight:700; letter-spacing:.02em; color:#fff; }
  #side .sub { font-size:11px; color:var(--dim); margin-bottom:2px; }
  #moves { overflow-y:auto; flex:0 0 auto; max-height:42%; display:flex; flex-direction:column; gap:3px; padding-right:2px; }
  .grp { font-size:10px; text-transform:uppercase; letter-spacing:.09em; color:var(--gold); margin:8px 0 2px 4px; font-weight:600; }
  .move { display:flex; justify-content:space-between; align-items:center; width:100%; background:#102131; border:1px solid transparent; color:var(--text); border-radius:7px; padding:6px 9px; font-size:11.5px; cursor:pointer; text-align:left; }
  .move em { font-style:normal; color:var(--dim); font-size:10.5px; }
  .move:hover { border-color:#35668c; }
  .move.active { background:#113047; border-color:var(--accent); color:#fff; }
  .move.active em { color:#a6eaff; }
  .sep { height:1px; background:var(--line); margin:4px 0; }
  .sec-head { display:flex; align-items:center; justify-content:space-between; font-size:10px; text-transform:uppercase; letter-spacing:.09em; color:var(--gold); font-weight:600; padding:0 2px; }
  .mini-btns { display:flex; gap:4px; }
  .mini-btns button { background:#132638; border:1px solid var(--line); color:var(--text); border-radius:5px; padding:1px 6px; font-size:10px; cursor:pointer; }
  #opts { display:flex; flex-wrap:wrap; gap:6px 10px; font-size:11px; padding:2px 2px 0; }
  #opts label, .layer-row { display:flex; align-items:center; gap:6px; cursor:pointer; user-select:none; }
  #opts input, .layer-row input { accent-color:var(--accent); }
  #layers { overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:3px; padding-right:2px; }
  .layer-row { justify-content:flex-start; padding:3px 6px; border-radius:6px; background:#0d1c2a; border:1px solid transparent; font-size:11px; }
  .layer-row:hover { border-color:#2c5474; }
  .layer-row span { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .layer-row em { font-style:normal; color:var(--dim); font-size:10px; }
  #top { position:fixed; top:12px; right:12px; display:flex; gap:6px; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:6px; backdrop-filter:blur(10px); }
  #top button, #bar button { background:#132638; border:1px solid var(--line); color:var(--text); border-radius:7px; padding:5px 10px; font-size:12px; cursor:pointer; }
  #top button.active, #bar button.active { background:var(--accent); border-color:var(--accent); color:#05131c; font-weight:700; }
  #bar { position:fixed; left:280px; right:12px; bottom:12px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:10px 14px; backdrop-filter:blur(10px); display:flex; flex-direction:column; gap:8px; }
  .row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  #move-title { font-weight:700; font-size:14px; }
  #move-meta { color:var(--dim); font-size:11.5px; }
  #hit-pill { margin-left:auto; font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; background:#152a3d; color:var(--dim); border:1px solid var(--line); }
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
  <h1>Thiên Kính • Full VFX</h1>
  <div class="sub">Zephyr • Liora • Real Game Pipeline</div>
  <div id="moves"></div>
  <div class="sep"></div>
  <div class="sec-head"><span>Tùy chọn</span></div>
  <div id="opts">
    <label><input id="opt-confirm" type="checkbox" checked> Trúng đòn</label>
    <label><input id="opt-parry" type="checkbox"> Parry (F)</label>
    <label><input id="opt-bloom" type="checkbox" checked> Bloom</label>
    <label><input id="opt-lift" type="checkbox"> Rung máy (E, F, R)</label>
  </div>
  <div class="sep"></div>
  <div class="sec-head">
    <span>Lớp VFX</span>
    <span class="mini-btns">
      <button id="layers-all">All</button>
      <button id="layers-none">Off</button>
    </span>
  </div>
  <div id="layers"></div>
</aside>
<div id="top">
  <button data-cam="front">Front</button>
  <button data-cam="side">Side</button>
  <button data-cam="34" class="active">3/4</button>
  <button data-cam="top">Top</button>
  <button data-cam="close">Close</button>
  <button data-cam="right">Tay phải</button>
  <button data-cam="left">Tay trái</button>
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
<script>
window.__RIG_B64__ = "${rigB64}";
window.__GLASS_B64__ = "${glassB64}";
window.__GLASS_BIN_B64__ = "${glassBinB64}";
window.__GLASS_WAKE_B64__ = "${glassWakeB64}";
</script>
<script type="module">${js}</script>
</body>
</html>
`

const outPath = path.join(outDir, 'Zephyr-VFX-Viewer.html')
fs.writeFileSync(outPath, html)
fs.unlinkSync(bundlePath)
console.log(`Built ${outPath} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`)
