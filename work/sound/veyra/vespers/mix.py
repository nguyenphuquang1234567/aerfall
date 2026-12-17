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
# Stone doors grind up beneath the organ. The answering choir is carried on the bell tail.
mix('nave',4.16,.77,('stone',.032,0,.77,.64,-.07),('organ',.11,.05,.89,.55,0),('relic',.57,.02,-1.16,.24,.19))
mix('knell',3.81,.89,('belfry',.05,0,.96,.98,0),('bronze',.018,.04,.65,.43,-.09),('choir',.06,.12,.92,.36,-.12),('relic',.01,.03,.57,.19,.24))
mix('panes',1.92,.83,('rose',0,0,1,.94,-.34),('fracture',.04,.004,.71,.48,0),('rose',0,.055,.76,.7,.39),('relic',0,.1,1.19,.22,0))
mix('descend',.92,.64,('rush',.124,0,.91,.83,.14),('breath',.06,.018,.76,.55,-.18),('pillar',.24,.02,-1.17,.17,-.26))
mix('pillar',1.47,.88,('pillar',.01,0,.81,.97,0),('deathknell',.02,.013,1.23,.37,.13),('bronze',.024,0,1.31,.37,.13),('rose',.04,.085,1.42,.26,-.24))
mix('vault',2.32,.76,('choir',.07,0,.86,.64,0),('roof',.22,.03,-1.28,.53,.15),('fracture',.02,.31,.61,.46,-.21))
mix('ruin',2.94,.9,('roof',0,0,.89,.91,0),('rose',.02,.074,.72,.46,-.26),('stone',.03,.021,.72,.44,.18))
mix('finalbell',3.92,.94,('thunder',.05,0,.94,.96,0),('belfry',.054,0,.79,.87,0),('bronze',.02,.046,.59,.54,0),('fracture',.04,0,.73,.42,-.12),('roof',0,.11,.84,.37,.14),('relic',0,.32,.73,.19,0))
