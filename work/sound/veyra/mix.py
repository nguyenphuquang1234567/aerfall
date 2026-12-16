from pathlib import Path
from scipy.signal import resample_poly, butter, sosfilt
from scipy.io import wavfile
import numpy as np
base=Path(__file__).parent
for key,start,end,gain in [
('veil',.12,1.3,.8),('mirror',.017,1.26,.84),('shard',0,1.06,.91),
('bone',.12,1.39,.8),('bite',.141,1.43,.98),('dust',.1,2.6,.7),
('cave',.22,3.7,.77),('toll',0,3.8,.8),('draw',.16,1.81,.85),
('flutter',.05,1.96,.73),('shriek',.405,1.61,.82),('thread',.13,1.23,.7),
('sever',0,.98,.91),('crash',0,2.4,.92),('wings',.038,1.8,.76),
('doom',0,3.15,.98),('gaze',.3,3.71,.85),('palace',0,10,.46)]:
 s,x=wavfile.read(base/(key+'.wav'))
 a=x[round(start*s):round(end*s)].astype(float)
 a=sosfilt(butter(2,31,'highpass',fs=s,output='sos'),a,axis=0)
 a=resample_poly(a,32000,s,axis=0)
 if key=='palace':
  w=np.linspace(0,1,16000)[:,None]
  a[:16000]=a[:16000]*w+a[-16000:]*(1-w)
  a=a[:-16000]
 else:
  n=len(a)//5
  a[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
  a[:48]*=np.linspace(0,1,48)[:,None]
 a=np.tanh(a*(2.1 if key=='shard' else 1.4)/np.max(abs(a)))
 wavfile.write('public/sfx/v_'+key+'.wav',32000,np.int16(a*gain*32767/np.max(abs(a))))
