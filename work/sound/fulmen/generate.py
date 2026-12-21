"""Source recordings for Fulmen. Supply the Stable Audio 3 optimized/mlx folder."""
import subprocess, sys
from pathlib import Path

takes = {
    # Grip, strike, rebound and charged return
    'bell': (4,'One gigantic bronze temple bell struck once with a hard mallet. Clean solitary low toll, a powerful immediate attack blooms into a rich, haunting, slowly beating metallic sustain in a vast empty sky.'),
    'clang': (2,'Blacksmith swinging a large sledgehammer hard onto a solid steel anvil. A single short hard dry clang, powerful and clearly tuned ringing overtone. Close mic foley.'),
    'clamp': (2,'Heavy metal tool caught in a leather glove with a solid sharp mechanical ka-chunk. A crisp double click with a tiny clattering decay. Close isolated studio foley.'),
    'thump': (2,'One heavy cinematic punch into a thick leather punching bag with huge low end. Short dry impact, sharp crack with substantial bass body.'),
    'swing': (2,'Powerful quick swing of a very heavy polearm past the ear, deep short airy whoosh with a clear tail, close isolated stereo foley.'),
    'gust': (2,'Very rapid higher pitched whistling whip through air, sharp slicing whoosh stereo pass by. Isolated game sound effect.'),
    # Throw, remote ricochets, recall and aerial slingshot
    'rotor': (2,'Spinning propeller blade flying past quickly, metallic fluttering woosh woosh woosh falling in pitch, stereo doppler fast flyby.'),
    'fork': (2,'A huge electrical switch connects, sharp sizzling electric arc, short brilliant burst of snapping high voltage sparks, crackling rapid pops.'),
    'sing': (2,'Beautiful clear high struck glass chime, a single crystalline bell tone with an airy shimmering decay in open air.'),
    'spring': (2,'One high tension steel guy wire cable snapping violently with a whistling zing and a resonant metallic twang.'),
    'drag': (3,'A sudden close sweeping upward rush of powerful jet propulsion, deep wind roaring past your face at extreme speed, wide stereo whoosh.'),
    'return': (2,'One swift reverse metallic suction whoosh, rapidly rising in pitch, sucks the air in and abruptly stops. Isolated stereo game effect.'),
    'rip': (2,'One close deafening whip crack, explosion of electricity and sizzling sparks, raw high voltage electric discharge.'),
    # Last Toll. Lift the storm vault, tear it apart and let it ring
    'vault': (5,'Large stone cathedral vault creaking under crushing pressure, enormous boulders grinding apart with small crumbling rock debris. Ominous cinematic low rumble growing louder.'),
    'choir': (5,'Sublime radiant high suspended open fifth chord on a huge cathedral pipe organ, swelling from nothing to an ethereal majestic blaze and fading into cavernous reverb, instrumental only.'),
    'vacuum': (3,'Dramatic cinematic reverse thunder, massive air suction building in intensity to an impossible sudden dead stop, a reverse explosion.'),
    'bolt': (4,'A single enormous lightning bolt directly overhead. Instantaneous earsplitting ripping CRACK followed by huge rolling deep thunder echoing between mountains. Extremely clean isolated cinematic field recording.'),
    'breach': (4,'A single devastating cinematic sonic boom with a sharp snap and enormous clean sub bass shockwave that rolls off into the distance. Wide stereo.'),
    'shatter': (3,'An enormous stained glass cathedral window shattering into thousands of tiny tinkling shards raining down on marble. Distinct glassy crystalline debris falling in wide stereo.'),
    'feather': (3,'A large flock of birds suddenly taking off all around the listener, rapid close fluttering wing beats receding into the distance. Clean stereo field recording.'),
}
out = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
for i, (name,(seconds,prompt)) in enumerate(takes.items()):
    path = out / (name + '.wav')
    if path.exists() or (len(sys.argv)>2 and name not in sys.argv[2:]):
        continue
    print(name,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
                    '--decoder','same-l','--seconds',str(seconds),'--steps','8','--seed',str(473510+i),
                    '--prompt',prompt,'--negative-prompt','speech, singing, voice, background music, loop, clipping, noise floor',
                    '--out',path],cwd=root,check=True)
