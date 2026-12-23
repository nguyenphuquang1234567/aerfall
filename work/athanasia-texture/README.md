# Athanasia

Open [the standalone viewer](result/Athanasia-3D.html) or [the file guide](result/README.txt). The 300k Meshy remesh and the rigged game asset share a 4K base color. The texture pass preserves the rig and animation.

## Rebuild locally from cached images

Run from the repository root with the original three files in Downloads or set PRINCESS_INPUT to their directory. TEXTURE_RUN defaults to work/record/athanasia/nb3. The recorded prompts, relative reference paths, image bytes and receipts in that directory must stay together. Use Python 3.12 and the packages in requirements.txt. The existing Three.js, esbuild, sharp, Playwright and Chrome installations are used for the viewer and presentation. The video encoder uses FFmpeg with libx264.

```sh
A=work/athanasia-texture
R=work/record/athanasia/nb3
"$R/.venv/bin/python" "$A/deliver.py"
"$R/.venv/bin/python" "$A/check_earrings.py"
node "$A/build.mjs"
node "$A/review.mjs"
node "$A/boards.mjs"
node "$A/film.mjs"
```

The offline bake verifies all nine Gemini image receipts. It never requests a new generation. It checks all original glTF buffer views, the original UV accessor and the decoded base color, and records hashes in verified.json. The film loads the unlit GLB. The viewer loads the lit GLB and previews both the base color and the original normal map.

## Generation and surface work

The shared Nano Banana 3 client lives in ../nemi-texture/gemini.mjs. Generation is separate from the offline build and requires GEMINI_API_KEY and ALLOW_NB3=yes. The recorded jobs use gemini-nano-banana-3.

1. paint.py builds the registered frontal face, a separate complexion plate and a front/back body pair. The eyes use one face layer.
2. layout.py increases the texel density for facial features on a second UV layout. project.py compares surface depth and orientation with each camera. It protects the face and keeps one winning source per texel.
3. views.py renders partially painted sheets for profile, side, quarter, high and low views. fill.py adds these observations in order.
4. locks.py isolates the fringe. retouch.py uses only the isolated hair plates on those strands. The eyebrows stay on the face and appear through gaps in the bangs. finish.py solves for unobserved surfaces using mesh adjacency.
5. polish.py and tresses.py correct jaw, lining, stocking and hair problems found in the first turnarounds. deliver.py matches iris hue to the sheet. export.py fills UV gutters, embeds PNG and preserves the original normal mapping on UV1.

6. earrings.py clears the earlier lobe and hair projections and reprojects only the four pendant color charts in a dedicated strip of the same atlas. A second glTF primitive holds two sapphire studs and two oval links. The original 300,000 triangles remain intact. check_earrings.py checks the new closed surfaces and tests contact between all three interfaces on each side against the exported triangles. The additional primitive shares the color texture and has no normal map.
7. Before export.py fills UV gutters, [hand_skin.py](hand_skin.py) shades both hands in the original mesh pose. It follows the angled cuff, finger valleys and nail beds across UV boundaries. The game no longer paints a separate wrist gradient. See the [comparison](../../qa/athy/hand-skin.jpg) and run `python3 work/athy/audit.py` after packaging the game asset.

The chart IDs and hand-tuned corrections are specific to this exact mesh. Changing topology requires new masks, layout and camera calibration. Work from a separate run directory for any new generation.
