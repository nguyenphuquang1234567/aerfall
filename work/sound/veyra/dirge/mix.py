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
# Start the vocal swell with the first spark, then let the fire take the lead.
mix('vigil',3.12,.76,('wick',.033,0,.76,.77,-.12),('widow',.21,.06,.92,.39,.03),('pyre',.41,.04,.72,.17,.13))
mix('double',1.65,.68,('silver',0,.009,.61,.76,0),('glassnote',.034,0,.66,.48,.22),('douse',.04,.03,1.19,.2,-.22))
mix('kindle',.82,.8,('tear',.068,.002,.82,.82,.1),('wick',.023,0,.56,.68,-.08))
mix('lilies',1.76,.86,('pyre',.52,0,.87,.63,.23),('verdict',.14,0,1.21,.76,-.05),('silver',0,.035,1.27,.55,-.18))
mix('votive',2.31,.72,('inhale',.014,0,.93,.78,0),('widow',.94,.04,.64,.4,-.03),('toll',.025,0,1.17,.49,.22))
mix('inferno',2.45,.93,('verdict',.122,0,.81,.91,0),('pyre',.53,.01,.71,.49,.27),('toll',.036,.02,.69,.55,-.19))
mix('ashes',1.73,.49,('glassnote',.023,0,1.23,.5,-.19),('douse',.024,0,.74,.68,.18),('widow',2.12,.03,1.27,.26,0))
