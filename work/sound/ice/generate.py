from pathlib import Path
import subprocess
root=Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out=Path(__file__).resolve().parent/'source'
cues={
'needles':(2,'Several crystalline ice darts being drawn from a silver quiver with a high pitched metallic shiver, fine crackle, close stereo foley.'),
'strike':(2,'A very fast whistling ice spear tears through air with a single sharp slicing metal zing and a chunky frozen impact. Powerful dry transient.'),
'snap':(2,'One sudden loud explosive crack of thick lake ice, short deep thud and a spray of fine brittle shards, bass punch.'),
'maw':(3,'Two huge slabs of glacier grinding against each other, low heavy rock grind, crackling ice chunks breaking with climbing tension.'),
'bloom':(3,'Delicate ice crystals growing and blossoming rapidly, high silvery wind chimes sparkling with tiny glass clicks. Clear foreground.'),
'petal':(2,'Several thin blades whipping through the air with three rapid cutting swishes. Bright crystalline shimmer trail.'),
'calve':(4,'Sudden colossal glacier calving impact, massive icy thunder blast followed by rumble of shattering boulders and falling ice fragments. Wide cinematic stereo.'),
'call':(5,'Haunting long humpback whale cry in the distance below sea ice. Huge deep resonant smooth whale call in wide open air, quiet trailing reverb.'),
'surge':(4,'Enormous whale breaching out of the sea, huge rush of water with deep churning pressure and a spray of droplets falling into the surf.'),
'plunge':(4,'A deafening giant slap of a whale tail on the sea, massive splash impact, resonant sub bass boom, rolling waves fading in the distance.'),
'sun':(4,'Cosmic eclipse sound effect, a single resonating orb of glass humming with slowly building pulsing magnetic energy, high brittle glass strain and sub bass.'),
'grip':(3,'Tremendous creaking of a giant frozen hand closing, glass under unbearable pressure, rapid cracks rising in intensity, abrupt stop.'),
'collapse':(5,'Apocalyptic cinematic implosion. Air sucked in fast, then an enormous bass detonation and the sound of a million pieces of glass exploding outward, powerful stereo tail.'),
'dust':(3,'Cascade of shattered crystals tinkling on stone, sparkling falling glass shards, very detailed airy stereo tail.'),
'field':(12,'Wide gentle winter wind on a frozen lake, distant intermittent ice groans, airy subtle cold ambient stereo soundscape, seamless.'),
}
for i,(name,(sec,p)) in enumerate(cues.items()):
 file=out/(name+'.wav')
 if file.exists() and file.stat().st_size>1024:continue
 print(name,flush=True)
 subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(sec),'--steps','8','--seed',str(271209+i),'--prompt','Isolated AAA fantasy game sound effect. '+p,'--negative-prompt','music, voices, speech, song, singing, drums, distortion, clipping','--out',file],cwd=root,check=True)
