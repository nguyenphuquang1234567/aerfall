# Athanasia

Open [the standalone viewer](result/Athanasia-3D.html) or [the file guide](result/README.txt). The 300k Meshy remesh and the rigged game asset share a 4K base color. The texture pass preserves the rig and animation.

## Current 4K hair pass

See [matched cameras](result/Athanasia-Hair.png), [nine views](result/Athanasia-Hair-Views.png), [in-game close-ups](result/Athanasia-Hair-Game.png) and [combat](result/Athanasia-Hair-Action.png). Open the viewer and press G to inspect the rig. Press 4 for the back or 1 for a face close-up.

The hair pass starts from the released 4K files with the hand and earring fixes. The original hair pass painted a transverse braid across a smooth surface. The current pass follows the actual center folds and retains the sculpted twists above the bows. The in-game shader softens the second shadow across the long locks. Both levels of detail are checked against the hair selection.

Use the existing `work/record/athanasia/nb3/pre-hair` snapshot and the five `silk*` image jobs. To start on another copy of this specific release, run `hair_release.py snapshot` once before changing the assets. The snapshot never replaces an existing baseline. A rebuild uses the stored JPEGs, their JSON prompts, receipts, the fringe preview and the corresponding gray guides under `refs`. These are also in the ZIP under `Nano-Banana-3`. No API access is required to repeat the bake.

```sh
A=work/athanasia-texture
export TEXTURE_RUN="$PWD/work/record/athanasia/nb3"
P="$TEXTURE_RUN/.venv/bin/python"
"$P" "$A/hair_mask.py"
"$P" "$A/hair_surface.py"
"$P" "$A/hair_project.py"
"$P" "$A/hair_release.py" build
```

1. The graph cut excludes the face, ears and accessories. The last pass on mixed UV islands preserves the edges of the crown and ribbons.
2. The five Nano Banana 3 sheets cover the fringe, crown, lengths, undersides and temple twists. Each uses four calibrated cameras. `hair_guides.py` prepares the hair-only sculpt and can send a new job with the explicit `send` action. This is a paid generation step, separate from rebuilding.
3. The projection registers silhouettes and tests depth, angle and border distance. Each group of locks has preferred highlight views. Low-confidence areas take their base tone from adjacent points on the same surface. Curvature supplies the direction of the shaded ridges.
4. The UV solver fits bilinear samples across paired edges, leaving locked colors intact. `hair-verified.json` records seam residuals, SHA-256 hashes and changed pixel counts. `hair-scope.png` includes the UV padding. Assess the results on the actual model before installing.

After reviewing the staged assets, update the shared atlas, GLBs, viewer and offline game from the repository root. The install step refuses an unrelated version of any of the four inputs.

```sh
"$P" "$A/hair_release.py" install
node "$A/build.mjs"
node "$A/review.mjs"
npm run build
node work/standalone.mjs
"$P" "$A/hair_verify.py"
"$P" work/athy/audit.py
```

For the presentation, run `node "$A/hair_game.mjs"` with the Vite QA server on port 5257 or pass its URL including `?mode=athanasia`. Then run `node "$A/boards.mjs"` and `node "$A/film.mjs"`. The comparison uses saved renders in `pre-hair/viewer`. The original character boards use the two drawings in Downloads or PRINCESS_INPUT.

## Earlier full-character bake

The following recipe predates the hair repaint. Running deliver.py writes the earlier full atlas and static GLBs. Use a separate checkout for that reconstruction.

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
