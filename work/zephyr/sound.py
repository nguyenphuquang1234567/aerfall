"""Original Thiên Kính SFX. Run from the repo root, optionally naming takes."""

import os
import subprocess
import sys
from pathlib import Path

mlx = Path(
    os.environ.get("SA3_MLX", "~/Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx")
).expanduser()
raw = Path("work/record/zephyr/sound-v2/raw").resolve()
negative = (
    "music, voice, drums, ringing clank, metallic rattling, glass shattering, dishes, low quality, clipping"
)
# Duration, seed, prompt. Use separate recordings for motion, contact and
# the lingering reflection so a sword passing through air never scores a hit.
takes = {
    # Cut, bite and pressure. The low end has to speak in a fraction of a second.
    "rend": (
        3,
        456171,
        "Single powerful anime sword slash impact sound effect. Instant sharp tearing crack on a dense explosive body punch with deep bass, streak of energy slicing out into a short airy spacious tail. Punchy, hard hitting, close cinematic game sound design, pristine stereo.",
    ),
    "carve": (
        3,
        308118,
        "Fast katana slicing through a wet thick straw mat with tremendous force. One sharp whipping zip and ripping fibrous snap, very short, crisp close detailed sword slash sound effect, dry.",
    ),
    "burst": (
        3,
        526841,
        "A single cinematic gunshot from a powerful large caliber pistol outdoors, sharp explosive cracking report with heavy deep punch and short distant echo. Huge dynamic range, pristine recording.",
    ),
    "wallop": (
        3,
        814921,
        "Huge bass heavy fight punch sound effect, a very hard solid fast kick to the chest, extreme deep meaty thump and short dry crunch, up close movie sound design.",
    ),
    "fist": (
        3,
        821360,
        "Dry isolated impacts, a martial artist lands a series of fast vicious body punches, the leather slap hits at the same instant as the low powerful thuds. Fight scene foley.",
    ),
    "tear": (
        3,
        615268,
        "Very close, tight coarse canvas being ripped apart extremely fast in one pull, loud dry gritty tearing sound, crisp crackling fiber detail, studio foley.",
    ),
    "bullet": (
        3,
        175412,
        "A single extremely fast supersonic bullet passing within inches of the listener, sharp ripping sonic crack and zipping whistle, a sharp descending ricochet zooms away. Action sound effect in stereo.",
    ),
    "lash": (
        3,
        731284,
        "One violent bullwhip cracking like a thunderclap outdoors in an empty canyon, instant attack and a wide airy reflection. Realistic stereo field recording.",
    ),
    "bolt": (
        3,
        663499,
        "Single plasma cannon shot. Futuristic laser blast with an aggressive ripping electric snap dropping in pitch and a meaty explosive punch, tight bright tail echoing off canyon walls, detailed sci fi game sound effect.",
    ),
    "smite": (
        4,
        643297,
        "One devastating close thunderclap with a blinding sharp initial explosive crack and a powerful booming bass body, echoes rumbling far into the distance. Wide dramatic stereo recording.",
    ),
    "depth": (
        4,
        153018,
        "A single depth charge exploding beneath the ocean, brutal deep concussive bass hit fading into rolling subsonic pressure waves in the abyss, underwater sound effect, pristine rich stereo.",
    ),
    "breach": (
        4,
        517009,
        "Single huge cinematic explosion, massive initial blast rips open the sky and trails off into soft distant echoes across mountains. Punchy thunderous low end, bright ripping high frequency detail. Wide stereo.",
    ),
    "surge": (
        3,
        195516,
        "Single sci fi shockwave impact sound effect, hyper fast downward sweep into a huge deep sub bass hit, silky smooth pressure drop ends quickly in silence. Powerful dry cinematic low frequency effect.",
    ),
    # Air and edge. Single gestures, without a collision at the end.
    "silk": (
        3,
        137779,
        "Multiple short sharp katana swings cutting through the air, close dry foley, extremely fast thin airy swishing with a bright cutting edge and a hint of whistle.",
    ),
    "sail": (
        3,
        210338,
        "Several rapid whooshes of a heavy bamboo staff swung past the microphone. Deep compact air swishes, rich low midrange, powerful clear and dry martial arts sound effects.",
    ),
    "razor": (
        3,
        533190,
        "Razor sharp single blade swoosh swings very fast past the ear. Fast slicing hiss with a bright silky high frequency streak, very short tail. Isolated sword air movement sound effect.",
    ),
    "arc": (
        3,
        392351,
        "Whipping, electrically charged sword makes one powerful sweep through the air. Lush deep Doppler sword woosh that snaps down in pitch with a sharp crackling energy trail. Designed stereo sound effect.",
    ),
    "draft": (
        4,
        725155,
        "Sudden reverse whoosh. Gust of wind from far away sucked into a tiny point in a deep air vacuum, powerful accelerating rise and instantly cuts out at full volume, cinematic stereo sound effect.",
    ),
    "falling": (
        4,
        165882,
        "A jet screaming past overhead at incredible speed. Huge descending Doppler pitch dive, deep roaring rushing air tearing past, trails into the distance. Big clean stereo flyby sound effect.",
    ),
    # Light passing through the mirror. Use the pitched trails, not clashing steel.
    "line": (
        4,
        300824,
        "A brilliant single sustained shiiiiing as a sword is swiftly drawn from a scabbard, whispery razor scrape dissolving into one clear pure high ringing harmonic in a vast open space, cinematic sound effect.",
    ),
    "ray": (
        4,
        614655,
        "A magical beam of light flashes past in an instant. Bright upward pitch sweep trailing off into a high clear ethereal shimmering resonance, pristine wide stereo game sound effect.",
    ),
    "glide": (
        4,
        978135,
        "Sci fi force field powers up. Elegant resonant energy whine glides quickly up in pitch with an airy shimmering tail, wide stereo, clean video game magic sound effect.",
    ),
    "echo": (
        4,
        527316,
        "Long distance sonar ping, one stunningly pure high tone rings out with soft undulating echoes in a vast underwater space. Immersive clean stereo field recording.",
    ),
    "aura": (
        5,
        166408,
        "An ethereal magical portal opens into the heavens. A soft wind blooms into a huge radiant sustained choir-like vowel resonance in a vast hall, swelling and fading, a single unchanging luminous tone. Cinematic fantasy sound effect, immersive stereo.",
    ),
    "mist": (
        5,
        280498,
        "Sustained soft breathy female choir on a single long high 'ah' vowel in a vast stone vault, one steady pitch shimmering in infinite reverb, wordless isolated voices, gentle celestial halo sound effect.",
    ),
    # Sea and energy discharge.
    "current": (
        4,
        324078,
        "High voltage electricity arcing and snapping in very fast stuttering bursts, bright sizzling zaps and static crackling, harsh and dry, close stereo Tesla coil sound effect.",
    ),
    "brine": (
        4,
        251337,
        "Splash of a strong narrow jet of water cutting across a pool, bright crisp fast liquid spray streaming away with many tiny drops, very close clean stereo sound effect.",
    ),
    "foam": (
        5,
        553317,
        "A powerful ocean wave crashes over the listener, a thick roar then a long gentle hiss of white foam fanning out and receding to silence, immersive clear stereo recording.",
    ),
    "deep": (
        5,
        222162,
        "Hydrophone recording of someone plunging into deep water, a sudden rushing splash gives way to countless swirling bubbles rising past the microphone, hollow and muffled underwater.",
    ),
    "drift": (
        4,
        671442,
        "A dense swarm of tiny fluttering wings flaps extremely fast from one ear to the other and flies off. Close crisp detailed airy fluttering rushing sound, isolated stereo sound effect.",
    ),
    # Second session. Longer swipes and denser material for split-second cuts.
    "ripcord": (
        3,
        810277,
        "Multiple fast swiping sword slashes cutting through thick brittle bamboo with sharp crunchy rip and short deep body, close miked action foley, intense and physical.",
    ),
    "sunder": (
        3,
        772371,
        "One heavy fantasy sword impact sound effect. Dense explosive sharp shredding slash, extremely fast attack. Large thunderous bass slam and a short hissing energy tail. High impact action RPG sound design.",
    ),
    "rake": (
        3,
        930443,
        "Single close-up sword slash sound effect. Wet ripping crunch sliced through in a split second, brilliant sharp top end, short and vicious, isolated crisp visceral impact foley.",
    ),
    "rain": (
        3,
        240563,
        "Automatic rifle firing short bursts at an outdoor range far in the mountains, snappy cracks, tight punchy rapid impacts then echoes. Rich detailed cinematic stereo sound effect.",
    ),
    "lunge": (
        3,
        632853,
        "One powerful fast object whooshing past the listener, heavy air displacement, smooth soft low Doppler rush with a windy hissing edge. Trailer transition sound effect in wide stereo.",
    ),
    "cyclone": (
        3,
        152753,
        "Short broad rushing air swish from swinging a huge heavy battle axe, visceral, gripping tearing wind around your head, close up stereo cinematic effect.",
    ),
    "needle": (
        4,
        881052,
        "Ethereal energy slicing through time, an extremely thin bright zinging laser streak into a sustained sparkling high note in a cathedral. Airy long decay, luminous fantasy game spell sound effect.",
    ),
    "wisp": (
        3,
        650048,
        "Quick sword unsheathing, a single clean sharp shing sound with a clear piercing note receding smoothly into the distance, crisp fantasy ninja blade draw sound effect.",
    ),
    "reel": (
        4,
        393042,
        "Sound of a massive magical object phasing into existence, dark bass pulse exploding into fluttering wisps of high airy energy spiralling by at incredible speed, wide stereo cinematic sound design.",
    ),
    "gale": (
        4,
        302871,
        "A thunderous gust of wind racing toward you, swelling in power with deep rumbling pressure, sudden stop. Cinematic action whoosh sound effect.",
    ),
    "frost": (
        4,
        553814,
        "An entire frozen lake snapping in half. Deep brutal percussive crack, with a cascade of fine crisp splintering sounds traveling quickly away. Cold, forceful, wide stereo nature recording.",
    ),
    "powder": (
        3,
        962532,
        "A heavy firework bursting with a powerful instant BOOM into thousands of tiny crackling sparks late at night. Crisp bright stereo fireworks open air recording.",
    ),
    # Final pass. Pressure and sustained vowel for the ascent, a very
    # short bloom of steel and a flutter as the swords converge.
    "cavern": (
        4,
        900809,
        "A massive sudden deep low bass boom that punches you in the chest, heavy seismic weight, rumbling sub bass falling away into vast soft echoes. Trailer impact sound design, high fidelity stereo.",
    ),
    "piston": (
        3,
        418090,
        "The heavy air pressure thud of a massive industrial pile driver hitting the ground. Explosive sharp blast, very dense low mids and heavy punch, abrupt short decay. Isolated cinematic impact sound effect.",
    ),
    "veil": (
        4,
        578451,
        "A luminous choir of many soft female voices in a vast echoing hall singing a single sustained open ah vowel together, constant pitch, begins all at once then gently fades, angelic aura, isolated vocal effect without words.",
    ),
    "choir": (
        4,
        113812,
        "One powerful sustained warm AHH sound from a large mixed choir in a cathedral, one long unchanged note sung by the entire ensemble in unison. Epic fantasy heavenly sound effect, beautiful rich hall reverb, acapella.",
    ),
    "draw": (
        3,
        594181,
        "Fantasy greatsword unsheathed in one sudden instant, sharp sliding steel shhhhink, shimmering brilliant long harmonic resonant tail, dry and crisp cinematic sword draw foley.",
    ),
    "hilt": (
        3,
        456232,
        "Sword of light slashing once in battle, fast powerful metallic slicing impact trailing into an ethereal reverberant resonance. Short, bright sharp sound effect.",
    ),
    "seam": (
        3,
        253569,
        "Futuristic energy sword slash sound effect with huge explosive low end and a sharp high-pitched streak cutting through air, instant punchy attack and a bright sweet shimmering decay. Pristine stereo game audio.",
    ),
    "buffet": (
        3,
        278821,
        "Rapid mechanical fluttering sound of heavy fabric snapping in the wind, thwapping loudly, powerful rhythmic pressure waves recorded close up, sound effect.",
    ),
    "rapids": (
        3,
        491577,
        "A volley of a dozen arrows fly past the microphone, very fast consecutive whipping sounds cutting through the air one after another in a fraction of a second. Aggressive movie battle sound effect.",
    ),
    "piercer": (
        4,
        557733,
        "Explosive cinematic sword strike sound effect. Single jaw dropping impact starts with a razor bright slicing sound and explodes in a brutal thunder crack, receding into the distance. Action adventure video game sound design.",
    ),
}


def render(name):
    sec, seed, prompt = takes[name]
    out = raw / (name + ".wav")
    if out.exists():
        return
    print(name, flush=True)
    subprocess.run(
        [
            mlx / ".venv/bin/python",
            "-u",
            "scripts/sa3_mlx.py",
            "--dit",
            "medium",
            "--decoder",
            "same-l",
            "--seconds",
            str(sec),
            "--steps",
            "8",
            "--seed",
            str(seed),
            "--cfg",
            "1.4",
            "--prompt",
            prompt,
            "--negative-prompt",
            negative,
            "--out",
            out,
        ],
        cwd=mlx,
        check=True,
    )


if __name__ == "__main__":
    raw.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or takes:
        render(name)
