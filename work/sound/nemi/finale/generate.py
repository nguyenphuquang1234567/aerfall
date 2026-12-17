from pathlib import Path
import subprocess, sys
root=Path(sys.argv[1]).resolve()
out=Path(__file__).resolve().parent
takes={
'score':(21,'Instrumental fantasy anime orchestral cinematic score in D major, delicate celesta music box waltz and warm soft string orchestra growing into beautiful soaring high violins and majestic French horns, enchanting heavenly fairy tale, sweeping emotional crescendo and triumphant luminous final chord, lush natural concert hall, no voices.'),
'nib':(3,'Foley close up quill pen briskly scratching across thick paper, three crisp delicate cursive strokes.'),
'leaf':(3,'Large old book opening, thick parchment pages rustle and rapidly flip in a flurry, crisp close up book foley.'),
'wing':(3,'Two huge powerful wing flaps rushing past the listener, layered rustling feather flutter, airy swoosh.'),
'star':(3,'Magical shimmering glass harp glissando rapidly ascending, bright twinkling high crystalline bells with a sparkling reverb tail, fairy magic sound effect.'),
'flight':(3,'Cinematic rapid smooth airy Doppler flyby, swift sweeping rush of wind past the listener, rich deep whoosh fading into air.'),
'stroke':(2,'Powerful fantasy slashing magic spell impact, sharp slicing descending fast whoosh cut and a crisp snapping thud with metallic resonance.'),
'chord':(6,'Single bright grand triumphant orchestral D major chord, lush full orchestra with horns cymbal swell soaring strings harp glissando and angelic choir, long resonant concert hall tail.'),
'bloom':(3,'A tiny star shoots down and bursts with a bright crystalline scattering chime, ice crystal impact then twinkling magical glitter, fantasy video game spell.'),
'fall':(4,'Epic descending falling star, eerie high whistling swoosh that swells quickly, wind being sucked in before a huge impact.'),
'close':(2,'One heavy leather bound book snapping shut at once with a very distinct short papery clap in an empty quiet library, close up foley.'),
'sun':(5,'Massive cinematic magic explosion, immediate immense deep epic bass slam, rich cascading thunderous rumble and wide reverberant aftershock, majestic fantasy game final impact.'),
'outro':(5,'A few quiet twinkling celesta notes of a tiny music box in D major, soft slow lullaby ending in silence.'),
'waltz':(20,'Dreamy fantasy film soundtrack, magical soft music box arpeggios answered by a lyrical legato orchestral string melody in a celestial waltz. Gentle opening swells into a majestic sweeping emotional orchestral climax with sparkling cascading harp and brass. Instrumental, serene fairy tale.'),
}
for i,(key,(length,prompt)) in enumerate(takes.items()):
 path=out/(key+'.wav')
 if path.exists():continue
 print(key,flush=True)
 subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(727152+i),'--prompt',prompt,'--negative-prompt',('lyrics, drums, speech, distortion, vocals' if key in ['score','chord','outro','waltz'] else 'rhythmic music, speech, words, clipping, distortion, noise floor'),'--out',path],cwd=root,check=True)
