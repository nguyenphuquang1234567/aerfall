#!/bin/sh
set -eu
dir=work/record/athy/video
VIDEO=video node qa/athy/play.mjs
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 5 -preset veryfast -crf 17 -maxrate 9000k -bufsize 14M -c:a aac -b:a 192k -movflags +faststart -shortest Aerfall-Athanasia.mp4
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='work/record/athy/video/'
const {log,cues}=JSON.parse(readFileSync(dir+'report.json'))
const offset=Number(readFileSync(dir+'offset.txt','utf8'))
function clip(file, from, duration) {
  execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(from),'-i','Aerfall-Athanasia.mp4','-t',String(duration),'-c:v','libx264','-threads','5','-crf','17','-preset','veryfast','-c:a','aac','-b:a','192k','-movflags','+faststart','Aerfall-Athanasia-'+file+'.mp4'])
}
const ending=cues.findLast(c=>c[2]==='at_depart')
if(!ending)throw Error('Missing victory cue')
clip('Defeat',ending[3]-offset-2.8,8.6)
for(const [id,file]of [['foil','Gambit'],['palace','Palace'],['verdict','Execution']]){
 const j=log.findIndex(x=>x[1]===id)
 if(j<0)throw Error('Missing '+id)
 clip(file,log[j][0]-offset-.47,log[j+1][0]-log[j][0]+1.02)
}
JS
