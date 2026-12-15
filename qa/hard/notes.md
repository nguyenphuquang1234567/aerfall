# Boss Rift · Hard

Choose **Hard** beside **Normal** before entering a rift. The left and right arrow keys work too. The setting travels with you between the four arenas and through a retry. Returning to Expeditions clears it. Direct links take the form `?mode=rift&difficulty=hard`.

Each boss now has 165,000 HP on Hard, up from 110,000. A hit costs 30% more health, rounded to the nearest point. Liora keeps 18,640 HP, all six fighting styles, and the same perfect dodge and guard break benefits.

The extra attack opens the fight and is due again every fourth cast. A phase change or linked combo can delay it. The two original ultimates still occur at 68% and 34%. At 51% the boss finishes her current move, returns to the centre and performs her new ultimate once. This stays within the second phase. A big player hit cannot skip that threshold.

## Reading the floor

Coral marks danger. Jade marks shelter during the new ultimates. Watch the countdown under the move name. Times below are seconds after the cast starts.

| Boss | Move | Hits | Response |
| --- | --- | --- | --- |
| Ilyra | Counterpoint | 1.24, 2.34 | Keep to the gap between the fans, then leave the middle as they fold. |
| | Requiem of Tides | 2.55, 4.51, 6.46 | Stand on a curved stave on either of the first two beats to shield the finale. Missing the other beat still hurts. If you missed both, dash through the final chord. |
| Mirelle | Pendulum Waltz | 1.36, 2.62 | Sidestep the brass pendulum. The second pass locks onto your new position at a right angle. |
| | The Hour in Bloom | 2.54, 4.27, 6.08 | As the hourglass flips, run from the outer ring to the inner ring and back out. |
| Sayo | Scarlet Knot | 1.34, 2.55 | Escape the triangle. Return inside or get clear of the outer band as the threads tighten. |
| | Burial of the Moon | 2.24, 3.67, 5.02, 6.66 | Change halves as Sayo cuts the moon. Leave both diagonal seams for her landing. |
| Nemi | Star Post | 1.32, 2.57 | Move away from the stamp and slip between its five rays. Take the next gap when the star turns. |
| | A Sky in Pieces | 2.61, 4.14, 5.63, 7.28 | Change tiles twice as the pages flip. Follow the mint cross when the book closes. |

[Watch all eight attacks with sound](Boss-Rift-Hard.mp4) · [Four ultimates](Ultimates.jpg)

## Production and verification

The existing character rigs play new pose tracks. The same encounter clock drives their windups, releases, floor markings, damage and stereo cues. Each arena loads its own sculpted effects and four new sounds. The four ultimates adjust the arena light and briefly widen the view. Reduced motion removes the opening camera roll and rise. The floor markings remain visible with bloom disabled.

Stable Audio 3 Medium generated the 16 original stereo takes locally. See [the prompts and seeds](../../work/sound/hard/generate.py) and [the transient and impact mix](../../work/sound/hard/mix.py). The game uses the 32 kHz files under `public/sfx/h_*`.

- `npm test` includes the original suite and the new damage, difficulty, timing, and defence checks.
- `node qa/hard/duels.mjs` plays all 24 Hard combinations in simulation through the normal movement and action interfaces. The controller knows the exact danger regions. Its win rate checks reachability and cannot estimate difficulty for a human player.
- With the development server on port 5177, `node qa/hard/check.mjs` tests the selector, sound buffers, poses and effect instances. An orthographic render also compares the shader danger mask against combat at points inside the arena. Add `--mobile` for an emulated 844 × 390 touch display with bloom disabled and camera motion reduced.
- `node qa/hard/motion.mjs` samples hand turns and planted ankles at 60 Hz with a fixed facing. It does not measure every contact during a moving fight.
- `npm run offline` builds Aerfall.html. Then `node qa/hard/offline.mjs` exercises the four openings, style switching, reset, and travel in Chrome with networking disabled.
- `node qa/hard/reel.mjs` stages each cast in the live renderer with automated movement. The recording uses Chrome frames and the game audio output. It skips the rest of each fight.
