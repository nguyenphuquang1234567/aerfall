"""Stable Audio 3 Medium. Supply the optimized/mlx directory as the only argument."""
from pathlib import Path
import subprocess, sys
runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parent
cues = {
 'vespers':(4,'A single pair of huge raven wings unfurling, close detailed heavy feather rustling, a hushed cathedral ambience, dark fantasy game sound.'),
 'edict':(3,'A single brutal downstroke of a ceremonial sword through a heavy iron harp, bright blade attack deep impact, strings snapping with metallic resonance.'),
 'vow':(8,'A haunting intimate wordless solo soprano humming a quiet bittersweet lullaby, large stone chapel reverb, D minor, no accompaniment.'),
 'apse':(5,'Heavy stone vault opening, deep stone scraping, a deep church bell toll and a long cavernous echo, cinematic foley.'),
 'embrace':(3,'A tight braided silk rope suddenly pulled taut with a fast snapping whip and deep resonant cello string pluck.'),
 'requiem':(12,'Gothic orchestral tragedy in D minor, sorrowful solo cello interrupted by frantic string ostinato and a majestic pipe organ crescendo, massive cathedral acoustics.'),
 'riven':(4,'One catastrophic strike of a gigantic steel sword, splintering porcelain and breaking chains scattering across marble, powerful cinematic bass impact.'),
 'parting':(5,'Two isolated slow falling notes from a delicate antique celesta echoing into silence in an empty church, wistful.'),
}
for i,(name,(seconds,text)) in enumerate(cues.items()):
    target=dest/(name+'.wav')
    if target.is_file() and target.stat().st_size>4096: continue
    print(name,flush=True)
    subprocess.run([runner/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--steps','8','--seed',str(392617+i),'--seconds',str(seconds),'--prompt',text,'--negative-prompt','speech, lyrics, pop drums, EDM, clipping, distorted recording, background noise','--out',target],cwd=runner,check=True)
