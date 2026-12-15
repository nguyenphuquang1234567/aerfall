"""Stable Audio 3 Medium source takes for Nemi."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
    'library': (9,'Peaceful nighttime open-air mountain library in the clouds, soft warm breeze, distant faint wind chimes, gentle book pages rustling. Ambient room tone steady stereo loop without music.'),
    'open': (3,'Large leather bound storybook suddenly springs open, substantial soft thump and fanning flutter parchment pages close up, stereo foley.'),
    'turn': (2,'Short quick single parchment page turn, crisp swish and snap, isolated.'),
    'hop': (2,'One adorable magical rubbery plucked pizzicato string boing, springy airy short hop upwards, soft toy sound.'),
    'stamp': (2,'Big hollow wooden stamp strikes parchment once with a bassy thunk and crisp snap, playful punch.'),
    'quill': (2,'Single long scratch of a wet fountain pen streaking fast across thick paper in a swoosh, studio foley.'),
    'splash': (2,'Wet snapping whip and dense ink splatter, punchy sharp impact followed by tiny drips, stereo fantasy game effect.'),
    'unfold': (2,'Sharp linen cloth ripping then opening with a single quick paper fan clack, detailed high frequency foley.'),
    'slam': (2,'A huge hardback book slams shut, loud papery clap and deep hollow wooden boom, a single impact in a hall.'),
    'crank': (2,'Small toy clockwork mechanism quickly winds up, ascending sequence of tiny wooden clicks, short isolated.'),
    'tower': (3,'Wooden building blocks bursting up from stone, heavy rumbling percussive hit with small pieces clattering down, spatial stereo fantasy impact.'),
    'song': (5,'Hauntingly beautiful enormous whale singing a single long rising call in an underwater cathedral, echoing rich resonant fantasy animal voice.'),
    'surf': (4,'Huge ocean wave breaks suddenly, bright crash into deep rolling surge, air bubbles, dimensional stereo.'),
    'surge': (3,'Giant underwater creature suddenly zooms past from left to right with deep doppler pressure and flowing rushing water.'),
    'ward': (2,'Single sparkling upward glissando of magical crystal celesta, sweet bright short success sound effect.'),
    'pagefall': (5,'Whirlwind of hundreds of book pages swirling around, builds to a thunderous magical suction, bass crescendo and clean hard stop.'),
    'nova': (4,'Thunderous giant magic impact, a cannonous sub bass crack followed by a delicate stereo shower of glassy star chimes trailing in a vast space.'),
    'bell': (3,'A single resonant tuned music box bell with a gentle attack and long warm overtones, magical and wistful.'),
    'shimmer': (3,'Shimmering stardust magical twinkles and short harp trill cascading down, airy glittery stereo.'),
    'glide': (2,'Fast graceful wind whoosh with airy cloth flapping, short flying motion, close stereo.'),
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(546301+i),
        '--prompt',prompt,'--out',path],cwd=root,check=True)
