"""The Silent Eaves | original Stable Audio 3 Medium stereo source takes."""
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent
cues={
'eaves':(18,'Soft night rain hitting tiled pagoda roofs, individual drops landing in shallow puddles, distant wind through bamboo and subtle deep rolling thunder far away, seamless immersive stereo atmosphere, no voices.'),
'vow':(6,'A dramatic lonely Japanese shakuhachi breath note over a low bowed bass string, one mournful falling note washed into rain. Cinematic suspense opening sting.'),
'step':(2,'Sharp isolated heel impact with a small watery splash on wet stone, distinct attack and short pattering water droplets.'),
'twill':(2,'Heavy silk sash being whipped out and snapping in midair, tight rising swish, intimate stereo foley.'),
'cut':(2,'Two layers, a sharp close metallic cutting zing joined by a short fat sub thwack and a bright sharp tail, fantasy action impact.'),
'feint':(2,'One falling airy displacement in stereo, a soft poof of ink smoke then tiny sparkling metallic dust.'),
'wing':(2,'A crow unfolding its wings in the rain, deep rushing flaps and a rustle of feathers, close layered foley.'),
'flock':(4,'Hundreds of large black birds taking off at once, huge dark stereo fluttering rush rising with a low wind rumble.'),
'call':(3,'A lone raven caws twice from the roof of an ancient temple at night, bleak, haunting, natural reverb.'),
'shard':(2,'Short icy glass shattering on granite, crisp immediate high end snap and heavy deep stone impact with echoes.'),
'line':(3,'A tight metallic wire vibrating with rising tension, glissando, chromatic shimmer, isolated sound effect.'),
'snap':(2,'A sharp taut string suddenly snapping, followed by a deep whip crack and electric twang moving left to right.'),
'vault':(3,'A reverse wind inhale lifting upward, tense and focused, a low drum rolls in reverse under the wind.'),
'roof':(3,'A massive impact on a stone rooftop with cracking slate and heavy rocky fragments bouncing, powerful sub thud with a short crack.'),
'ink':(4,'Dark liquid ink sucking into a vacuum, writhing reverse drips rising into a low ominous growling rumble and dying suddenly.'),
'storm':(5,'Concentrated gust approaching, rapidly increasing intensity, howling wind and rolling thunder in a wide space, cinematic transition.'),
'gong':(5,'Single massive bronze temple bell toll, sharp initial strike with rising shimmering harmonic overtones, long echoing bass tail.'),
'heart':(2,'One muffled resonant heartbeat double pulse, deep bass and quiet airy texture, immediate onset.'),
'moon':(5,'Cinematic fantasy implosion with one sharp splitting thunder crack, gigantic low end blast and huge sheets of ice falling to pieces, detailed wide stereo tail.'),
'breath':(3,'An icy sustained high glass harmonic that fades into silence, delicate clear crystal singing tone, no percussion.'),
'dawn':(5,'Three softly rising koto plucks and an airy flute resolving to a wistful quiet final chord, short victory stinger.')}
for i,(name,(duration,prompt)) in enumerate(cues.items()):
 p=out/(name+'.wav')
 if p.exists() and p.stat().st_size>1024:continue
 print(name,flush=True)
 subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(duration),'--steps','8','--seed',str(82131+i),'--prompt',prompt,'--negative-prompt','voices, speech, singing, clipping, distorted, drums loop','--out',p],cwd=root,check=True)
