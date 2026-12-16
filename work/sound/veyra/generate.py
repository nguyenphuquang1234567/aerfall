"""Stable Audio 3 Medium, isolated layers for the palace of night."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'mirror':(2,'A delicate high resonant singing wine glass chiming twice like a magic spell, pristine shimmering short tail, isolated stereo.'),
 'shard':(2,'Close explosive crystal glass shattering into a cascade of sharp tinkling shards on a marble floor. Single impact.'),
 'flutter':(2,'Flock of bats beating their wings loudly in a flurry, leathery wings fluttering very fast past the microphone. Stereo.'),
 'shriek':(2,'High fierce chittering squeal of a magical flying creature streaking by with a long rushing swoosh. Action sound effect.'),
 'thread':(2,'Taut metal wire pulled tighter and tighter with a high rising whine, short tense magical build up.'),
 'sever':(2,'A single razor sharp rapid crack of a whip with a slicing metallic hiss and a pronounced stereo echo.'),
 'bone':(2,'Dry rattling cracking bones and a low rumbling snarl from a huge creature in a cave, close foley.'),
 'bite':(2,'Monstrous jaws snapping shut violently, a short growl then bones crunching with a bassy smack, a single heavy impact.'),
 'cave':(4,'Deep resonant ghostly cavern wind breathing a dissonant chord with fluttering returning echoes, ominous crescendo.'),
 'wings':(3,'One enormous leathery dragon wing flapping through the air overhead, very powerful down stroke and buffeting wind blast. Massive stereo whoosh.'),
 'crash':(3,'Gigantic avalanche of marble crashing, one booming heavy stone impact with debris scattering and distant echoes.'),
 'gaze':(4,'Hypnotic eerie alien spell charging. Rising airy ethereal voices with resonant crystal harmonics, slowly swelling to a climax.'),
 'draw':(2,'Intense reverse vacuum sucking all air into a point, fast crescendo cut short at maximum intensity.'),
 'doom':(4,'Single apocalyptic cinematic implosion, violent sharp initial crack followed by an incredibly huge sustained rolling sub bass thunderclap.'),
 'dust':(3,'Delicate glass wind chimes sparkling and fading with a silky airy breeze, shimmering stereo details.'),
 'veil':(2,'A swirl of silk whipping past the ears, stereo silky swish fading away in magical whispers.'),
 'toll':(4,'Very deep bronze funeral bell tolling once with an unusually rich long haunting reverberation through a vast hall.'),
 'palace':(10,'Very soft steady gothic night wind ambience in a large empty stone castle, mysterious low whistling soft draft drifting through high windows, seamless quiet background.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(196593+i),
        '--prompt',prompt,'--negative-prompt','music, speech, singing, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
