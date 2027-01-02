"""Edit the stereo SA3 sources at their natural pitch. Envelope knots use seconds and linear gain."""
from pathlib import Path
from functools import lru_cache
import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt, iirpeak, lfilter, resample_poly

src = Path(__file__).resolve().parent
out = src.parents[2] / 'public' / 'sfx'
hz = 44100


@lru_cache
def load(name):
    x,rate=sf.read(src / (name + '.wav'),always_2d=True)
    assert rate==hz and x.shape[1]==2
    return x

def cut(name, start, shape, low=52, high=17700, offset=0, damp=.38):
    # Keep the stereo image, relative pitch and attack structure of each thunderclap.
    begin=round(start*hz)
    n=round(shape[-1][0]*hz)
    x=load(name)[begin:begin+n]
    x=sosfilt(butter(2,[low,high],fs=hz,btype='bandpass',output='sos'),x,axis=0)
    # Pull back the hollow low mids without thinning the initial pressure wave.
    x-=damp*lfilter(*iirpeak(275,.8,fs=hz),x,axis=0)
    env=np.interp(np.arange(n)/hz,*zip(*shape))
    y=x*env[:,None]
    return round(offset*hz), y

# Add a short pressure wave and a separate tearing sound to each thunderclap.
# Source, trim, level, band edges (Hz), duration and delay (seconds).
impacts = {
    'bolt': [
        ('barrage', .055, .41, 68, 15200, .149, 0),
        ('clap', .155, .68, 155, 17500, .177, .003),
    ],
    'echo': [
        ('blast', .061, .36, 63, 3800, .139, 0),
        ('crash', .241, .88, 345, 16300, .146, .002),
    ],
    'rip': [
        ('barrage', .414, .60, 54, 14500, .152, 0),
        ('detonation', .140, .41, 128, 15400, .145, .002),
    ],
    'split': [
        ('blast', .059, .57, 62, 3600, .22, 0),
        ('clap', .155, .78, 215, 17400, .25, 0),
        ('crash', .212, .74, 270, 16900, .78, .014),
    ],
}


def impact(key, x):
    for name, start, level, low, high, duration, delay in impacts[key]:
        n = round(duration * hz)
        i, j = round(start * hz), round(delay * hz)
        band = butter(2, [low, high], fs=hz, btype='bandpass', output='sos')
        y = sosfilt(band, load(name)[i:i+n], axis=0)
        env = np.interp(np.arange(n) / n, [0, .018, .26, .55, .79, 1], [0, 1, .98, .8, .31, 0])
        x[j:j+n] += level * y * env[:, None]

    # Keep the crack present on small speakers. Link the channels so
    # differences in the left and right echoes survive compression.
    t = np.arange(len(x)) / hz
    band = butter(2, [2600, 10400], btype='bandpass', fs=hz, output='sos')
    edge = sosfilt(band, x, axis=0)
    x += edge * (.69 * np.interp(t, [0, .075, .185], [1, .64, 0]))[:, None]
    energy = uniform_filter1d(np.mean(x * x, axis=1), round(.022 * hz))
    rms = np.sqrt(np.maximum(energy, .0008))
    gain = np.clip((.514 / rms) ** .82, .47, 4.8)

    # Release the first three strokes before the next bolt. The fourth
    # has time for a longer blast before settling back into the natural tail.
    if key == 'split':
        head = np.interp(t, [0, .013, .088, .147, .235, .335, .41], [1.19, 1.28, 1.13, 1, .65, .31, 0])
        tail = .85
    else:
        head = np.interp(t, [0, .005, .043, .077, .103, .132, .159], [1.18, 1.21, 1.04, .99, .71, .22, 0])
        tail = .42
    x *= (gain * head + tail * (1 - np.minimum(head, 1)))[:, None]

    # Smooth peaks at 4x sample rate before the shared Web Audio compressor.
    y = resample_poly(x, 4, 1, axis=0)
    level = np.abs(y)
    over = np.maximum(level - .54, 0)
    y = np.sign(y) * (np.minimum(level, .54) + .41 * np.tanh(over / .41))
    return .87 * resample_poly(y, 1, 4, axis=0)


def write(key, *layers):
    n = max(i + len(y) for i, y in layers)
    x = np.zeros((n, 2))
    for i, y in layers:
        x[i:i+len(y)] += y
    x *= .86 / np.max(np.abs(x))
    if key in impacts:
        x = impact(key, x)
    assert np.isfinite(x).all() and np.max(np.abs(x)) < 1
    sf.write(out / ('sw_' + key + '.wav'), x, hz, subtype='PCM_16')

# The perspective of the hillside recording runs under all four contacts.
# Its strongest returns line up with the third and fourth shock fronts.
write('draw',
    cut('gust',.37,[(0,0),(.12,.16),(.38,.46),(.51,.57),(.595,0)],100,7300),
    cut('leader',.17,[(0,0),(.071,.084),(.178,.29),(.31,.074),(.426,0)],1800,15200,.19),
    cut('prairie',.04,[(0,0),(.129,.17),(.281,.45),(.36,0)],145,11700,.26))
write('bolt',
    cut('overhead',.1,[(0,0),(.003,1),(.045,.89),(.124,.34),(.191,.17),(.35,.097),(.69,0)],63),
    cut('field',.408,[(0,0),(.004,.59),(.056,.46),(.149,.13),(.24,.05),(.55,0)],75,4300,.004),
    cut('mountain',.216,[(0,0),(.014,.71),(.118,.74),(.182,.49),(.25,0)],134,17000),
    cut('branch',.094,[(0,0),(.01,.72),(.035,.39),(.11,0)],3700,18000))

# Leave space for the next crack while reflections are still audible.
write('echo',
    cut('ridge',.283,[(0,0),(.003,.97),(.041,.82),(.083,.44),(.129,.22),(.19,.105),(.31,.082),(.53,0)],74),
    cut('leader',.84,[(0,0),(.008,.69),(.024,.5),(.061,.3),(.143,.078),(.21,0)],1150,17000),
    cut('mountain',.425,[(0,0),(.021,.82),(.085,.68),(.131,.35),(.158,.14),(.183,0)],97,17000))
write('rip',
    cut('stepped',.198,[(0,0),(.003,.75),(.042,.67),(.093,.32),(.167,.13),(.24,.09),(.43,0)],76),
    cut('branch',.234,[(0,0),(.003,.82),(.057,.37),(.112,.26),(.18,.17),(.243,.093),(.41,0)],210,18000),
    cut('mountain',.673,[(0,0),(.011,1.05),(.044,.91),(.132,.59),(.20,.38),(.224,0)],92,17000))

# Only the final stroke carries the full, receding mountain echo.
write('split',
    cut('front',.105,[(0,0),(.003,.69),(.047,.56),(.079,.37),(.134,.15),(.206,.13),(.39,0)],82,17300),
    cut('mountain',.889,[(0,0),(.01,1.04),(.24,.88),(.44,.59),(.704,.46),(1.16,.39),(1.53,.32),(2.05,.24),(2.55,.115),(3.08,0)],83,17100,0,.44),
    cut('leader',.243,[(0,0),(.003,.78),(.03,.56),(.083,.31),(.155,.17),(.37,0)],2200,18000),
    cut('prairie',.36,[(0,0),(.031,.47),(.19,.51),(.36,.37),(.87,.19),(1.38,.115),(2.41,0)],137,16000,.021))
