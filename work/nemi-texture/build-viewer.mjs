import {build} from 'esbuild'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname)
const js=(await build({absWorkingDir:process.cwd(),entryPoints:['viewer.mjs'],bundle:true,minify:true,write:false})).outputFiles[0].text
const data=['../../public/assets/nemi.glb','result/Nemi.glb'].map((f,i)=>'<script type="application/octet-stream" id="model'+i+'">'+fs.readFileSync(f).toString('base64')+'</script>').join('')
fs.writeFileSync('Nemi-3D.html',`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nemi · 3D</title><style>
body{margin:0;background:radial-gradient(ellipse at 50% 43%,#888fa6,#42475e 56%,#1a1d30);color:white;font:14px system-ui;overflow:hidden}
canvas{display:block;cursor:grab}canvas:active{cursor:grabbing}
header,footer{position:fixed;left:0;width:100%;text-align:center;pointer-events:none}
header{top:3%;font-weight:650;letter-spacing:3px}footer{bottom:3%;line-height:2}
button{pointer-events:auto;background:#181b32db;border:1px solid #ffffff44;color:white;border-radius:24px;padding:10px 15px;font:inherit;cursor:pointer;margin:2px}
button:hover,#swap{background:#ffdb9e;color:#231e34}
@media(max-width:560px){button{padding:8px;font-size:12px}footer{font-size:11px}}
</style><body><header id="label">Đang tải Nemi…</header><footer>Kéo để xoay · Cuộn để zoom · Kéo chuột phải để di chuyển<br><button id="face">Cận mặt</button><button id="head">Đầu</button><button id="nape">Gáy</button><button id="body">Toàn thân</button><button id="spin">Tự xoay</button><button id="swap" disabled>Xem bản gốc</button></footer>${data}<script>${js.replaceAll('</script','<\\/script')}</script></body></html>`)
