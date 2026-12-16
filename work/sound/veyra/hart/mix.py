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
# clip, trim, delay, playback speed, amplitude, pan
mix('hart',2.55,.87,('branch',.11,0,1.14,.49,-.23),('inhale',.21,.03,1.17,.34,.24),('stag',.18,.26,.93,.92,0))
mix('portent',.8,.67,('bell',0,0,.81,.63,.12),('inhale',.07,.05,1.18,.49,0))
mix('pounce',1.24,.84,('bite',.21,0,.85,.91,0),('branch',.82,.012,1.14,.52,-.14))
mix('fetter',1.26,.83,('chain',1.319,0,.79,.92,0),('branch',.976,.024,.92,.47,-.22),('bell',0,.083,1.24,.39,.21))
mix('absolve',2.32,.79,('unbound',.084,0,.86,.83,0),('stag',.7,.12,1.37,.29,0),('bell',0,.18,1.02,.27,-.21))
