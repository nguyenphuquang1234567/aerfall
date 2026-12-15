"""Stable Audio 3 Medium source takes for Cindermaw."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
    'puff': (2, 'One quick swoosh of a heavy silk sleeve, whip fast with a soft rush of air and a little metal rattle, isolated close game foley.'),
    'punch': (2, 'Single huge punch into a padded wooden drum. One immediate tight deep thud with a crisp cracking attack and a short resonating punchy bass tail. Clean dry game impact, studio foley.'),
    'clasp': (2, 'Clank of two heavy ornamental bronze bells hitting each other once, immediate hard attack, bright metallic jingle and short shivering overtones. Isolated sound effect.'),
    'rush': (2, 'A flaming meteor flying by at incredible speed, short explosive roaring fireball pass with an airy crackling tail, wide stereo fantasy game effect.'),
    'drum': (3, 'One massive low Chinese festival drum hit in a temple courtyard, hard wooden beater click against taut hide, resonant chest rattling body, short spacious echo.'),
    'sizzle': (3, 'Intense hot glowing coals flaring up and spitting sparks, sharp sizzling and popping with a soft trailing fire crackle. Stereo, isolated.'),
    'fault': (3, 'Huge heavy impact smashing stone tiles, a sharp initial crack then bassy rocky debris lifting and clattering down across a wide stereo space.'),
    'draw': (3, 'Power rapidly building, swirling air being vacuumed into a single point, rising airy hiss and deep reversed bass drum swell abruptly cutting off. Fantasy cinematic riser.'),
    'lion': (4, 'One enormous mythical lion loudly roaring, close deep throaty growl erupting into a single majestic roaring crescendo decaying into a huge echo, cinematic isolated creature sound.'),
    'sun': (4, 'Single massive cinematic impact with sudden crack of thunder and a sub bass punch, rolling into the roar of a fiery eruption and delicate falling crackling cinders in wide stereo. Epic fantasy game sound effect.'),
    'charm': (3, 'Two delicate high falling crystal chimes together, glittering shimmering metallic note that fades into silence, magical isolated sound effect.'),
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(374026+i),
        '--prompt',prompt,'--out',path],cwd=root,check=True)
