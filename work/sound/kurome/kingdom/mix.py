"""Cut the local Stable Audio 3 Kingdom of the Dead sessions into short articulated attacks."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

source = Path(__file__).resolve().parent.parent
rate = 32000

def sample(name, start, length, speed=1, high=48):
    data, r = sf.read(source / "kingdom" / f"{name}.wav", always_2d=True)
    data = data[round(start*r):round((start+length*abs(speed))*r)]
    if speed < 0:
        data = data[::-1]
    data = resample_poly(data, rate, round(r*abs(speed)), axis=0)
    data = sosfilt(butter(2, high, fs=rate, btype="highpass", output="sos"), data, axis=0)
    x = np.arange(len(data))/rate
    data *= np.minimum(1,np.minimum(x/.0016,(x[-1]-x)/min(.18,length*.32)))[:,None]
    return data/max(.0001,abs(data).max())

def cue(name, length, layers, bass=0):
    a = np.zeros((round(rate*length),2))
    for delay, key, start, duration, speed, volume, pan, high in layers:
        s = sample(key,start,duration,speed,high)
        sub = a[round(rate*delay):][:len(s)]
        sub += s[:len(sub)]*volume*np.sqrt([1-pan,1+pan])
    if bass:
        t = np.arange(len(a))[:,None]/rate
        a += .56*np.exp(-t*8.8)*np.sin(2*np.pi*(bass*t+2.57*(1-np.exp(-42*t))))
    a = np.tanh(a*1.47)
    a *= .86/abs(a).max()
    a[-600:] *= np.linspace(1,0,600)[:,None]
    print(name,round(np.sqrt((a*a).mean()),3),round(1000*np.where(abs(a).max(axis=1)>.06)[0][0]/rate))
    sf.write(source.parents[2]/"public"/"sfx"/f"kn_{name}.wav",a,rate)

# A single transport controls the distant army, the pit and the choir.
# All close contacts below are separate game events. The orchestra falls
# away before the execution so only the catch of the hilt remains.
def orchestra():
    a=np.zeros((16*rate,2))
    def bed(t,key,start,length,speed,v,pan=0,high=41):
        q=sample(key,start,length,speed,high)
        q*=np.minimum(1,np.arange(len(q))/(rate*.26))[:,None]
        a[round(t*rate):round(t*rate)+len(q)]+=q*v*np.sqrt([1-pan,1+pan])
    bed(0,"breath",.11,4.75,.83,.27,-.38)
    bed(.32,"mass",.03,12.81,.66,.51)
    bed(1.04,"chorale",.09,5.58,.91,.27,-.11)
    bed(6.71,"chorale",.08,6.45,.72,.41,.18)
    for i in range(9):
        t=2.015+i*.478
        bed(t-.18,"step",.001,.435,.82,.35,.47*(-1)**i)
        bed(t-.13,"step",.01,.432,.91,.27,-.54*(-1)**i)
    bed(1.21,"ranks",0,5.35,1,.68,.51)
    bed(1.29,"ranks",.097,5.22,.94,.57,-.64)
    bed(1.52,"chains",.11,1.82,.89,.16)
    bed(6.63,"crypt",.23,5.92,.78,.71)
    bed(7.29,"mass",1,5.76,.84,.32)
    bed(11.81,"breath",.26,1.9,-1.11,.37)
    bed(14.52,"mass",6,1.46,.74,.32)
    x=np.arange(len(a))/rate
    a*=np.interp(x,[0,1.85,2.4,6.57,6.68,8.76,12.62,13.38,14.39,14.6,15.94],[.43,.66,1,1,.36,1,1.12,0,0,1,0])[:,None]
    sf.write(source.parents[2]/"public/sfx/kn_requiemarmy.wav",np.tanh(a*1.4),rate)
orchestra()
cue("oathsteel",1.03,[(0,"oath",.105,1,.98,.81,0,246),(.056,"bow",.211,.4,-1,.21,.11,264)])
cue("raise",1.81,[(0,"breath",.12,1.8,.83,.8,.32,93),(.02,"crypt",.3,1.65,-1.19,.51,-.22,32)])
cue("shields",.68,[(0,"arm",1.31,.55,.96,.9,.22,130),(.025,"chains",.56,.59,1.2,.58,-.21,92),(.073,"arm",.31,.6,.74,.37,-.26,315)])
cue("flankrun",.51,[(0,"swing",.33,.51,1.48,.82,.17,110),(.13,"arm",.035,.35,1.17,.71,-.31,270)])
cue("rankcut",.51,[(0,"edge",0,.39,1.07,1,-.27,140),(.011,"arm",1.36,.44,1.36,.66,.26,282),(.012,"maul",.118,.37,1.23,.61,0,94),(.06,"edge",0,.34,.77,.76,.43,156)],73)
cue("drawbow",.65,[(.046,"swing",.31,.58,1.46,.42,0,182)]+[(.142+i*.035,"bowstring",.038,.217,.74+i*.076,.8-.043*i,.51*(-1)**i,92) for i in range(6)])
cue("quarrels",.48,[(i*.027,"pins",.012,.26,1.27-i*.082,.84-i*.041,(-1)**i*.63,120) for i in range(7)],101)
cue("ironfall",.91,[(0,"maul",.01,.86,.77,.87,-.31,37),(.013,"chains",.556,.78,1.12,.67,.34,87),(.04,"pins",.024,.68,.56,.72,.21,220)],51)
cue("dragiron",.77,[(0,"swing",.267,.74,1,.79,.19,38),(.09,"chains",.015,.62,.91,.51,-.18,100)])
cue("chainsdeep",1.57,[(0,"chains",.09,1.54,.71,.65,-.21,38),(.14,"crypt",2.24,1.35,.74,.54,.32,32)])
cue("sepulchre",1.49,[(0,"maul",.016,1.29,.55,.95,.19,50),(.017,"doom",.105,1.41,1.12,.69,-.13,38),(.091,"crypt",.91,1.26,1.51,.62,.38,96)],41)
cue("regicide",2.03,[(0,"arm",1.368,.65,1.11,.93,-.26,286),(0,"edge",0,.33,.77,.92,.33,135),(.021,"doom",.03,1.93,.84,1.21,0,32),(.061,"maul",.053,1.18,.47,1,.16,94),(.155,"chains",.07,1.59,.71,.47,-.35,210)],38)
cue("extinguish",1.76,[(0,"dust",.19,1.74,1,.63,-.36,148),(.055,"breath",1.33,1.61,.79,.82,.22,206)])
