"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'quicksilver':(2,'Dark magical mercury bubbling in a stone well, very clear liquid rising slurps and bright drips echoing in stereo, close splashy magic sound effect.'),
 'heel':(2,'Fast ghost footsteps on thin ice, crisp staccato glass rattles and cracks resounding in a cave.'),
 'splinter':(2,'Ice crystals violently thrusting out of the ground, sudden bright shattering impact with brittle snaps in rapid succession.'),
 'root':(2,'Huge twisted gnarly tree violently ripping apart with a deep bass thump, loud sharp dry wood splintering and cracking.'),
 'ascend':(4,'Enormous ancient stone gates opening, ominous deep resonant grinding and trembling slowly building to a crescendo, cavernous echoes.'),
 'royal':(4,'Haunting high spectral female choir chord floats slowly into a huge cathedral, magical translucent angelic breath, isolated vocal pad.'),
 'pearl':(2,'Single bright celestial harp glissando going upwards, pure resonant crystalline droplets with ringing tail, magical healing game sound effect.'),
 'unseal':(2,'Huge heavy brass door latch unbolts with a resonant metallic clank and clockwork springs spinning.'),
 'kneel':(4,'Massive heavy metal crown slams into stone with a powerful low frequency explosive impact and long resonant metallic decay, cinematic stereo.'),
 'rubble':(3,'Mighty marble columns collapsing instantly onto stone, large debris crumbling and smaller rocks bouncing away, cavern stereo reverb.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(299274+i),
        '--prompt',prompt,'--negative-prompt','music, speech, singing, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
