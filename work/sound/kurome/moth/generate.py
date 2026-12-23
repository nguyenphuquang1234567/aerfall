"""Run with the Stable Audio 3 optimized/mlx directory as first argument."""
from pathlib import Path
import subprocess
import sys

runner = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
sessions = [
    ('silk', 860410, 3, 'A large silk fan whips open in one motion. Sharp snapping swish, beautiful fine silk rustling after the initial crack, intimate foley.'),
    ('wing', 860411, 4, 'Giant powerful bird wings, two enormous slow heavy flaps passing right overhead. Thick rush of air with a detailed feathered flutter and a deep whoomp.'),
    ('brood', 860412, 4, 'A swarm of moths, a hundred tiny soft powdery paper wings fluttering and beating frantically against a window, intimate rustling ASMR close up.'),
    ('wire', 860413, 3, 'Metallic tension, a taut koto string stretched and plucked once, sharp bright attack, ghostly bending harmonic resonance decays in a silent hall.'),
    ('voice', 860414, 4, 'Single haunting high female ghostly sigh, soft whispered wordless ah drifting slowly up in pitch then vanishing with a cathedral echo.'),
    ('shear', 860415, 3, 'A single razor sharp katana slicing clean through a bamboo pole in the blink of an eye, explosive sharp crack with thin shimmering metal ringing out.'),
    ('chitin', 860416, 3, 'A dry brittle insect shell cracking and splitting open, rice paper tearing quickly, crunchy delicate details.'),
    ('hammer', 860417, 3, 'One thunderous cinematic impact. A giant wooden pestle strikes a hollow floor, huge warm sub bass punch, hard short cracking attack and low room resonance.'),
    ('needle', 860418, 3, 'A shower of sharp steel throwing knives whistling through the air in rapid succession, a flutter of tiny slicing whooshes in stereo.'),
    ('dust', 860419, 4, 'A handful of delicate glass beads scattered across a polished marble floor, cascading small bright tinkles, clear close detailed recording.'),
    ('fall', 860420, 3, 'Fast diving falcon swoops straight past the listener. A cutting shrill whistle accelerates and drops into a massive deep doppler whoosh.'),
]
for name, seed, length, prompt in sessions:
    target = out / (name + '.wav')
    if target.exists() or (sys.argv[2:] and name not in sys.argv[2:]):
        continue
    print(name, seed, flush=True)
    subprocess.run([runner / '.venv/bin/python', '-u', 'scripts/sa3_mlx.py', '--dit', 'medium',
                    '--decoder', 'same-l', '--steps', '8', '--seed', str(seed), '--seconds', str(length),
                    '--prompt', prompt + ' Isolated clean stereo fantasy video game sound effect, quiet background.',
                    '--negative-prompt', 'music, melody, rhythm, drums, speech, talking, lyrics, song, static, clipping',
                    '--out', target], cwd=runner, check=True)
