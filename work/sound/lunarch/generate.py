"""Stable Audio 3 Medium. Pass a local optimized/mlx directory and optionally take names."""
import sys
from pathlib import Path
from subprocess import run

runner = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parents[2] / 'record/lunarch/source'
dest.mkdir(parents=True, exist_ok=True)
takes = {
    'clutch': (2,'Heavy steel spring catch opening, two very fast clicks then sliding blades with a hard stop, close detailed mechanical foley.'),
    'latch': (2,'Sharp precise metal on metal click, the spring-loaded bolt of a heavy steel lock snaps firmly into place once with a hollow bright ringing tail.'),
    'bearing': (3,'Steel circular saw wheel spins rapidly on precision bearings and coasts to a stop with a fluttering metallic whir, close isolated recording.'),
    'throw': (2,'A giant knife thrown through the air, one sharp rising swish to a fast receding metallic flutter. Stereo fantasy game foley.'),
    'return': (2,'Spinning metal boomerang whistling towards camera at extreme speed. Fast doppler pass and sudden stop, stereo foley.'),
    'silk': (2,'One lightning fast high pitched sabre swing cuts the air with a sharp hiss and thin metallic ring. Clean solitary close up foley.'),
    'edge': (2,'One powerful steel scimitar slash ripping through thick dry canvas, low textured swish and sharp metallic attack. Close studio sound.'),
    'carve': (2,'Short sharp crack of a heavy blade chopping through a bundle of reeds, single deep thwack and clank, dry close up.'),
    'launch': (3,'Rocket sled accelerating in a burst of compressed air, sudden low punch followed by rapidly fading airy streak, wide stereo.'),
    'gust': (5,'High altitude glider flying in strong wind, soft rushing air around a metal wing and low buffeting, clear continuous stereo wind.'),
    'tension': (4,'Massive steel suspension bridge cable slowly bending under enormous tension, creaky and low resonating metallic groan fading to silence, cinematic foley.'),
    'drop': (3,'Massive object falling out of the sky. Frightening building rush of air, rising thunderous bass pressure, increasing rapidly, no impact.'),
    'rift': (4,'A single catastrophic earthquake splitting a stone courtyard apart, sharp thunder crack instantly followed by a tremendous low sub bass impact and a vast echo.'),
    'grit': (4,'Scattered chunks of broken stone clattering as they fall onto a marble floor gradually growing quieter. Close stereo isolated sound.'),
    'silver': (3,'A single sharp metallic sword clang like a silver tuning fork struck hard, distinct overtone slowly decays into quiet airy space.'),
}
for index,(name,(seconds,prompt)) in enumerate(takes.items()):
    path = dest / (name+'.wav')
    if path.exists() or (len(sys.argv)>2 and name not in sys.argv[2:]):
        continue
    print(name, flush=True)
    run([runner/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--steps','8',
         '--seconds',str(seconds),'--seed',str(741682+index),'--prompt',prompt,'--negative-prompt',
         'music, voices, speech, singing, drums, clipping, digital glitch, noise floor','--out',path], cwd=runner,check=True)
