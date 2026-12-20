"""Aporia. Pass the local Stable Audio 3 optimized/mlx directory, optionally a take name."""
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
# One-shots on the existing Web Audio effects bus, in cast order.
takes = {
    'key': (2, 'One sharp, delicate ping from tapping a crystal wineglass with a silver key, very clear immediate tink with a beautiful short singing tail, intimate isolated stereo game sound.'),
    'swish': (2, 'One quick swish of a magician’s thin wand past the listener, bright airy whip with a little twinkling dust trailing behind it. A single short isolated fantasy game sound effect.'),
    'spark': (2, 'Single magical energy bolt hitting glass, tight sharp electric snap, punchy hollow thump and small crystalline sparkles, clean action game impact with a short tail, isolated.'),
    'rise': (2, 'A high ethereal glass harmonic swelling quickly out of silence, shimmering reversed chimes sucked in towards the listener, abrupt stop. Clean fantasy game charge sound.'),
    'ray': (2, 'Single laser cannon blast, enormous bright electric crack followed by a fast downward pitch sweep with a sizzling energy tail whipping away into space, cinematic game sound effect.'),
    'ratchet': (2, 'An old heavy brass clock escapement being wound quickly by hand. Several rapid crisp ratchet clicks slowing to a final chunky mechanical lock. Isolated dry studio foley.'),
    'glass': (3, 'One sharp and powerful smash of an enormous glass chandelier exploding into thousands of sparkling tinkling falling fragments in stereo, isolated, instant onset.'),
    'binary': (3, 'Two massive spaceships whoosh past at incredible speed one after another. Thick rushing deep Doppler turbine whine zooming through the stereo field, science fiction sound effect.'),
    'nova': (3, 'One explosive thunderclap with a powerful sub bass thud, sharp attack, bright crackling debris scattering into the distance, wide cinematic stereo game impact.'),
    'choir': (5, 'An unaccompanied ethereal high female choir swells on one sustained open ah chord, majestic haunting harmonies in a vast cathedral, wordless voices only with long natural reverberation.'),
    'well': (4, 'A monstrous subsonic gravitational vortex opens, very deep descending pitch groan and heavy air rushing inward, ominous rumbling space distortion building to total silence. Wide stereo, isolated cinematic sound design.'),
    'blink': (2, 'A single very deep muffled heartbeat in a vast silent void, clear double thump with soft reverb, intimate, isolated, no other sound.'),
    'creation': (4, 'One colossal cinematic science fiction impact at the very start, tearing crack of the universe exploding into a deep resonant bass boom, vast space of long shimmering echoes trailing off.'),
    'dust': (4, 'A cascade of delicate celestial high wind chimes gently tinkling and fading away into silence, huge shimmering reverb, dreamy close stereo fantasy sound effect.'),
}
for i, (key, (length, prompt)) in enumerate(takes.items()):
    path = out / (key + '.wav')
    if (len(sys.argv) > 2 and key not in sys.argv[2:]) or (path.exists() and path.stat().st_size > 1024):
        continue
    print(key, flush=True)
    subprocess.run([root / '.venv/bin/python', '-u', 'scripts/sa3_mlx.py', '--dit', 'medium',
                    '--decoder', 'same-l', '--seconds', str(length), '--steps', '8',
                    '--seed', str(642091 + i), '--prompt', prompt, '--out', path], cwd=root, check=True)
