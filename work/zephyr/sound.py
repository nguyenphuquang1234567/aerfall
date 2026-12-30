"""Run with the local Stable Audio 3 optimized/mlx environment. No sound from the reference."""

import os
import subprocess
import sys
from pathlib import Path

mlx = Path(
    os.environ.get(
        "SA3_MLX", "~/Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx"
    )
).expanduser()
raw = Path("work/record/zephyr/sessions").resolve()
raw.mkdir(parents=True, exist_ok=True)
# Render isolated physical sources. These are auditions. The edit list in
# mix.py decides which seed and which instant of a recording make the cut.
takes = {
    "cutlass": (
        3,
        762501,
        "A fast heavy broadsword slash cuts through leather armor with a short metallic zing and a hard ripping crunch. Powerful single cinematic sword hit, dry, clean close perspective.",
    ),
    "edge": (
        3,
        156470,
        "Sword fight foley, a heavy blade being unsheathed in one lightning-fast pull. Crisp steel scrape into a resonating blade ring, close, detailed, isolated.",
    ),
    "rip": (
        3,
        98783,
        "Fierce katana blade slicing through a bundle of wet bamboo, sudden sharp ripping slash with a hard woody crack and heavy thump, isolated close action movie foley.",
    ),
    "hack": (
        3,
        851309,
        "One extremely powerful axe chop into a tree trunk, thick resonant wood chunk impact, rich deep punch and crunch, high fidelity close microphone, dry.",
    ),
    "gut": (
        3,
        46803,
        "Massive martial arts body blow. Single close movie fight punch, huge weighty bass thump, bone snap, dry meaty impact with a short tail.",
    ),
    "clout": (
        3,
        119483,
        "Heavy boxing gloves thudding hard into a massive sand filled punching bag, deep tight impact and sharp leather slap in a large empty room, isolated foley.",
    ),
    "flick": (
        3,
        924843,
        "Three very fast sharp whip-like swishes of a thin metal rod through the air, clean close foley sound effects.",
    ),
    "gust": (
        3,
        54192,
        "One very fast powerful low whoosh past the microphone, a thick wooden staff swung at tremendous speed. Air displacement with a strong low-mid frequency whump. Isolated dry studio foley.",
    ),
    "swing": (
        3,
        128306,
        "Cinematic battle axe swing by, fast aggressive tearing rush of air sweeping left to right, short tight bassy whoosh with a sudden stop, detailed sound design.",
    ),
    "snap": (
        3,
        31289,
        "The crack of a heavy bullwhip in a large stone courtyard, single vicious crack with a whipping air swish and a short slapback echo.",
    ),
    "anvil": (
        4,
        109283,
        "Big forged steel hammer strikes a large steel anvil once, weighty clang and full-bodied shimmering ring decays, close clear recording.",
    ),
    "duel": (
        3,
        77781,
        "A greatsword is parried hard with a heavy steel blade. Sudden forceful metal clash, sharp metallic attack and rich deep ringing overtones trailing away into silence. Movie foley.",
    ),
    "shear": (
        3,
        145834,
        "Two heavy steel blades scrape against each other and slide apart, a bright short metallic rasp and lingering singing steel, close foley.",
    ),
    "shards": (
        4,
        736672,
        "A single large heavy pane of glass shatters violently into thousands of cascading glass shards, short sharp crunch then detailed sparkling debris raining on stone floor, high fidelity stereo.",
    ),
    "split": (
        4,
        827114,
        "Massive ice sheet breaking apart with a huge sudden deep cracking bang and brittle crunching ice crystals scattering across frozen lake. Cinematic stereo sound effect.",
    ),
    "crush": (
        3,
        863146,
        "A heavy boot crushes thick ice on concrete in one short powerful stomp, crunching and splintering, sharp detailed dry foley.",
    ),
    "slam": (
        4,
        438601,
        "A vault door slams shut hard. Massive metal impact sound effect with a deep sub bass punch, rattling steel and a long natural cavernous reverb.",
    ),
    "blast": (
        4,
        310921,
        "Enormous single cinematic explosive impact, violently ripping attack, extremely powerful deep bass blast, sharp crack, rolling low frequency thunder decay, huge open space, clean stereo recording.",
    ),
    "abyss": (
        5,
        605277,
        "Huge deep underwater pressure implosion, hollow atmospheric boom with slow descending sub bass rumble resonating in the abyss. Wide immersive cinematic sound design.",
    ),
    "breaker": (
        5,
        971230,
        "Ocean wave smashing into a rocky cliff, thunderous deep crashing wave with a wide spray of water and long fizzing wash receding, powerful close clean stereo field recording.",
    ),
    "sheet": (
        3,
        120372,
        "A heavy bucket of water thrown hard across a stone floor, sudden slap of liquid and scattering spray in stereo, very close dry splash foley.",
    ),
    "rush": (
        4,
        775093,
        "Massive cinematic reverse suction whoosh, rising rumbling air pressure swelling rapidly from silence to a violent abrupt cutoff. Deep and dark, wide stereo sound design.",
    ),
    "drop": (
        4,
        82519,
        "Huge fireball ripping through the sky past the listener, aggressive fast descending Doppler air blast, dark thundering flyby, cinematic sound effect.",
    ),
    "vault": (
        5,
        40911,
        "A single resonant strike on a huge ancient bronze temple bell, deep blooming overtone resonance fading into a cavernous stone hall, immersive stereo field recording.",
    ),
    "ice": (
        5,
        187023,
        "Deep eerie resonant creaking and pinging of a vast frozen lake captured by a hydrophone under the ice. Ethereal shimmering reverberation, stereo field recording.",
    ),
    "halo": (
        5,
        574813,
        "An enchanted crystal radiates energy with a deep shimmering ethereal hum rising and blooming into a powerful airy rush, luminous, very wide stereo magical sound effect.",
    ),
    "flurry": (
        4,
        800134,
        "Fine shards of metal raining onto marble in a cathedral, short cascade of bright tiny tinkling metal sounds with a smooth wide reverberant tail fading away.",
    ),
}
for take, (sec, seed, prompt) in takes.items():
    if len(sys.argv) > 1 and take not in sys.argv[1:]:
        continue
    out = raw / (take + ".wav")
    if out.exists():
        continue
    print(take, flush=True)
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
            "--prompt",
            prompt,
            "--out",
            out,
        ],
        cwd=mlx,
        check=True,
    )
