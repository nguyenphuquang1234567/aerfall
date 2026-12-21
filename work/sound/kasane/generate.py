"""One-shot sources for Kasane. Pass the Stable Audio 3 optimized/mlx folder."""
from pathlib import Path
import subprocess
import sys

out = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
takes = {
    'ivory': (2, 'Single split-second whip of a thin steel sabre cutting past your ear. Sharp high clean whistle slicing the air with a tiny metallic zip at the end. Dry close studio foley.'),
    'red': (2, 'Low and fast knife swing with a crisp tearing sound. One very short gritty swish through taut silk fabric from left to right, close and dry martial arts foley.'),
    'bite': (2, 'A short sharp thwack of a heavy knife chopping into a bamboo pole once. Woody cracking transient, solid bass hit and brief metallic ring. Clean isolated game impact.'),
    'reed': (2, 'One lightning fast arrow whizzing past, sharp rush of dry reeds whipping in a sudden gust of wind, bright rising hiss to a short swooping whistle. Stereo fantasy sound effect.'),
    'pluck': (2, 'One emphatic pluck of a Japanese shamisen string with a hard plectrum, dry percussive wooden snap followed by a clear bending twang. Isolated studio recording.'),
    'fold': (2, 'Quick series of sharp wooden clacks, a large bamboo folding fan snapping open in an instant by the microphone, with a brisk fluttering paper rustle. Clean isolated stereo foley.'),
    'hinge': (2, 'A single pair of traditional Japanese wooden hyoshigi clappers striking together loudly, very clear hollow high pitched wooden clack with a short echo. Isolated sound effect.'),
    'shear': (2, 'One single huge sharp metallic slicing snip from a heavy pair of steel tailor scissors snapping shut, blades scrape then lock with a tight resonant heavy clunk. Isolated sound effect.'),
    'tear': (2, 'A long single clean fast rip of a large sheet of thick parchment paper ripped in two, crisp highly detailed stereo close up foley.'),
    'breath': (4, 'Haunting high Japanese shakuhachi bamboo flute. One slow airy expressive pitch bend upward, with a breathy attack rising to a piercing note then fading into reverberation. Solo, unaccompanied.'),
    'wings': (3, 'Powerful white crane taking flight, big beating bird wings close to microphone, rhythmic flutter of feathers beating against the air. Isolated stereo nature recording.'),
    'drum': (3, 'One tremendous low Japanese taiko drum struck hard with a heavy mallet. Single powerful transient, huge deep bass resonance in a large theatre fading to silence, isolated.'),
    'part': (4, 'A single epic cinematic impact, massive sharp thunderclap of splitting rock then a huge sub bass boom and vast airy echo, shards raining down into silence. Stereo fantasy game sound design.'),
    'gold': (3, 'Single clear struck bronze temple singing bowl, pure bright lasting harmonic tone ringing away into a peaceful long tail. Isolated studio audio.'),
}
for i,(name,(seconds,text)) in enumerate(takes.items()):
    path = out / (name+'.wav')
    if path.exists() or (len(sys.argv)>2 and name not in sys.argv[2:]):
        continue
    print(name, flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
                    '--decoder','same-l','--seconds',str(seconds),'--steps','8','--seed',str(812513+i),
                    '--prompt',text,'--negative-prompt','speech, singing, voice, background music, loop, clipping, noise floor',
                    '--out',path],cwd=root,check=True)
