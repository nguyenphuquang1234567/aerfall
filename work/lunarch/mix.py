"""Only edits the local Stable Audio 3 takes from foley.py."""
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
import soundfile as sf

folder=Path('work/record/lunarch/weave/raw')
rate=44100
def layer(name,start,length,level,speed=1.,at=0.,reverse=False):
    x,s=sf.read(folder/(name+'.wav'),always_2d=True)
    assert s==rate
    x=x[round(s*start):round(s*(start+length))]
    if reverse: x=x[::-1]
    x=resample_poly(x,100,round(100*speed))
    edge=min(len(x)//3,round(s*.004))
    x[:edge]*=np.linspace(0,1,edge)[:,None]
    end=min(len(x)//3,round(s*.121))
    x[-end:]*=np.linspace(1,0,end)[:,None]
    return round(at*s),x*(level/np.abs(x).max())

def cue(name,peak,*parts):
    out=np.zeros((max(i+len(x) for i,x in parts),2))
    for i,x in parts:out[i:i+len(x)]+=x
    out=sosfilt(butter(2,44,'highpass',fs=rate,output='sos'),out,axis=0)
    out=np.tanh(out*1.18)
    out=out*peak/np.abs(out).max()
    out[-192:]*=np.linspace(1,0,192)[:,None]
    print(name,len(out)/rate, np.round(20*np.log10(np.std(out)),1))
    sf.write('public/sfx/ln_'+name+'.wav',out,rate,subtype='PCM_16')

cue('draw',.87,layer('air',.06,.36,.37),layer('sweep',.82,.78,.91,.87),
    layer('shears',.733,.71,.61,.87,.105),layer('gong',0,1.41,.25,1.22,.156),
    layer('petal',.96,1.87,.28,1.52,.12))
cue('hook',.82,layer('slice',.698,.31,.69),layer('sweep',.897,.49,.8,1.5),
    layer('shears',.746,.4,.25,1.35,.067))
cue('rake',.86,layer('slice',.196,.27,.72,.86),layer('sweep',.94,.45,.72,1.23),
    layer('split',.675,.43,.38,1.33,.022))
cue('slip',.86,layer('rise',2.16,.416,.42,1.92),layer('sweep',.82,.88,.79,1.14),
    layer('air',1.67,.39,.45,1.3),layer('split',.703,.38,.54,.8,.147))
cue('feather',.74,layer('pluck',.074,.54,.66,1.48),layer('air',.062,.21,.36,1.23),layer('seed',.144,.25,.5,1.74))
cue('crown',.87,layer('petal',.59,2.2,.55,1.17),layer('gong',.004,1.67,.29,1.39),
    layer('shears',.729,.74,.79,1.3),layer('seed',.125,.37,.74))
cue('tear',.79,layer('break',.02,1.43,.61,.89),layer('air',1.7,.45,.52,.78))
cue('inhale',.87,layer('rise',1.84,.688,.76,2.62),layer('sweep',.87,.38,.56,1.61),
    layer('shears',.713,.43,.48,1.72,.012,True))
cue('close',.92,layer('shears',.723,1.03,.83,.91),layer('split',.715,.32,.46),layer('slice',.739,.27,.48,.77))
cue('thunder',.97,layer('doom',1.008,2.78,1.18,.95),layer('seed',.15,.418,.92,.82),
    layer('crack',.073,2.1,.66,1.16,.02),layer('gong',.02,2.17,.23,.76,.015),
    layer('petal',1.41,2.7,.3,.95,.123),layer('break',0,1.47,.37,.7,.081))
