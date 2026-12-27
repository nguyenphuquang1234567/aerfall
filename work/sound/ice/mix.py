from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io.wavfile import read,write
# offsets determined from the attacks in the original stereo takes
lead={'dive':.34,'bough':.33,'riven':.062,'unsheathe':.23,'wyrm':.05,'undertow':.072,'cutglass':.288,'scythe':.285,'pinion':.182,'ratchet':.065,'pillar':.039,'pirouette':.21,'strike':.085, 'collapse':.583, 'petal':.154, 'plunge':.506,'calve':.048,'bloom':.55,'call':.26,'grip':.24,'maw':.46,'surge':.18,'needles':.09}
for f in (Path(__file__).resolve().parent/'source').glob('*.wav'):
 k=f.stem
 if sys.argv[1:] and k not in sys.argv[1:]:continue
 # These nine stems have timed layers in mix_tempest.py.
 if k in ('fingers','inward','clasp','splinter','snowseal','salvo','hail','impale','squall'):continue
 if k in ('call','sun','plunge','collapse','surge'):continue
 sr,x=read(f)
 x=x[round(sr*lead.get(k,0)):].astype('d')/32768
 x=signal.sosfilt(signal.butter(2,32,'highpass',fs=sr,output='sos'),x,axis=0)
 if k=='field':
  n=sr*2
  u=np.linspace(0,np.pi/2,n)[:,None]
  x[:n]=np.sin(u)*x[:n]+np.cos(u)*x[-n:]
  x=x[:-n]
 else:
  n=round(.004*sr)
  x[:n]*=np.linspace(0,1,n)[:,None]
  n=round(.34*sr)
  x[-n:]*=np.linspace(1,0,n)[:,None]**2
 x=signal.resample_poly(x,320,441,axis=0)
 x=np.tanh(x*min(2.35/abs(x).max(),.158/np.mean(x*x)**.5))
 x*=.87/abs(x).max()
 write('public/sfx/iq_'+k+'.wav',32000,(32767*x).astype('int16'))
