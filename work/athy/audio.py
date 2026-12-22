"""Generate the stereo source library locally. Pass the stable-audio-3/optimized/mlx directory."""

from pathlib import Path
import subprocess, sys

root = Path(sys.argv[1]).resolve()
out = Path("work/record/athy/audio2").resolve()
out.mkdir(exist_ok=True, parents=True)
takes = {
    "draw": (
        2,
        "A single elegant thin fencing rapier sliding out of its scabbard, high silver singing blade with a crisp metallic scrape and delicate ring, very close foley.",
    ),
    "fleche": (
        2,
        "Fast sword slicing past the ear, sharp metal zip and airy whip snap with a weighty attack. Single clean video game sound effect.",
    ),
    "riposte": (
        3,
        "Two steel sabers clashing extremely hard with a bright clang, a short scattering shower of ringing sparks over a deep impact. Cinematic close up foley.",
    ),
    "lace": (
        2,
        "A dancer spins, close up swish of heavy frilled fabric and silk skirts, realistic foley, short and crisp.",
    ),
    "heel": (
        2,
        "One high heeled shoe hits a hollow marble ballroom floor in a large hall, distinct sharp clack, short room echo. Foley.",
    ),
    "thorn": (
        3,
        "Thorny vines rapidly ripping through frozen ground, violent crackling creepers, fibrous wood twists and splinters. Foreground action game spell sound.",
    ),
    "bud": (
        2,
        "A small strange sharp glass flower pops open with a crisp brittle crackle, followed by a delicate crystalline chime.",
    ),
    "briar": (
        4,
        "Massive sudden violent rupture of wood and stone. Wide concussive explosion, sharp wood shrapnel scatters onto marble, rumbling debris, long decaying echo.",
    ),
    "void": (
        5,
        "A dark unstable gravitational vortex, deep pitch bending sub bass sucking all air inward with high ghostly harmonic whine rising into a vacuum, cinematic tension.",
    ),
    "crush": (
        3,
        "Single sudden pressure collapse. Dry and visceral cinematic sub hit paired with crushing metal, intense suction followed by a tight bass tail.",
    ),
    "nova": (
        4,
        "Enormous magical star going supernova, spectacular bright detonation crack and sweeping stereo noise with dense deep rolling thunder tail. Game audio.",
    ),
    "cry": (
        3,
        "Isolated majestic falcon screech piercing the open air with a faint long canyon echo.",
    ),
    "wing": (
        3,
        "A giant swan beats its powerful wings, two immense flapping sounds of thousands of feathers, thundering deep air movement, cinematic foley.",
    ),
    "quill": (
        2,
        "A volley of arrows narrowly whistles past at terrifying speed, sharp hissing air cut, short stereo whoosh.",
    ),
    "swan": (
        17,
        "Tragic fast orchestral Viennese waltz in three four time, beautiful expressive legato solo violin over urgent staccato strings with sweeping crescendos, emotional cinematic instrumental, ballet orchestra in a concert hall.",
    ),
    "harp": (
        4,
        "A fast ascending concert harp glissando rippling in a reverberant hall, glimmering fragile upper register with a long tail, clean stereo recording.",
    ),
    "surf": (
        4,
        "A tremendous wave curls and crashes over stone with a full stereo roar, explosive splash and foaming hiss, cinematic recording.",
    ),
    "lake": (
        5,
        "Quiet lapping lake water, ethereal distant bowed glass harmonics rise as ice begins to crack beneath the water. Atmospheric tension sound.",
    ),
    "shatter": (
        4,
        "A gigantic pane of ice explodes violently with a bright initial crack, thousands of delicate shards tinkle and fall in a hall over a low boom.",
    ),
    "coda": (
        5,
        "Single large orchestral fortissimo tutti hit in a minor key, brass strings and a huge cymbal crash, long dramatic hall decay.",
    ),
    "decree": (
        19,
        "Furious symphonic battle instrumental, enormous gothic pipe organ bass ostinato, urgent high strings, militant taiko and low brass roaring in waves, accelerating into an apocalyptic dramatic climax. No singing.",
    ),
    "iron": (
        3,
        "Rusty heavy iron chains whipping, tension snaps with a clattering metallic rattle, realistic loud close up.",
    ),
    "anvil": (
        3,
        "A massive guillotine slams into a steel anvil. Thunderous hard-edged clang with a deep rumbling impact tail in a huge chamber.",
    ),
    "toll": (
        6,
        "One enormous low dark bronze cathedral bell toll reverberates across a silent city, long ominous rich harmonic decay.",
    ),
    "tear": (
        5,
        "Metal twisting and ripping apart under enormous force, rising gritty grinding metallic shriek with warm low bass. Epic cinematic riser.",
    ),
    "heart": (
        2,
        "One distinct muffled deep heartbeat from inside a chest, lub dub, total silence before and after, isolated sound.",
    ),
    "end": (
        6,
        "Single cataclysmic thunderclap and roaring explosion, extremely deep massive impact with powerful high frequency crack and long natural rolling thunder across an immense space.",
    ),
    "dawn": (
        7,
        "Angelic high strings and glittering celesta resolving in a radiant soft major chord, emotional and hopeful final cadence. Concert hall decay, instrumental.",
    ),
    "palace": (18, "Epic cinematic instrumental orchestral chase in a vast ruined cathedral, frantic low string ostinato and descending violins, staccato horns, thunderous percussion. Accelerating desperate rising tension with sweeping majestic brass climax."),
    "invert": (5, "Immense stone cathedral being ripped from the earth and lifted into the sky. An almighty deep stone grinding creak, rattling masonry, powerful reversed wind suction with eerie rising crystal resonance. Cinematic stereo sound design."),
    "masonry": (3, "Massive stone column suddenly slams into a marble tile floor. Hard sharp impact layered with low bass, cracked marble shattering, tumbling rock debris that settles. Isolated film sound effect."),
    "prism": (3, "A gigantic stained glass window shatters with a sudden piercing crystalline shimmer and high speed rushing wind blast, resonant metallic glass shards tinkling to the ground."),
    "choir": (4, "Grand cathedral pipe organ, one terrifying sustained high minor chord with enormous deep bass, ringing upper harmonics swell to a huge crescendo, spacious reverberation."),
    "fracture": (3, "A giant heavy steel sword stabs through marble, a dry metal punch with booming bass and jagged rock fractures crackling rapidly away, pebbles clatter. Isolated foley close up."),
    "launch": (2, "An extremely fast and hard fencing sword lunge, slicing air rush then sharp whistling steel whip crack, short clean isolated foley effect."),
}
for i, (name, (duration, prompt)) in enumerate(takes.items()):
    if sys.argv[2:] and name not in sys.argv[2:]:
        continue
    p = out / (name + ".wav")
    if p.exists() and p.stat().st_size > 1024:
        continue
    print(name, flush=True)
    subprocess.run(
        [
            root / ".venv/bin/python",
            "-u",
            "scripts/sa3_mlx.py",
            "--dit",
            "medium",
            "--decoder",
            "same-l",
            "--seconds",
            str(duration),
            "--steps",
            "8",
            "--seed",
            str(91237 + i),
            "--prompt",
            prompt,
            "--negative-prompt",
            "speech, voices, lyrics, singing, clipping, distorted, beat loop",
            "--out",
            p,
        ],
        cwd=root,
        check=True,
    )
