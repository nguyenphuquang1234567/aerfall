"""Re-render the Hard encounter stems with Stable Audio 3 Medium, MLX."""
from pathlib import Path
import subprocess
import os

root = Path(os.environ.get("SA3_MLX", Path.home()/"Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx"))
out = Path(__file__).resolve().parent / 'source'
cues = {
    'seed': (873241, 3,'Single delicate ice crystal forming in the air. One bright tiny crystal ding, high clear sparkle, very fine fizz of frozen dust falling, long airy echo.'),
    'skip': (873243, 2,'Very fast sharp whipping pass by, a blade sliding against ice from left to right with a searing glassy swish and short tail.'),
    'pierce': (873244, 2,'Thick heavy plate glass smashed with a hammer once, sharp immediate violent crack with deep bass thud, brittle crystal debris bouncing.'),
    'scatter': (873245, 3,'A shower of sharp thin mirror shards rattling and scattering on a stone floor in a large echoing chamber. Clear detailed broken glass debris.'),
    'skate': (873246, 3,'Close recording of figure skating, steel ice skate carves into solid ice, sharp scrape, long sweeping swerving glide, tiny ice crystals spray into the air.'),
    'summon': (873249, 5,'Deep eerie tonal whale-like call of a colossal living glacier heard from under a frozen lake, rising sub bass pressure and hollow icy whistling wind.'),
    'howl': (873250, 4,'Massive ice dragon roaring, a deep animal warning bellow breaking into an avalanche of snow rumbling through a large cavern.'),
    'torrent': (873251, 3,'A high pressure jet of frosty air blasting from a giant mouth, forceful rushing white wind, hissing steam and gritty ice granules in a short powerful burst.'),
    'nova': (873252, 4,'Single huge magical explosion of a glacier, immediate cinematic thunderous impact with extremely deep sub bass, powerful tearing high frequency icy shatter, falling rubble and echo into silence.'),
    'flower': (873253, 4,'Enchanted crystal flower opening, delicate ascending shimmering layer of small crystalline crackles and a single resonant glass bell fading gently into silence.'),
}
# Second pass. Recordings for the body of each sound, under the magic.
foley = {
    'cloth': (873254, 3,'Close microphone foley. A fast heavy canvas cape swung past the microphone once. Low weighty airy whoosh with a sharp fabric flap and a short tail.'),
    'carve': (873255, 4,'On location recording of an ice hockey player doing a sudden hard stop on skates in front of the listener. Crisp friction of blades scraping and cutting the ice. Short sharp shhhh sound, snow sprays.'),
    'wind': (873256, 4,'Natural sound of a single strong gust of blizzard wind rushing abruptly through a high alpine mountain pass, roaring low and rushing fast from left to right, dying away.'),
    'sweep': (873257, 3,'A large heavy object flying past a close microphone at great speed, powerful wind displacement, deep intense cinematic whoosh with doppler and a soft wind tail.'),
    'split': (873258, 4,'A very large frozen lake cracking apart, deep sudden resonant thundering fracture followed by crunchy cracking of hundreds of small chunks of ice tumbling. Natural field recording, extreme heavy bass.'),
    'avalanche': (873259, 5,'Field recording of a distant colossal avalanche rolling down an icy mountain into a deep valley. Continual low frequency dark rumbling with a gritty rolling texture and an immense reverberant tail.'),
    'beast': (873260, 4,'One long thunderous ferocious lion roar with low snarling tiger growl and rough guttural breathing, immense animal, echoing in a cavern. Focus on the heavy chest rumble.'),
    'rush': (873261, 3,'Loud jet of high pressure water bursting from a hose in front of the microphone. Thick dense explosive rush and hiss of turbulent spray, wide stereo recording.'),
    'crystal': (873262, 3,'A single delicate tap on a very thin wine glass with an exceptionally clear crystalline high metallic ring and a long, quiet, sparkling resonant decay, studio recording.'),
}
# Solstice. Hard attacks, dry first transients and short air tails.
foley.update({
    'driver': (981301,3,'A single huge steel pile driver smashes through a tiled stone floor. Very sudden deep metallic bang, massive bass slam with a rough ringing metal tail and bits of tile falling. Cinematic stereo foley.'),
    'anvil': (981302,3,'A massive forged steel sword hits stone once with extreme force. Sharp heavy clang, rich ringing overtones, low thud and gravel scattering, short decay. Close dry sound effect.'),
    'pressure': (981303,4,'Single enormous lightning strike at very close range. Instant sharp ripping explosive crack, the air tears open. A very powerful low thunderclap and short rolling subwoofer pressure, clean stereo recording.'),
    'jetcore': (981304,3,'Military fighter jet afterburner ignites with a tremendous blast. A dense sustained, harsh roaring and ripping sound, low churning bass, animalistic and trembling at full power. Camera at the runway.'),
    'splitrock': (981305,4,'An enormous rock shears in half violently in a mine. Heavy splitting crack and exceptionally bassy impact. Followed by individual pieces of stone debris crashing on the ground. Stereo location recording.'),
    'passby': (981306,2,'Three arrows whizz by the microphone in very fast succession at different speeds with sharp whistling snaps. Stereo close by.'),
    'rip': (981307,3,'An extremely fast low pass by a supersonic fighter aircraft, short ripping shock wave, doppler pitch shift then a deep sonic boom followed by a short roar, stereo.'),
    'fissure': (981308,3,'Massive sheets of tempered ice break apart in quick succession, a deep pressure bang, clear pitched cracks and cascading brittle shattering, sharp stereo details.'),
})
# Final blow and mirror punches. Keep the dry transients separate from the lake reflections.
foley.update({
    'fist': (981313, 2, 'Close recording of one extremely hard heavyweight boxing punch landing on a leather punching bag. Very sharp dry slap and a deep powerful low thump in the same instant, then silence.'),
    'slam': (981314, 3, 'A heavy sandbag drops onto a hard wooden stage with a very deep heavy thud, one small bounce, rustling of heavy fabric settling. Close dramatic dry stereo foley.'),
    'shear': (981315, 2, 'Single very fast katana slash with a bright blade whistle and a sharp chopping sound. Sudden short cutting swish followed by a rich metal resonance fading into silence.'),
    'spurt': (873284, 2, 'Wet foley, a sudden small burst of thick liquid squirting under pressure then splattering in little heavy drops onto a hard smooth floor. Very close dry stereo recording.'),
    'crack': (981316, 3, 'A massive sledgehammer punches clean through a thick plate glass window once with a huge sharp cracking bang and a shower of glittering shards tinkling on stone. Detailed field recording.'),
})
out.mkdir(exist_ok=True)
for name, (seed, sec, desc) in (cues | foley).items():
    target = out / ('polar_'+name+'.wav')
    if target.exists() and target.stat().st_size > 1024:
        continue
    print(name, flush=True)
    prompt = desc if name in foley else 'Cinematic fantasy video game sound effect, isolated clean stereo. '+desc
    negative = 'music, melody, song, speech, vocals, drums, singing, applause, clipping, distortion'
    if name in foley:
        negative += ', synth, digital effects, siren, cartoon, video game, laser, electronic, beeps, tonal sweeps, artificial'
    if seed>=981301:
        negative += ', water, splash, rain, bubbles, stream, hose'
    subprocess.run([root/'.venv/bin/python', '-u', 'scripts/sa3_mlx.py', '--dit', 'medium', '--decoder', 'same-l',
                    '--seconds', str(sec), '--steps', '10', '--seed', str(seed),
                    '--prompt', prompt,
                    '--negative-prompt', negative,
                    '--out', target], cwd=root, check=True)
