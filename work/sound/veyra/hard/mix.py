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
mix('mercury',1.65,.76,('quicksilver',0,0,.93,.81,-.22),('heel',0,.041,.79,.57,.3))
mix('freeze',.86,.72,('heel',.712,0,.74,.52,.32),('splinter',0,0,-2.27,.58,-.5))
mix('thorn',1.48,.94,('root',.051,0,.86,.9,0),('splinter',0,0,1.1,.8,-.24),('splinter',0,.105,.71,.53,.38))
mix('throne',3.32,.78,('ascend',.117,0,.66,.88,.1),('royal',.14,.4,.94,.63,-.24))
mix('choir',3.28,.66,('royal',.12,0,.82,.72,.21),('ascend',0,.32,-1.38,.41,-.24))
mix('pearl',1.18,.77,('pearl',0,0,1.05,.86,-.21),('pearl',0,.148,1.58,.52,.34))
mix('unseal',1.15,.84,('unseal',.168,0,.77,.74,0),('pearl',0,.09,.72,.54,.14))
mix('kneel',3.08,.97,('kneel',0,0,.79,.97,0),('rubble',0,.033,1.05,.8,-.19),('unseal',.17,.16,.49,.57,.41))
