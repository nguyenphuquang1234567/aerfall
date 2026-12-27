"""Isolated stereo effects for Veyra's Dark Flame. Stable Audio 3 Medium on MLX."""
from pathlib import Path
import subprocess

root = Path.home() / 'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out = Path(__file__).resolve().parent / 'source'
out.mkdir(exist_ok=True)
effects = {
    'draft': (4, 'Wind gathering on a high rooftop. Low distant rushing air becomes a sharp, fast upward swirling gust with fluttering heavy silken cloth.'),
    'filaments': (4, 'Magical energy gathering, dozens of tiny sparkling crystal shards swirling upwards around the listener. Brittle high pitched glass tinkling with sparkling electrical crackle and a widening resonant airy tail.'),
    'zenith': (5, 'An enormous charged plasma vortex winding up, rapidly ascending in pitch, eerie resonant metallic howl growing brighter with intense static sparks and a deep accelerating rumble. Abrupt vacuum stop.'),
    'iris': (2, 'An intense magical power-up. Sharp reversed sucking hiss into one crisp searing high frequency metallic glass snap. Clean dry transient followed by silence.'),
    'rupture': (4, 'Single gigantic magical thunderclap splits the heavens, explosive attack, deep tight bass drop, electrical thunder rattling and a long falling tail over the rooftops.'),
    'lance': (2, 'A fast violent streak of superheated plasma tearing downwards through the air, searing laser whip then sharp electrical crack and sizzling hiss tail. Extremely fast attack.'),
    'masonry': (3, 'Single brutal explosive impact on a stone wall at close range. Punchy mid bass hit followed by detailed breaking rock and loose shards scattering. Immediate onset.'),
    'fracture': (3, 'Roaring blast of fire detonating in a stone courtyard. Hard sharp crack then huge low crunch of masonry pushed outwards and a decaying fizz of hot coals.'),
    'remains': (5, 'An enormous building collapsing. Deep rolling thunder of tumbling stone and wood, fire crackling with smaller rocks and gravel bouncing in the foreground. Wide stereo, decays to silence.'),
    'cinder': (4, 'Airborne burning embers. Close detailed crisp fire crackling in a gust of whistling wind blowing through a ruined stone tower, fading away.'),
    'avalanche': (8, 'Continuous immense deep rumble of a whole castle crumbling in the distance. Rolling low thunder and a torrent of heavy rocks cascading, massive stone blocks grinding, sustained stereo roaring noise throughout.'),
    'sear': (3, 'Searing electrical discharge of a massive high voltage transformer arcing and spitting sparks. Angry crackling plasma hiss, rapidly rising in pitch, 3 separate bursts.'),
    'airbreak': (2, 'A deep sweeping concussive pressure wave racing past, low rushing air with a fast metallic ripping sound like a meteor soaring overhead.'),
    'echo': (4, 'A colossal thunderous explosion heard at a distance. Long rolling bass rumble and multi-tap echoes in a deep mountain valley.'),
}
for i, (name, (sec, prompt)) in enumerate(effects.items()):
    dest = out / (name + '.wav')
    if dest.exists() and dest.stat().st_size > 1024:
        continue
    print(name, flush=True)
    subprocess.run([root / '.venv/bin/python', '-u', 'scripts/sa3_mlx.py', '--dit', 'medium',
                    '--decoder', 'same-l', '--seconds', str(sec), '--steps', '10', '--seed', str(816404 + i),
                    '--prompt', 'Isolated cinematic sound effect for a fantasy action game, clean stereo. ' + prompt,
                    '--negative-prompt', 'music, vocals, speech, dialogue, song, drums, melody, audience, distortion, clipping',
                    '--out', dest], cwd=root, check=True)
