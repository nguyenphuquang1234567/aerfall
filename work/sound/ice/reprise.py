from pathlib import Path
import subprocess
root=Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out=Path(__file__).resolve().parent/'source'
cues={
'porcelain':(3,'One high ethereal crystal bell struck with a tiny silver hammer. Liquid shimmering glass resonance, intimate and beautiful sparkling tail in a silent frozen hall.'),
'pinion':(3,'A pair of enormous heavy wings suddenly unfolding outwards, one deep flapping feather rustle with a rush of airy icy sparkling shards. Powerful whoosh, detailed layers of flutter.'),
'skate':(2,'A figure skater glides very fast right past the microphone on hard ice. Sharp edged skates cutting through ice, clean swishing rasp of ice spray.'),
'scythe':(2,'A huge curved steel blade slashes through a frozen mirror with a fierce whip crack. Very punchy metallic cutting attack followed by brittle crystal shatter, short dry transient.'),
'pirouette':(3,'A fast spin in a blizzard, a swelling spiral of rushing air and high crystalline glass whistles swirling very quickly left to right. A powerful crescendo.'),
'mirror':(4,'Enormous glass mirror explodes violently into thousands of sparkling pieces. Instant close explosive bass hit, bright glass debris cascading and tinkling on the ice.'),
'chime':(5,'One deep grand cathedral bronze bell toll, enormous cold bell rings out across the winter evening then slowly decays with long rich echo, atmospheric.'),
'ratchet':(2,'An enormous old metal clockwork escapement clicks twice, heavy spring winding up and clanging into place, crisp distinct close mechanical ticks.'),
'vault':(4,'Colossal towering stone city rising, immense bassy tectonic deep rumble, granite grinding and chains stretching then locking in place, cold cavernous reverb.'),
'pillar':(3,'One huge marble column slamming hard onto a thick glass floor, massive low heavy stone impact and loud sharp ice crunch. Abrupt, clear transient, stereo.'),
'abyss':(3,'Cinematic falling through a deep frozen cavern, eerie falling pitch whistle, a powerful windy distant roar growing louder and louder then sudden silence.'),
'midnight':(5,'The world collapses. Deafening thunderclap with huge sub bass and glass breaking all at once. Massive immediate earthquake detonation, cracking ice, wide epic cinematic rumbling stereo tail.'),
'glide':(3,'Long smooth sustained hiss of an ice skater carving a tight turn on a frozen lake with sharp steel skates. Bright steady scraping, airy swoosh panning across the stereo field and fades.'),
'flurry':(3,'Powerful fast whipping swoosh followed by a long magical fluttering trail of sparkling crystalline wind. A shimmering tail fades into frozen mist.'),
'cutglass':(2,'Single clean sharp metal blade large sword swings with an airy rush then bright ringing metallic slice through thin glass, visceral punch.'),
'pendulum':(4,'A very heavy steel blade swinging just overhead with great momentum, huge doppler whoosh, low moaning metallic scrape and a deep thump echoes away.'),
'ruin':(4,'Abrupt extremely powerful explosion at the very start. Sudden massive bass hit punch slamming on stone with thunder in a cavernous hall, low end cinematic impact with long wide stereo tail.'),
}
out.mkdir(exist_ok=True)
for i,(name,(sec,p)) in enumerate(cues.items()):
 file=out/(name+'.wav')
 if file.exists() and file.stat().st_size>1024:continue
 print(name,flush=True)
 subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(sec),'--steps','8','--seed',str(271259+i),'--prompt','Isolated AAA fantasy game sound effect. '+p,'--negative-prompt','music, voices, speech, song, singing, drums, distortion, clipping','--out',file],cwd=root,check=True)
