from pathlib import Path
from scipy.signal import resample_poly, butter, sosfilt
from scipy.io import wavfile
import numpy as np
base=Path(__file__).parent
def mix(key,duration,peak,*clips):
 rate=32000
 bus=np.zeros((round(duration*rate),2))
 for name,start,delay,speed,gain,pan in clips:
  sr,x=wavfile.read(base/(name+'.wav'))
  a=x[round(start*sr):].astype(float)
  if speed<0:a=a[::-1]
  a=sosfilt(butter(2,32,'highpass',fs=sr,output='sos'),a,axis=0)
  a=resample_poly(a,rate,round(sr*abs(speed)),axis=0)
  pos=round(rate*delay)
  a=a[:len(bus)-pos]
  a[:60]*=np.linspace(0,1,60)[:,None]
  a*=gain/np.max(abs(a))
  bus[pos:pos+len(a)] += a*np.sqrt([1-pan,1+pan])
 n=round(min(duration*.26,.55)*rate)
 bus[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
 a=np.tanh(bus*1.34)
 wavfile.write('public/sfx/v_'+key+'.wav',rate,np.int16(a*peak*32767/np.max(abs(a))))
mix('spool',2.4,.7,('twang',.05,0,1,.62,-.14),('spool',.02,.06,.87,.72,.19))
mix('rend',1.26,.91,('tear',.073,0,.78,.93,0),('twang',.048,.013,.65,.55,.27))
mix('unwind',1.21,.71,('rewind',.72,0,1.3,.63,-.24),('chord',.08,.03,1.11,.74,.18))
mix('twang',1.05,.76,('twang',.052,0,.87,.78,0),('chord',.14,.012,1.47,.42,-.27))
