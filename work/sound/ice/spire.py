"""Stable Audio 3 Medium, local MLX. Isolated effects for Cathedral of Rime."""
from pathlib import Path
import subprocess
root=Path.home()/'Documents/Codex/2026-12-02/st/work/stable-audio-3/optimized/mlx'
out=Path(__file__).resolve().parent/'source'
cues={
 'vault': (4,'A cathedral of glacier ice erupts upwards from a frozen lake. Tremendous sub-bass shifting ice groan, crystalline cracks rising into an enormous glassy resonant shimmer in a huge cavern.'),
 'chime': (3,'One large frozen crystal bell struck hard once, an immediate, sharp brilliant high glass chime with a long pure sparkling icy decay and silent end.'),
 'casement': (2,'Two gigantic heavy glass windows slam shut, immediate double crack and shattering ice spraying in stereo with a hard low punch and short decay.'),
 'judgment': (4,'A gigantic heavy steel sword strikes solid glacier ice. Instant massive sharp metal clang and deep thunderous slam, powerful bass pressure in a vast ice cavern. Resonating cold metallic tail decays.'),
 'ascend': (2,'Sudden upward swooping rush of cold wind like silk whipping past the listener, sweeping with the sound of sparkling ice crystals.'),
 'sunder': (3,'Tremendous fracture racing across a frozen lake from left to right. Deep booming pressure crack splits into sharp splintering glass and ice shards, powerful echo spreading wide.'),
}
out.mkdir(exist_ok=True)
for i,(name,(sec,p)) in enumerate(cues.items()):
    file=out/('spire_'+name+'.wav')
    if file.exists() and file.stat().st_size>1024: continue
    print(name,flush=True)
    subprocess.run([root/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(sec),'--steps','9','--seed',str(644293+i),'--prompt','Isolated cinematic fantasy video game sound effect, clean stereo. '+p,'--negative-prompt','speech, song, music, drums, vocals, melody, singing, distortion, clipping, audience, applause','--out',file],cwd=root,check=True)
