"""Edit transients on the spell clock and leave headroom for overlapping debris."""
from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
import numpy as np

source = Path(__file__).resolve().parent/'source'
dest = source.parents[4]/'public/sfx'
rate = 32000

def mix(name, duration, peak, *layers):
    bus = np.zeros((round(duration * rate),2))
    for clip, start, at, speed, gain, pan in layers:
        hz, x = wavfile.read(source / (clip+'.wav'))
        y = x[round(hz * start):].astype(float)
        if speed < 0:
            y = y[::-1]
        y = sosfilt(butter(2,35,fs=hz,btype='highpass',output='sos'),y,axis=0)
        y = resample_poly(y,rate,round(hz*abs(speed)),axis=0)
        offset = round(at * rate)
        y = y[:len(bus) - offset]
        y /= max(.00001, np.max(abs(y)))
        fade = min(round(rate*.15),len(y)//4)
        y[:64] *= np.linspace(0,1,64)[:,None]
        y[-fade:] *= np.linspace(1,0,fade)[:,None]
        bus[offset:offset+len(y)] += gain*y*np.sqrt([1-pan,1+pan])
    tail = round(min(duration*.27,.64)*rate)
    bus[-tail:] *= np.cos(np.linspace(0,np.pi/2,tail))[:,None]**2
    y = np.tanh(bus*1.37)
    wavfile.write(dest / ('v_'+name+'.wav'),rate,np.int16(y*32767*peak/np.max(abs(y))))

# clip, trim, offset, playback rate, gain, pan
mix('updraft',3.8,.49,('draft',.14,0,1.07,.78,0),('draft',.92,.5,1.37,.27,-.39))
mix('sparks',2.2,.53,('filaments',.038,0,.96,.64,.21),('filaments',0,.24,1.32,.46,-.4),('cinder',.07,.12,.89,.51,0))
mix('firmament',3.92,.66,('zenith',.31,0,1.13,.83,0),('draft',2.2,.1,.85,.37,0),('sear',.21,.29,.66,.23,.24))
mix('awaken',1.24,.56,('iris',0,0,1,.74,0),('filaments',0,.08,1.42,.51,0),('cinder',.12,.076,.92,.22,0))
mix('split',3.25,.82,('rupture',0,0,.89,.85,0),('iris',0,0,.74,.53,0),('fracture',0,.06,1,.42,.12))
mix('streak',.63,.57,('lance',.51,0,1.16,.8,.13),('sear',.071,.166,1.25,.42,-.27))
mix('meteor',1.43,.71,('masonry',0,0,.92,.85,.05),('fracture',.02,.023,1.19,.61,-.16),('echo',.08,.094,1.02,.48,.21))
mix('quarry',1.57,.71,('rupture',0,0,1.21,.74,0),('masonry',0,.04,1.17,.76,.23),('remains',.12,.113,1.23,.33,-.38))
mix('collapse',2.71,.89,('rupture',0,0,.75,.76,0),('fracture',0,.014,.85,.84,-.1),('iris',0,0,1.06,.4,.12),('masonry',0,.113,1.31,.41,.41),('echo',.11,.137,.83,.46,0))
mix('rubble',3.17,.49,('remains',.03,0,.79,.76,0),('masonry',.11,.32,1.17,.32,-.45),('cinder',0,.68,1.03,.36,.44))
mix('embers',2.2,.34,('cinder',.06,0,.74,.76,.28),('remains',.84,0,1.11,.61,-.25),('avalanche',1.69,.22,.86,.47,.13))
mix('landslide',6.4,.46,('avalanche',0,0,.79,.78,.03),('echo',.043,.12,.97,.58,-.32),('avalanche',.33,2.96,1.14,.67,.36),('sear',.11,4.28,.86,.18,-.16))
mix('breakair',1.04,.66,('airbreak',.068,0,1.15,.78,-.16),('lance',.66,.064,1.23,.38,.37))
mix('sear',.93,.57,('sear',.68,0,1.36,.78,-.07),('draft',2.94,.05,1.39,.44,.23))
