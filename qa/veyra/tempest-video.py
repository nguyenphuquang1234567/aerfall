"""Encode the continuous keyboard take and the supplementary 60 Hz camera pass."""

import json
import subprocess
import sys
from pathlib import Path

base = Path("work/record/tempest-v5")
stand = "--stand" in sys.argv
live = base / ("standing" if stand else "actual")
data = json.loads((live / "run.json").read_text())
frames = [
    (stamp - data["begin"], live / filename) for stamp, filename in data["frames"]
]
assert not data["errors"]
active = [x for x in data["timeline"] if x[1] >= 0]
start = active[0][0]
assert min(x[5] for x in active) == (9137 if stand else 18640)
if not stand:
    assert sum(k == "v_vt_music" and t == 0 for k, t, *_ in data["events"]) == 1
    assert sum(k != "v_vt_music" for k, *_ in data["events"]) == 25


def encode(clean):
    target = (
        "Aerfall-Veyra-Vesper-Tempest"
        + ("-Clean" if clean else "-Hits" if stand else "")
        + ".mp4"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        "60",
        "-i",
        "-",
        "-ss",
        str(start if clean or stand else frames[0][0]),
        "-i",
        str(live / "audio.webm"),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-threads",
        "6",
        "-crf",
        "15",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-af",
        "afade=t=out:st="
        + str((active[-1][1] if clean else frames[-1][0] - (start if stand else frames[0][0])) - .3)
        + ":d=0.27",
        "-shortest",
        "-movflags",
        "+faststart",
        target,
    ]
    if clean:
        # This pass runs on a fixed simulation clock. A delayed real-time
        # capture is still accurate for gameplay, but not for this insert.
        first = data["events"][0][2]
        drift = max(abs(now-first-t) for _,t,now,*_ in data["events"])
        assert drift < .04, f"Recapture live audio (drift {drift:.3f} s)"
        camera = base / "feature"
        logs = json.loads((camera / "run.json").read_text())
        assert len(logs["rows"]) == round(logs["duration"] * 60) and not logs["errors"]
        assert sum(r['beamWidth'] > 0 for r in logs["rows"]) == 120
        sequence = [camera / f"{r['k']:04}.jpg" for r in logs["rows"]]
    else:
        sequence = []
        lead = start if stand else frames[0][0]
        # The browser compositor timestamps each frame. Sample its output
        # on the audio clock to avoid accumulating drift from missed frames.
        j = 0
        for i in range(round((frames[-1][0] - lead) * 60)):
            t = i / 60 + lead
            while j + 1 < len(frames) and t > (frames[j][0] + frames[j + 1][0]) * 0.5:
                j += 1
            sequence.append(frames[j][1])
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as process:
        for path in sequence:
            process.stdin.write(path.read_bytes())
        process.stdin.close()
        if process.wait():
            raise RuntimeError(target)
    print(target, len(sequence))


encode("--film" in sys.argv)
