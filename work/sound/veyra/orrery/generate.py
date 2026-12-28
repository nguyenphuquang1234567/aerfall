"""One-shot stems for Midnight Orrery. Stable Audio 3 Medium, Apple MLX."""
from pathlib import Path
import os
import subprocess

root = Path(os.environ.get('STABLE_AUDIO_MLX',Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'))
out = Path(__file__).resolve().parent / 'source'
out.mkdir(exist_ok=True)
takes = {
    'silk': (3, 'Close foley of two big soft silk sleeves fluttering, sweeping up and stopping, textured airy swishes.'),
    'snap': (2, 'One very clear loud human finger snap with a small room echo trailing away. Crisp attack, quiet room.'),
    'fault': (4, 'A frozen lake suddenly splits open very close. Loud deep ice fracture, cascading sharp glass cracks travel outwards across the ice. Big stereo spread.'),
    'rift': (2, 'A slash tearing a hole in space. A swift rising whoosh cuts through thick glass with an electrical whipping zing and a brittle sparkling hiss.'),
    'train': (4, 'A large antique mechanical clock winding up quickly. Multiple small brass gears and springs whirring and ratcheting faster, sudden hard metal lock. Close precision machinery.'),
    'pawl': (2, 'Heavy ornate brass lock snapping shut with one chunky metallic clack, rapid small rattling clicks. Very dry and close.'),
    'tide': (6, 'Enormous celestial gravitational vortex building, deep sub bass drone and rich hollow airy howling wind, slowly rising. Expansive clean stereo.'),
    'vacuum': (2, 'Powerful reversed swell sucking all air inwards, rising high glassy resonances that stop abruptly with a small click, silence.'),
    'nova': (4, 'One gigantic cosmic implosion. Huge immediate heavy sub bass impact with a clean sharp pressure crack, trailing spacious hollow echoes and rolling deep thunder.'),
    'arc': (2, 'Magical force sweeps rapidly past the listener. Doppler pitch drop with a smooth airy whoosh and silky shimmering tail.'),
    'clash': (3, 'Two huge metal plates slam together once. Very sudden ringing clang, thunderous punch, metal debris dropping.'),
    'stone': (4, 'A massive rock shelf breaks clean off, sharp bass impact and rumbling boulders splitting and scraping, gravel scattering, fades.'),
    'dust': (4, 'Dozens of tiny high glass crystals slowly tumbling on a marble surface with a sparkling clear reverberant tail. Airy, delicate.'),
    'step': (2, 'One elegant pair of high heeled boots landing together on a hard stone floor, crisp close studio foley with a swish of cloth.'),
}
for i,(name,(sec,prompt)) in enumerate(takes.items()):
    dest = out / (name + '.wav')
    if dest.exists() and dest.stat().st_size > 1024:
        continue
    print(name,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l',
                    '--seconds',str(sec),'--steps','10','--seed',str(482160+i),
                    '--prompt','Isolated cinematic fantasy game sound effect, clean stereo. '+prompt,
                    '--negative-prompt','music, melodies, singing, voices, speech, dialogue, drums, band, audience, distortion, clipping',
                    '--out',dest],cwd=root,check=True)
