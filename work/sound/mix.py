from pathlib import Path
import numpy as np,wave,subprocess,sys
out=Path('public/sfx')
# source window, peak ceiling, tail fade
mix={'air':(.46,.86,.79,.10),'arc':(.37,1.37,.76,.23),'cut':(.045,.56,.84,.10),'burst':(.095,2.4,.84,.45),'charge':(.55,2.56,.79,.085),'chime':(.17,2.8,.6,.32),'plume':(.20,2.4,.76,.44),'step':(.010,.096,.74,.043),'stepR':(1.098,1.213,.74,.054),'strike':(.035,.70,.91,.1),'fall':(0,3.98,.85,.86),'peal':(0,4.7,.7,.55),'wind':(0,16,.42,1.25)}
mix.update(draw=(.116,1.06,.82,.22),silk=(.633,1.10,.87,.09),clang=(.054,.79,.82,.19),
           gale=(.33,1.61,.85,.36),crash=(.011,.78,.9,.14),bloom=(.19,2.46,.68,.50),eclipse=(.51,3.33,.83,.20),sunder=(.072,3.98,.87,.84))
mix.update(rill=(.043,.623,.88,.112),pearl=(0,1.84,.74,.33),foam=(.075,1.02,.89,.156),
           surge=(.56,2.99,.82,.44),carp=(.195,1.81,.79,.22),current=(.016,2.42,.87,.5),
           oracle=(.23,3.68,.72,.69),undertow=(.97,2.06,.89,.042),deluge=(0,3.98,.88,.91),harp=(0,2.64,.61,.48))
mix.update(lyre=(0,1.21,.74,.22),prism=(0,.93,.63,.21),strum=(0,1.96,.74,.4),
           flutter=(.074,.88,.8,.18),whisper=(.087,.92,.78,.22),snap=(0,.53,.89,.08),
           timpani=(0,1.49,.88,.36),halo=(.32,3.98,.74,.72),reverse=(.735,1.46,.82,.023),
           coda=(0,3.55,.89,.87),glint=(0,.91,.66,.24))
mix.update(dew=(0,.34,.7,.085),sap=(.092,.88,.91,.18),thorn=(.055,.59,.76,.16),
           briar=(.01,2.08,.84,.37),fume=(.38,2.97,.78,.34),molt=(.084,.998,.83,.16),
           coil=(.085,1.84,.74,.39),sigil=(.093,2.12,.65,.33),wyrm=(.026,3.41,.84,.72),
           eclipseRise=(.471,1.513,.86,.038),ruin=(0,3.79,.91,.84),nectar=(0,2.33,.7,.67))
mix.update(meadow=(0,9.6,.45,1),rapids=(0,9.6,.42,1),pine=(0,10,.44,1),basalt=(0,8.9,.47,1),bells=(2.36,8,.6,1),
           grunt=(.10,1.55,.83,.18),clack=(.04,1.09,.88,.16),flap=(.16,.84,.85,.15),cap=(.01,.91,.75,.16),
           owl=(.08,2,.77,.31),snarl=(.12,2.6,.83,.42),stormcall=(0,4.2,.9,.69),rift=(.05,2.18,.85,.3),
           fault=(0,2.75,.88,.45),vaelcast=(0,1.55,.82,.22),bruise=(.183,.91,.88,.2),evade=(.104,.91,.77,.18),clear=(.03,2.37,.7,.45))
demo=[]
for k,(start,end,vol,release) in mix.items():
 if sys.argv[1:] and k not in sys.argv[1:]:continue
 source='step' if k=='stepR' else k
 with wave.open(f'work/sound/{source}.wav') as w:
  sr=w.getframerate()
  a=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768.
  a=a[int(sr*start):int(sr*end)].copy()
  t=np.arange(len(a))/sr
  a*=np.minimum(1.0,np.minimum(t/.002, (len(a)/sr-t)/release)).reshape(-1,1)
  if k in ('wind','meadow','rapids','pine','basalt','bells'):
   n=round(sr*release);a[:n]*=np.linspace(0,1,n).reshape(-1,1);a[:n]+=a[-n:];a=a[:-n]
  a*=vol/np.max(abs(a))
  with wave.open(str(out/(k+'.wav')),'wb') as o:
   o.setparams((2,2,sr,0,'NONE','not compressed'));o.writeframes((a*32767).astype('<i2').tobytes())
  demo+=[a[:int(sr*1.4)],np.zeros((8800,2))]
if len(demo)==2*len(mix):subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','44100','-ac','2','-i','-','-ac','1','-ar','16000','work/sound/reel.wav'],input=(np.vstack(demo)*32767).astype('<i2').tobytes())
