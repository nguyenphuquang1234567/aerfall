# Athanasia · The music box

[Challenge Hard](../../Aerfall-Athanasia-Hard.html) · [Practice the swan](../../Aerfall-Athanasia-Swan.html) · [Both casts with sound](../../Aerfall-Athanasia-Hard.mp4) · [Full duel](../../Aerfall-Athanasia-Hard-Full.mp4) · [Pose viewer](../../work/athanasia-texture/result/Athanasia-3D.html)

Open either shortcut beside Aerfall.html and its eleven asset files. Choose a weapon and press **Enter**. Hard adds 50% boss health and 30% incoming damage. It keeps the original four attacks and two ultimates. The three gates are 136,680 HP for the palace, 102,510 for the swan and 68,340 for the execution.

## Wind-Up Waltz

The key rises from the left hand and turns a garnet cylinder. Brass tongues draw the lanes and enamel quills spring up together. Stand between the red lanes and cross to the next gap after each snap. The cylinder swings through 90° after the second beat. Impacts land at 1.46, 2.68, 3.90 and 5.12 seconds. The teeth sink, the key retracts and the move ends at 6.09 seconds. Cooldown is 12 seconds.

## The Name He Forgot

Athy holds a crowned swan. A toy becomes a bird with a wingspan wider than the palace entrance. Its wingbeats push up sheets of water. Control returns at 3.72 seconds.

1. Place three red feathers close together. Each locks onto your feet 0.76 seconds before landing. Leave its outline before 5.22, 6.50 and 7.78 seconds.
2. At 8.12 seconds the music winds backwards. The bird folds its wings and dark lacquer spreads over the ivory feathers. Follow the blue marks in reverse order. Be inside them at 10.46, 12.25 and 14.18 seconds. Dashing through these hits outside the mark will hurt.
3. The last note breaks the wings into gold. Stay still to see what returns to her palm, or move to attack. Answer all six beats for a special line and a 2.75 second guard break. The cast ends at 17.32 seconds. Cooldown is 54 seconds.

## Arms and sleeves

![The original pose on the left and the corrected pose on the right, front and three-quarter views](arms-compare.jpg)

The elbow now folds toward the thumb. The arm rolls around its own bones to present the palm. The bell sleeve turns independently. The game and viewer share the same pose code. In the viewer, select **Trong game** and **Cúi chào** to inspect the invitation, or scrub either Hard animation. Spell props appear in the game. The [current mesh](notes.md#character) restores the original hands and keeps the 4K texture and dress design. The comparison above predates that change.

[Arm tests](arms.mjs) sample 30, 60 and 120 Hz. At 60 Hz the largest wrist angle during the invitation was 12.09°. The largest wrist rotation between frames in either new move was 2.50°. Sword grip drift stayed below 0.00001 world units. The [strain check](../../work/athy/strain.py) sampled 503,608 edges across 281 poses. The final sleeve adjustment reduced the peak length ratio in the swan cast from 2.93 to 2.59. Some local fabric stretch remains near the elbow.

## Sound and rendering

[Source takes](../../work/athy/keepsake.py) use local Stable Audio 3 Medium on MLX, SAME-L, eight steps and seeds 94210–94220. The [mix](../../work/athy/keepsake_mix.py) trims the transients, reverses the lullaby and exports eleven 32 kHz stereo cues. The last impact follows a 120 ms dip. The 48 Athanasia clips and the game model match the offline and Vite builds byte for byte.

The swan has 144 articulated wing feathers on desktop and 84 on touch. Ribbons follow actual feather tips. Water, trails and glints sample the existing depth buffer. Both moves reuse the HDR pipeline, selective bloom, impact pass, noise atlas and one light. Reduced motion keeps the play camera and softens secondary movement. The following values predate the hand restoration. They are isolated peaks sampled every 0.2 seconds by [budget.mjs](budget.mjs). Solid geometry counts toward total calls.

| Scene | Total draws | Effect pass | Active point lights | Desktop triangles | Touch triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Idle | 16 | 0 | 0 | 463,901 | 483,801 |
| Waltz | 22 | 2 | 1 | 539,575 | 541,563 |
| Swan | 21 | 3 | 1 | 680,688 | 566,956 |

The unpaused [keyboard run](play.mjs) with Nightbloom cleared all three gates and finished at 18,640 HP. That full recording predates the last sleeve adjustment. The short clips predate the restored hands and use the revised sleeve, real game sound and continuous playback within each move. Chrome on Apple M4 Pro averaged 60 FPS during both moves. The touch and portrait checks used Chrome emulation, including bloom off and reduced motion. The [combat tests](../athy.test.js) exercise all ten weapon styles.

To record the short clips with the dev server on port 5189 and FFmpeg installed, run these commands from the game directory.

```sh
TAKE=waltz VIDEO=hard/solo/waltz node qa/athy/play.mjs
TAKE=swan VIDEO=hard/solo/swan node qa/athy/play.mjs
TAKES=1 VIDEO=hard/solo node qa/athy/highlights.mjs
```
