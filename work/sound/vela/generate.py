"""Regenerate Vela's one-shot sources with Stable Audio 3 Medium (optimized/mlx)."""
from pathlib import Path
import subprocess
import sys

out = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
takes = {
    'draw': (2, 'Close dry isolated foley. A strong archery bow being drawn taut. Quick leather creak and tightly twisting ropes under strain, ascending pitch.'),
    'loose': (2, 'One sharp crisp high twang of a recurve bow firing an arrow. Immediate punchy woody snap, singing elastic resonant string cuts cleanly off. Studio foley.'),
    'barb': (2, 'Arrow embeds deep into a heavy wooden plank with a firm low thwack and very brief rattling vibration, one punchy close impact.'),
    'winch': (2, 'Harpoon fired. A fast whizzing spinning brass fishing reel pays out its cable with rapid ratcheting metallic clicks and a tight whistling zing. Stereo fantasy game foley.'),
    'moor': (2, 'Massive iron anchor slams into rock once. Dry short metallic clang with low thump, chain jingle, detailed hard attack and quick decay.'),
    'jibe': (2, 'Heavy canvas sail unfurls overhead, snaps open with a deep sudden whump and short rippling flutter in the wind. Clean close isolated stereo sound effect.'),
    'skim': (2, 'Sudden fast surfboard carving a hard turn through shallow seawater, bright rushing slicing splash traveling across stereo field.'),
    'taut': (2, 'Plucked tight high steel cable. Single bright high pitched pure bowed glass harmonic ping with a soft shimmering resonant decay in empty space. Isolated.'),
    'snap': (2, 'Thick wire rope under extreme tension breaks in a violent whipping crack followed by a metallic descending boing. Hard sharp close impact, isolated.'),
    'pass': (2, 'Violently fast rocket passing just by your head, Doppler falling pitch metallic screaming swoosh whipping past in an instant with deep air pressure, stereo.'),
    'deep': (4, 'Beautiful deep lonely whale song rising from the depths, an ethereal otherworldly low moan slowly bending upwards with a long oceanic echo. Clean underwater recording.'),
    'hull': (4, 'Enormous wooden sailing ship hull creaking, escalating groaning of timber and rigging under extreme stress, low ominous cinematic sound design.'),
    'breach': (4, 'Enormous breaking wave exploding upwards, huge bass impact into detailed sheets of rushing spray crashing to the surface, wide stereo cinematic sound design.'),
    'dive': (3, 'Long intense reverse cinematic swoosh rising quickly in pitch and volume like all the air being sucked out of a huge cavern and abruptly cuts to silence.'),
    'keel': (4, 'A single colossal cinematic sonic boom and crack with massive deep sub bass thunder and distant rumbling echo, one huge explosive transient like the sky breaking apart.'),
    'glass': (4, 'Delicate crystal droplets in a vast cavern, high silvery wind chimes like sparkling ice falling softly, dies away into silence.'),
    'wind': (2, 'Isolated close pass of a very heavy thick sword blade whooshing rapidly past the ear, powerful short low-pitched air swoosh with a strong bassy punch, dry stereo game sound effect.'),
    'bell': (2, 'One soft resonant pitched marimba note, like a brass buoy bell floating on the ocean. Clear rounded middle pitch, sparkling short decay, studio sound effect.'),
    'thunder': (3, 'One enormous close thunderclap. Instantaneous sharp violent cracking attack, a devastating cannon blast, a crushing rumble receding into a cavern with a long echo. Cinematic sound design.'),
    'pluck': (2, 'One sharp pizzicato pluck on a single taut Japanese koto string. Mid pitched clean woody twang, lively short metallic string vibration, close studio foley.'),
}
for i,(name,(seconds,text)) in enumerate(takes.items()):
    path = out / (name+'.wav')
    if path.exists() or (len(sys.argv)>2 and name not in sys.argv[2:]):
        continue
    print(name, flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
                    '--decoder','same-l','--seconds',str(seconds),'--steps','8','--seed',str(915741+i),
                    '--prompt',text,'--negative-prompt','speech, singing, voice, background music, loop, clipping, noise floor',
                    '--out',path],cwd=root,check=True)
