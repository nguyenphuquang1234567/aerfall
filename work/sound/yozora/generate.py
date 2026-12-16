"""Stable Audio 3 Medium source takes for Yozora."""
from pathlib import Path
import subprocess, sys
root = Path(sys.argv[1]).resolve()
out = Path(__file__).resolve().parent
takes = {
 'suzu': (2,'One ornate Japanese shrine suzu bell struck once, clear bright metallic tinkle with a long shimmering sweet decay. A single studio foley sound with silence after.'),
 'swish': (2,'A fast crisp fluttering paper fan whipping past the ear, one short whoosh of dry paper and silk, isolated game foley.'),
 'flit': (2,'Magical comet rushing past with a bright high whistling pitch bend down and a trailing shower of icy twinkles, quick stereo spell sound effect.'),
 'snap': (2,'A single magical sharp crystalline popping flash, weighty punchy low thump at the same instant, very short bright glass fragments tail, close stereo game impact.'),
 'seal': (3,'One great wooden shrine door slamming shut with a thick booming resonant timber knock and a rattle of brass ornaments echoing in a temple.'),
 'bolt': (3,'A violent electrical snap instantly followed by sharp thunder crack with brief rolling bass slapback echo in a ravine. Isolated cinematic impact.'),
 'sprint': (2,'Single fast powerful magical rushing air swoop with a sharp rip and a cascade of fluttering silk whipping through the air. Game action sound effect.'),
 'fox': (3,'Single confident high chirrup of a red fox yipping in a mountain forest, a chirping bark, a short echo falling away to silence, isolated creature call.'),
 'howl': (4,'Majestic mythical spectral wolf howling on a mountain top at night, one rising melodic haunting long wolf howl with a deep resonant growl, large spacious echo, cinematic creature sound.'),
 'summon': (4,'Immense magical sorcerer spell activation, rising suction of reversed rushing wind under an escalating crystalline harmonic resonating glass shimmer building to an abrupt stop. Fantasy sound effect.'),
 'heaven': (4,'A single tremendous sharp thunderclap and sub bass boom with a huge sparkling crystalline energy explosion, cascading broken porcelain debris and rolling spacious rumble tail. Fantasy cinematic game sound effect.'),
 'rain': (3,'Gentle cascading rain of delicate metallic shrine bells with soft rustling of falling leaves, high sparkling ethereal magical glitter, wide stereo fantasy sound effect.'),
 'arc': (2,'Electricity arcing between two contacts. Close rapid irregular high voltage sparks, a sizzling crackling electric buzz building in pitch and intensity then cutting off abruptly. Isolated realistic electric arc sound effect.'),
 'discharge': (3,'Single whip sharp violent lightning bolt striking very close. Loud jagged ripping crack followed immediately by a short rumble of thunder rolling away in stereo, crisp dry electric snap with a powerful low end. Isolated field recording.'),
 'spark': (2,'A single bright electrical zap, a quick upward buzzing static pitch sweep releasing into a loud sizzling plasma spark. Tesla coil arc sound, short sci-fi game audio effect, stereo clean close detail.')
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
    path = out/(key+'.wav')
    if path.exists() and path.stat().st_size>1024: continue
    print(key,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium',
        '--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(657321+i),
        '--prompt',prompt,'--negative-prompt','music, speech, singing, clipping, distortion, noise floor','--out',path],cwd=root,check=True)
