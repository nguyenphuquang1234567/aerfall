"""Clockrose Garden | original Stable Audio 3 Medium stereo source takes."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent
cues={
'windup':(2,'A fine antique mechanical winding key turning with a rapidly accelerating series of precise ratchet clicks, bright spring clang at the end, isolated stereo close foley.'),
'zip':(2,'High speed airy slash of satin with a thin rising whistling pitch and powerful fast Doppler swoosh past the listener, dark fluttering tail, fantasy stereo effect.'),
'pin':(2,'One sharp immediate metal staccato stab into a giant bass drum, piercing resonant tight attack and heavy low end clunk, cinematic fantasy stereo hit.'),
'bud':(3,'A thicket of twisting branches growing very fast, rich snapping creaking wood and leaf rustle swelling, stereo nature fantasy magic.'),
'briar':(3,'Violent crack of several large tree trunks erupting through stone together with a massive low drum thump then settling splinters. Single immediate stereo impact.'),
'wings':(3,'An entire flock of little birds taking flight together, silk fluttering and paper wings flapping and rushing past the listener in stereo.'),
'flit':(2,'One tiny magic fairy projectile zips straight past the listener with a high glass glissando, a short airy hiss and sparkling resonant twinkle.'),
'chrysalis':(3,'A crystalline egg rapidly splits apart with a very distinct glass snap, hollow bassy pop and a spray of tiny bells scattering, immediate stereo magic effect.'),
'imprint':(2,'A small vintage porcelain music box plucks a single bright clear note with a distinct mechanical click on the attack and rich ringing resonance.'),
'unspool':(3,'A clock spinning backwards, springs rattling and reversed piano reverb sucking up into a sudden vacuum, magical rewind stereo effect.'),
'watch':(3,'One loud antique pendulum clock tick with a resonant deep metallic gear catch, isolated stereo recording.'),
'roundel':(6,'A haunted fairground carousel accelerates, whirling mechanical gears with a solemn regal rising string chord and tinkling celesta. Dramatic fairytale orchestral fantasy transition in stereo.'),
'carillon':(3,'One explosive toll of an enormous gilded town clock striking midnight with heavy metal percussion and a thunderous resonant deep tail, single strike, cinematic impact.'),
'diadem':(6,'A slow rise of celestial crystal singing bowls, a huge luminous orchestral swell of suspended high strings above subterranean enormous trembling bass rising into silence. Magical tense stereo sound design.'),
'glassfall':(5,'A huge crystal chandelier bursts and collapses with an immediate high shattering diamond crack, dense falling shards ringing on marble over powerful sub bass, bright stereo game impact.'),
'midnight':(6,'Single immense instant cinematic thunderclap followed by gigantic roaring rush of air and crumbling stone, deep chest shaking bass impact with long shimmering echoes across a deep ravine.'),
'butterfly':(5,'Opening fairytale stinger, beautiful enchanted music box arpeggio with fluttering harp and swelling lush strings, delicate bittersweet major melody, cinematic stereo.'),
'conservatory':(18,'Dreamy quiet magical garden ambience, layers of gentle distant songbirds and breeze rustling through branches, soft trickling water and distant wind chimes in a huge glass conservatory, calm seamless stereo soundscape.'),
'curtsy':(5,'A joyful elegant fantasy game victory fanfare, rising celesta, soft harp run and lush strings resolving into a shining final chord, short clean orchestral stereo.')}
for i,(name,(duration,prompt)) in enumerate(cues.items()):
 p=out/(name+'.wav')
 if p.exists() and p.stat().st_size>1024:continue
 print(name,flush=True)
 subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(duration),'--steps','8','--seed',str(65181+i),'--prompt',prompt,'--negative-prompt','voices, speech, singing, clipping, distorted, drums loop','--out',p],cwd=root,check=True)
