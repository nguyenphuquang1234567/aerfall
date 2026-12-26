"""Stable Audio 3 Medium, local Apple Silicon runner. One isolated SFX per cue."""
from pathlib import Path
import subprocess,sys

root=Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out=Path(__file__).resolve().parent/'source'
cues={
    'wyrm':(4,'A gigantic ancient ice dragon opens its jaws, one terrifying breathy reptilian roar, deep raspy growl swelling into a high piercing animal shriek, lingering in a frozen cavern.'),
    'breach':(3,'A monster bursts through thick lake ice, sudden massive blunt crack at the start, explosive upward geyser of water, cascading ice fragments and heavy splashing.'),
    'dive':(2,'A gigantic dragon swoops down past the microphone, deep roaring doppler wind pass with a sharp icy hiss, very fast attack and fading low tail.'),
    'undertow':(4,'Underwater epic rumble, something enormous is passing just underneath a lake, eerie deep bass moan and underwater rushing crackling bubbles.'),
    'riven':(3,'A great frozen glacier ripping itself apart. Abrupt violent tearing thunderclap, cracking and popping followed by cascading powder snow.'),
    'root':(4,'Enormous ancient tree twisting and growing out of the ground, very deep straining creaking timber and ice breaking apart, enveloping.'),
    'bough':(3,'Millions of tiny frozen blossoms opening in quick succession. Delicate brittle crystalline rustling tinkling glass branches swaying in a frozen wind.'),
    'unsheathe':(2,'One long ceremonial sword being unsheathed. A very clean bright sharp metallic shimmer with a detailed steely scrape blooming into long cold reverb.'),
    'verdict':(3,'A colossal sword stabs into ice. Sharp steel stab and explosive thud at the start, bright metallic ringing and brittle debris falling away.'),
    'petalfall':(3,'Sweeping gust of a blizzard with a thousand tiny fluttering leaves rushing past the listener, fast papery flutter with high airy tinkle.'),
    'requiem':(4,'Colossal explosive metallic impact exactly at the start, heavy sub bass punch and the sound of a frozen forest breaking into a million tiny glass pieces falling down like rain.'),
}
out.mkdir(exist_ok=True)
for i,(name,(sec,p)) in enumerate(cues.items()):
    if sys.argv[1:] and name not in sys.argv[1:]:continue
    file=out/(name+'.wav')
    if file.exists() and file.stat().st_size>1024:continue
    print(name,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(sec),'--steps','8','--seed',str(273411+i),'--prompt','Isolated cinematic fantasy video game sound effect, stereo. '+p,'--negative-prompt','speech, song, music, drums, vocals, melody, singing, distortion, clipping','--out',file],cwd=root,check=True)
