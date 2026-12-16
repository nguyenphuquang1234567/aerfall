"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'wick': (2,'A struck match ignites with a very sharp scratch and a surprisingly large soft flame whoosh followed by intimate fire crackles, dry close recording.'),
 'widow': (5,'Eerie sustained female choir singing a breathy open vowel in a vast cathedral, rising slowly in a haunting minor chord and fading away, distant dark fantasy atmosphere, stereo.'),
 'silver': (3,'A large glass mirror shattering in slow motion into a thousand tiny shimmering shards, sudden glass impact and tinkling high chimes, stereo fantasy foley.'),
 'pyre': (5,'Intense rolling roaring inferno with close detailed wood and coal snapping, flames gusting from side to side, cinematic stereo, continuous fire.'),
 'inhale': (2,'Very ominous reversed ghostly vacuum wind sucking all the sound away into silence, swelling backwards whoosh, stereo cinematic sound design.'),
 'toll': (4,'One very deep iron cathedral funeral bell toll, resonant heavy attack with a long clear metallic decay reverberating far away, ominous single sound isolated.'),
 'tear': (2,'Tensioned thick rope snapping with a sharp whipping crack and whipping air rush, close cinematic stereo sound effect, single impact.'),
 'douse': (3,'Flames suddenly extinguished in a big blast of pressurised steam, hissing and sizzling with a metallic shimmer fading to silence, close stereo sound.'),
 'verdict': (4,'One gigantic sub bass impact as a volcano suddenly erupts, heavy sharp transient followed by a deep rumbling rolling thunder and a distant wind tail, wide stereo fantasy sound design.'),
 'glassnote': (2,'A single crystalline magical heavenly high glass harp note with a resonant tail, soft choir of harmonics rising, detailed stereo fantasy sound.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(803641+i),
        '--prompt',prompt,'--negative-prompt','rhythmic music, speech, words, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
