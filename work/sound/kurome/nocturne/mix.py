"""Offline edit of the local Stable Audio 3 takes. Trim measured onsets before layering."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
base=Path(__file__).resolve().parent
rate=32000
bank={}
onsets={'silver':.24,'iaido':.342,'snip':.084,'needle':.322,'chime':.121,'palm':.095,'glass':0,'grave':.05,'velvet':.52,'key':.23,'scissor':.81,'hush':.1,'fall':.185,'loom':.31,'pull':.6,'tick':.02,'pluck':.041,'cutoff':.023}
for name in base.glob('*.wav'):
    x,s=sf.read(name)
    bank[name.stem]=sosfilt(butter(2,33,fs=s,btype='highpass',output='sos'),x[round(s*onsets.get(name.stem,0)):],axis=0)
layers={
'iaido':[('silver',.035,1.32,.35),('silk',.012,1.35,.19)],
'snip':[('palm',0,1.38,.39),('silver',.078,.77,.5)],
'needle':[('tick',.005,1.53,.38),('iaido',.065,1.5,.29)],
'cutoff':[('glass',.02,1.33,.33)],
'shoe':[('chime',.028,1.36,.47),('pluck',0,1.73,.26)],
'fall':[('glass',0,.76,.61),('snip',.04,.65,.35)],
'grave':[('palm',.003,.74,.45),('pluck',.082,.56,.44)],
'pull':[('hush',.044,.78,.41)],
'chime':[('shoe',.005,1.45,.29)],
'palm':[('shoe',.026,.64,.56)],
}
short={'silver':.62,'hush':1.28,'key':1.41,'iaido':1,'tick':.55,'glass':1.34,'cutoff':1.4,'shoe':.91,'needle':1.39,'silk':1.46,'palm':1.72,'snip':1.27,'chime':1.93,'breath':1.5,'velvet':1.2,'dancers':4.3,'choir':9.62,'waltz':13}
for name,source in bank.items():
    mix=np.zeros((int(rate*short.get(name,len(source)/s)),2))
    for k,delay,speed,vol in [(name,0,1,1)]+layers.get(name,[]):
        start=round(delay*rate)
        y=resample_poly(bank[k],rate,round(s*speed),axis=0)[:len(mix)-start]
        mix[start:start+len(y)] += y*vol/max(.001,abs(y).max())
    mix[:60]*=np.linspace(0,1,60)[:,None]
    fade=int(min(len(mix)*.41,rate*(1.2 if name in ['choir','waltz'] else .32)))
    mix[-fade:]*=np.linspace(1,0,fade)[:,None]**2
    mix=np.tanh(mix*1.4)
    peak=.68 if name in ['choir','waltz','dancers','loom'] else .88
    sf.write(str(base.parents[3]/'public'/'sfx'/('kn_'+name+'.wav')),mix*peak/max(.01,abs(mix).max()),rate)
