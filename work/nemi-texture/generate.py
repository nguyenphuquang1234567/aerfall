import json
import os
import subprocess
from pathlib import Path

from asset import OUT, read, report, thumb, write


def job_image(name):
    # The initial receipts index raw JPEG responses through legacy .png paths.
    folder = OUT / "jobs"
    jpg = folder / (name + ".jpg")
    return jpg if jpg.exists() else folder / (name + ".png")


def verify_job(name):
    job = OUT / "jobs" / (name + ".json")
    subprocess.run(
        ["node", str(Path(__file__).with_name("gemini.mjs")), str(job), "--verify"], check=True
    )
    return json.loads(job.with_suffix(".receipt.json").read_text())


def generate(name, prompt, refs, ratio="1:1", size="2K"):
    folder = OUT / "jobs"
    folder.mkdir(parents=True, exist_ok=True)
    job = folder / (name + ".json")
    conf = {
        "name": name,
        "prompt": prompt,
        "refs": [os.path.relpath(x, folder) for x in refs],
        "ratio": ratio,
        "size": size,
    }
    if job.exists() and json.loads(job.read_text()) != conf:
        raise ValueError("New prompt or references. Choose a new job ID.")
    report(job, conf)
    subprocess.run(["node", str(Path(__file__).with_name("gemini.mjs")), str(job)], check=True)
    rgb = read(job_image(name))
    write(folder / (name + "-preview.png"), thumb(rgb, 1024))
    return rgb


def face():
    d = OUT / "refs/canonical"
    return generate(
        "face",
        """Precisely restore this damaged texture guide (first image) for a premium Japanese cel anime 3D game. The second image is the registered unpainted mesh for geometry only. Return ONE SQUARE front-view face-only diffuse texture plate with clean fine hand-inked linework and beautiful production finish. Keep EXACT camera, scale, framing, original eyes positions, eye sizes, chin and mouth positions from image one. The adult storybook witch has NO HAIR ON THIS TEXTURE LAYER. The whole forehead is plain warm porcelain skin except TWO complete very fine softly arched light ash taupe eyebrows, with pointed ends. Keep brows slender and elegant, feminine, gently playful. No bangs, no hat, no hair fragments on cheeks, no head accessories, no dark outline around head. Fill stray missing skin. Keep her original mischievous small CLOSED mouth upward smile and tiny nose, soft delicate peach blush on both cheeks, matching curved deep brown ink lashes with 3 fine pointed outer flicks, big round luminous midnight blue to turquoise sea-glass irises with honey gold four-point star pupils and small crisp matching white glints. Preserve original gaze directly at camera. Correct artifacts and asymmetric smears but do not redesign the face. Pure base color, NO environmental lighting, gradients only within painted eyes and subtle cheek blush, no cast shadows, no bloom, no rim light, no 3D shading. No extra lines or text. Keep original grey background and same crop.""",
        [d / "guide.png", d / "clay.png"],
    )


def eyes():
    return generate(
        "iris",
        """Local production cleanup for an anime game. Retouch ONLY the two eye interiors on this exact 1:1 texture plate. Keep the camera and facial landmarks pixel-perfect. Replace the rough mottled iris paint with exquisitely clean symmetrical cel anime jewels. Same dimensions, same colors and shape. Midnight sapphire upper gradient into luminous saturated turquoise lower crescents. Rich dark limbal rings. Centered matching small gold four-point star pupils, crisp white catchlights, tiny pale mint glints like hand painted storybook stardust. Perfectly clean porcelain whites, correct torn white sclera artifacts at corners. Fine smooth upper lashes with the same distinct tips, delicate clean lower lashes. Preserve all other original pixels, including BOTH slender brows, face contour, pale peach blush, tiny nose and smile. Plain bare forehead, absolutely NO hair, headwear or cast shadow. Preserve layout and background exactly. Output one complete square sheet like the input, no crop or zoom, no text.""",
        [job_image("face")],
    )
