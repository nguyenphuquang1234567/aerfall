"""Render isolated material for the two ice attacks with Stable Audio 3 Medium on MLX."""
from pathlib import Path
import subprocess,sys
root=Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out=Path(__file__).resolve().parent/'source'
cues={
    'clasp': (3,'One thunderous colossal clap, two enormous slabs of solid glacier ice colliding. Sudden weighty low boom and high snapping ice fracture in the same instant, cascading bright ice chips, short cavern tail.'),
    'fingers': (3,'Massive hand of glacier ice forming from the frozen lake. Deep rising groan, multiple crisp frost cracks twisting together. Slow accelerating buildup.'),
    'inward':(2,'Huge air displacement, sudden deep fast heavy stereo whoosh, like a gigantic door swinging shut past the listener through a blizzard.'),
    'splinter':(2,'Bright detailed stereo cascade of glassy ice fragments bouncing, shattering and scattering over a hard frozen lake. Delicate crystalline crackles, quickly fading.'),
    'snowseal':(3,'An intricate magic snowflake growing in the air. A rising icy breath bursts into hundreds of delicate sparkling glass crystal sounds, a short luminous hiss.'),
    'salvo':(2,'Sudden fast volley of many razor sharp icicles darting through the air simultaneously. High speed whipping airy flybys like a swarm of arrows whizzing past the microphone.'),
    'hail':(2,'Rapid barrage of hard heavy hailstones hammering onto frozen stone, many closely clustered sharp ticks with a gritty crunchy attack. Short dry cracking impacts.'),
    'impale': (2,'A giant icicle spear slams into solid ice and bursts, a single deep piercing thwack and gritty glassy splintering crack, lingering hiss.'),
    'squall':(4,'Howling arctic wind rising into a great arc, gusts swirling overhead then dissipating. Wide atmospheric frosty stereo whoosh.'),
}
out.mkdir(exist_ok=True)
for i,(name,(sec,p)) in enumerate(cues.items()):
    if sys.argv[1:] and name not in sys.argv[1:]:continue
    file=out/(name+'.wav')
    if file.exists() and file.stat().st_size>1024:continue
    print(name,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(sec),'--steps','8','--seed',str(583727+i),'--prompt','Isolated cinematic fantasy video game sound effect, clean stereo. '+p,'--negative-prompt','speech, song, music, drums, vocals, melody, singing, distortion, clipping, audience, applause','--out',file],cwd=root,check=True)
