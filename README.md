# Aerfall

## Thiên Kính · the mirror sword

[Play offline](Aerfall-Thien-Kinh.html) · [Play without effects](Aerfall-Thien-Kinh-NoFX.html) · [Full combo](Aerfall-Thien-Kinh.mp4) · [Sound comparison](Aerfall-Thien-Kinh-Sound-AB.mp4) · [Live recording](Aerfall-Thien-Kinh-Live.mp4) · [Motion comparison](Aerfall-Thien-Kinh-Motion-Compare.mp4) · [E and F at half speed](Aerfall-Thien-Kinh-Air-0.5x.mp4) · [Animation viewer](work/zephyr-viewer/Zephyr-Anim-Viewer.html) · [Blender animation](work/zephyr/Thien-Kinh.blend) · [Blender effects](work/zephyr/Thien-Kinh-VFX.blend) · [Timing and tests](qa/zephyr/README.md)

Hold **J** or left click for three attacks. Steer **Q** to lunge between two mirrors. **E** launches Liora above the target. Tap **E** again at the apex to bring the three blades down early. **F** parries one incoming strike during the draw, restores Q and doubles the return hit. [**R**](Aerfall-Thien-Kinh-R.mp4) lifts Liora above the arena. She opens her free hand to spread six swords over the glass wings, then closes her fist to draw them into [Aster](qa/zephyr/aster.jpg) for the falling cut.

Select **Thiên Kính** in the armory or open the shortcut. The full combo lands 29 hits. [Still Water](Aerfall-Thien-Kinh-F-4s.mp4) takes 4.00 s plus brief pauses on contact. The earlier full combo video uses the original 4.50 s cast. [Training](http://127.0.0.1:5367/?style=zephyr) · [Boss Rift](http://127.0.0.1:5367/?style=zephyr&mode=rift) · [Expeditions](http://127.0.0.1:5367/?style=zephyr&mode=expeditions)

## Hải Táng · cutlass and grappling pistol

[Play offline](Aerfall-Hai-Tang.html) · [Play without attack effects](Aerfall-Hai-Tang-NoFX.html) · [Combo with sound](Aerfall-Hai-Tang.mp4) · [Movement study](Aerfall-Hai-Tang-NoFX.mp4) · [Blender source](work/undertow/Hai-Tang.blend) · [Timing and tests](qa/undertow/README.md)

Hold **J** or left click for the three-part combo. **Q** pulls Liora into a cut and reloads F if she parries on the way in. **E** swings from a cable into a spiralling dive. Steer the takeoff with **WASD**. **F** fires three times during a backflip, then detonates the crossed lines. Tap **Space** in midair during E or F to dodge without losing the combo. **R** drops a giant anchor and lets Liora shoot its core as she lands.

Select **Hải Táng** in the weapon menu or open the shortcut above. The local MP4s show the same 24 hits at 60 fps. The ultimate starts at 7.9 s. To play from source run `npm run dev -- --port 5358` and open [Training](http://127.0.0.1:5358/?style=undertow), [Boss Rift](http://127.0.0.1:5358/?style=undertow&mode=rift) or [Expeditions](http://127.0.0.1:5358/?style=undertow&mode=expeditions).

## Thiên Xích · the sky-measuring spear

[Play offline](Aerfall-Thien-Xich.html) · [Play without attack effects](Aerfall-Thien-Xich-NoFX.html) · [Gameplay with sound](Aerfall-Thien-Xich.mp4) · [Same combo without effects](Aerfall-Thien-Xich-NoFX.mp4) · [Silent half-speed study](Aerfall-Thien-Xich-0.5x.mp4) · [Blender source](work/skymeasure/Thien-Xich.blend) · [Timing and test notes](qa/skymeasure/README.md)

Hold **J** or left click for a thrust, a strike with the butt of the spear and a spinning kick into a diagonal stab. Try **Q** as the point comes down, **E** after the back thrust, **F** as the third dash lands and **R** as the spear retracts. **WASD** steers, **Space** dodges and **Tab** toggles tracking.

| Input | Ability | Cooldown | How it works |
| --- | --- | --- | --- |
| Q | Cloud Vault | 4 s | Plant the point and somersault over the target. Slip one incoming blow while inverted, then turn and stab back. |
| E | Three Roads | 6 s | Choose a flank, cross with the butt of the spear, then twist into a low rising thrust. Steer again before the last leap. Each of the first two low stances lets you break into a skill or dodge. |
| F | Wayward Needle | 8 s | Toss the spear, cartwheel back, catch it and drive both hands forward. Parrying one attack during the flip restores Q and makes the thrust hit 50% harder. |
| R | Burglary of Heaven | 19 s | Ride the extending shaft, balance on its cap, kick the weapon up and catch it in a backflip. Bring the sun down with the point. |

Choose **Thiên Xích** in Training, Expeditions or the Boss Rift weapon picker. Training opens in profile. Attacks keep your viewing angle even as you vault past a locked target. R follows the climb and plunge in one shot. Turn on **Reduce camera motion** in the pause menu for a wider view of R with less vertical travel. The two offline shortcuts need `Aerfall.html` and its numbered asset scripts in this folder. The MP4s are local review files.

Run `npm run dev -- --port 5297` for [Training](http://127.0.0.1:5297/?style=skymeasure), [No FX](http://127.0.0.1:5297/?style=skymeasure&noFX), [Boss Rift](http://127.0.0.1:5297/?style=skymeasure&mode=rift) or [Expeditions](http://127.0.0.1:5297/?style=skymeasure&mode=expeditions).

## Xích Nguyệt · split crescent blades

[Play as Liora offline](Aerfall-Xich-Nguyet.html) · [Play as Veyra offline](Vesperport-Xich-Nguyet.html) · [E and J → E → F with sound](Aerfall-Xich-Nguyet-E.mp4) · [E before and after, 0.5×](Aerfall-Xich-Nguyet-E-0.5x.mp4) · [Earlier training video](Aerfall-Xich-Nguyet-VFX.mp4) · [Combo, F and R at half speed](Aerfall-Xich-Nguyet-VFX-0.5x.mp4) · [Two views of the combo](Aerfall-Xich-Nguyet-Combo-2-goc.mp4) · [Night Watch](Vesperport-Xich-Nguyet.mp4) · [Timing and test notes](qa/lunarch/README.md)

Hold **J** for five ground attacks. The last cut lifts you into a separate four-hit air combo. Try **E** after the handoff, then **F** to keep flying. Steer with **WASD**. The camera keeps the horizon level through each pass and roll. Use **P → Reduce camera motion** for a steadier view of Moonfall.

| Input | Ability | Cooldown | Follow-up |
| --- | --- | --- | --- |
| Q | Crescent Pursuit | 5 s | Aim with the mouse or hold X or Z to throw up or down. Press Q again within 4 s to chase, catch and spin. The catch can parry one hit. Otherwise the ring returns on its own. |
| E | Orbit Breaker | 6 s | Steer a high throw, a low throw and a closing strike. Each throw hits going out and coming back. C changes targets where available. Cancel after any hit with a dodge or skill. |
| F | Gravity Waltz | 8 s | Ride for up to 5 s. X climbs, Z descends, J shoots and Space rolls. Press F to plunge or go straight into Q or E. |
| R | Blood Moon Rush | 20 s | Hold J to build up to 12 blades in 9 s. Space after a hit cuts through the target. Press R again to release Moonfall before the stance ends. |

Liora can select the weapon from the picker, cycle with **V** while training or exploring, or choose it before a Boss Rift duel. **Tab** toggles tracking. In Vesperport, **B** or **☾** switches Veyra between blades and grimoire. **V** calls the Night Watch. **C** cycles nearby Wardens.

For local development, run `npm run dev -- --port 5286` and open [Training](http://127.0.0.1:5286/?style=lunarch), [Expeditions](http://127.0.0.1:5286/?style=lunarch&mode=expeditions) or [Vesperport](http://127.0.0.1:5286/?style=lunarch&mode=sandbox). Keep each offline shortcut beside its main HTML file and matching asset scripts.

## Boss Rift · Ice Queen

[Play offline](Aerfall-Ice-Queen.html) · [Cathedral of Rime](Aerfall-Ice-Queen-Cathedral.mp4) · [Continental Divide and the ice dragon](Aerfall-Ice-Queen-Divide-and-Dragon.mp4) · [Both ultimates](Aerfall-Ice-Queen-Ultimates.mp4) · [All six attacks](Aerfall-Ice-Queen-Six.mp4) · [Timings and checks](qa/ice/README.md)

On **Normal**, step diagonally through the second **Continental Divide** warning. At 68% HP, **Cathedral of Rime** seals the lake in four narrowing aisles. Move between the six sword fractures, switch gaps when they rotate and hold the last aisle until the ice breaks. At 34%, **Crown of the Ice Dragon** begins. Draw the first three breaths to one side. Cross the two long sweeps along their short axes, then watch the previous two landing sites during the final blast.

[Play Ice Queen Hard](Aerfall-Ice-Queen-Hard.html) · [Practice at 18%](Aerfall-Ice-Queen-Winter-Solstice.html) · [Tornado in combat](Aerfall-Ice-Queen-Tornado.mp4) · [Close camera](Aerfall-Ice-Queen-Tornado-Close.mp4) · [Hard guide and checks](qa/ice/hard/README.md)

On **Hard**, the queen has 165,000 HP and deals 30% more damage. **Tornado** opens the fight. Sidestep four charges, then hold a gap between the six rays until the ice breaks. The ultimates trigger at 68%, 42% and 18%. During **Winter Solstice**, remember where the dragon strikes. Those two sites become your only shelter in the sword rain. Leave the second shelter before the six blades close.

## Boss Rift · Athanasia — The Princess Who Defied Fate

[Play offline](Aerfall-Athanasia.html) · [Open the local dev server](http://127.0.0.1:5189/?mode=athanasia) · [Full duel with sound](Aerfall-Athanasia.mp4) · [Footwork close-up](Aerfall-Athanasia-Footwork.mp4) · [A Queen’s Gambit](Aerfall-Athanasia-Gambit.mp4) · [The Inverted Palace](Aerfall-Athanasia-Palace.mp4) · [The Execution That Never Was](Aerfall-Athanasia-Execution.mp4) · [Story and spell timings](qa/athy/design.md) · [Build and test notes](qa/athy/notes.md)

Athanasia knows how the story ends. Help her tear out the last page.

[Play Hard](Aerfall-Athanasia-Hard.html) · [Practice the swan at 51%](Aerfall-Athanasia-Swan.html) · [Both new moves with sound](Aerfall-Athanasia-Hard.mp4) · [Arm comparison and Hard guide](qa/athy/hard.md)

On **Hard**, Athanasia has 201,000 HP and deals 30% more damage. **Wind-Up Waltz** turns the floor into a music box. Cross to the next gap on each beat and watch for the quarter turn. At 51% HP, **The Name He Forgot** turns the court into a lake. Move off each red feather as it locks. When the music reverses, retrace the three feathers in blue.

Choose **Boss Rift → Athanasia** and one of eleven weapons. Press **Enter** to begin, **Tab** to lock on and **Space** to dash. Move with **WASD**, attack with **J** or left click and use **Q E F R** for weapon abilities. Normal has three acts. Dodge two lunges and a sweep, outrun the roses, resist the pull of the black star and turn with the butterfly fan. At 68% HP lure three falling towers close together. Dodge as they lock on, then take shelter in each blue shadow as the palace fires through its windows. At 34% bait the swords onto two gold clasps. Leave the fracture and tap attack once when the prompt turns turquoise.

## Vesperport · Veyra sandbox

[Offline game](Vesperport.html) · [Play in preview](http://127.0.0.1:5191/?mode=sandbox) · [Gameplay with sound](Vesperport.mp4) · [NPC voice close-up](qa/vesperport/Voices.mp4) · [Spells, controls and checks](qa/vesperport/notes.md)

Play as Veyra and bring down five bell towers to restore daylight. Fly with F, climb with Space and descend with C. Drag to aim and press 1–6 to cast. Use 2 twice to steal and throw a carriage, or E to drive it. Press Q as a building falls, aim across the street and press Q again to send the rubble flying. Cast 3 to rebuild the street and revive the fallen. V calls the Night Watch. Tab opens the grimoire and 12 city challenges. Run `npm run sandbox` to rebuild the portable game and `npm run preview -- --port 5191 --strictPort` for the preview link.

[Boss Rift · T3 Preview](qa/t3/notes.md) · [Compare T2.5 and T3](qa/t3/faces.jpg) · [Orbit the faces](qa/polish/Profiles.mp4) · [Both introductions](qa/t3/Openings.mp4) · [Compare effects](qa/polish/vfx.jpg) · [Watch the highlights](qa/polish/Showcase.mp4)

## Boss Rift · The Mirror Court

[Challenge Veyra](http://127.0.0.1:5177/?mode=veyra) · [Sever the Seam · 60 fps](Veyra-Seam-Ink.mp4) · [Earlier trio](Veyra-Dark-Magic.mp4) · [Duel with sound](Aerfall-Veyra.mp4) · [Three-angle animation review](Veyra-Motion.mp4) · [Attacks, models and checks](qa/veyra/notes.md)

Veyra hid the moon behind a black mirror. Fight her across three phases, slip between flights of bats and shelter in the shadows of the mirrors. The encounter uses all fourteen active weapon styles.

## Boss Rift · Hard

[Challenge Ilyra](http://127.0.0.1:5177/?mode=rift&difficulty=hard) · [Mirelle](http://127.0.0.1:5177/?mode=clockrose&difficulty=hard) · [Sayo](http://127.0.0.1:5177/?mode=sayo&difficulty=hard) · [Nemi](http://127.0.0.1:5177/?mode=nemi&difficulty=hard) · [Veyra](http://127.0.0.1:5177/?mode=veyra&difficulty=hard) · [Midnight Orrery · practice](Aerfall-Veyra-Midnight-Orrery.html) · [Watch with sound](Aerfall-Veyra-Midnight-Orrery.mp4) · [Dark Flame](Aerfall-Veyra-Dark-Flame.mp4) · [Earlier Veyra Hard highlights](Veyra-Hard.mp4) · [Watch the first four encounters](qa/hard/Boss-Rift-Hard.mp4) · [Attack guide](qa/hard/notes.md)

Choose **Hard** on the Ilyra, Mirelle, Sayo, Nemi, Veyra or Athanasia title card for 50% more boss health and 30% more incoming damage. Each boss gains a new attack and casts an extra ultimate at 51% health. All fourteen active styles remain available. Pick **Normal** to play the original encounter.

Veyra’s **Witchfire Volley** sends twelve purple flames down in four bursts. When the camera returns, sidestep into the gap between the red marks. [Practice the attack](Aerfall-Veyra-Witchfire-Volley.html) · [Watch the cast](Aerfall-Veyra-Witchfire-Volley-Clean.mp4) · [Gameplay with sound](Aerfall-Veyra-Witchfire-Volley.mp4).

At **68% HP** on either difficulty, Veyra opens **Vesper Tempest** with two volleys of lightning, each hitting five marked spots, followed by ice swords. Step between the ice rows, sidestep the curved red path, escape the meteor and return to its crater for the last pulse. [Practice offline](Aerfall-Veyra-Vesper-Tempest.html) · [Watch the full dodge route](Aerfall-Veyra-Vesper-Tempest.mp4) · [See the lightning and sword damage](Aerfall-Veyra-Vesper-Tempest-Hits.mp4) · [Cinematic angles](Aerfall-Veyra-Vesper-Tempest-Clean.mp4) · [Timings](qa/veyra/effects.md#vesper-tempest)

At **51% HP** Veyra casts **Midnight Orrery**. Step into the silver overlap on the side you want to follow. Visit three positions, retrace the last two moves through narrower overlaps and escape both shadows when the silver disappears. [Watch without the HUD](Aerfall-Veyra-Midnight-Orrery-Clean.mp4) · [Timing and movement](qa/veyra/effects.md#midnight-orrery).

At **34% HP** Veyra casts **Dark Flame**. Dodge six volleys, enter the silver strip and leave before it burns. [Practice the final gate](Aerfall-Veyra-Dark-Flame.html).

## Boss Rift · The Floating Library

[Challenge Nemi](http://127.0.0.1:5177/?mode=nemi) · [The Final Page with sound](Aerfall-The-Final-Page.mp4) · [The last wingbeat](Aerfall-Nemi-Celestial.mp4) · [Eight moments from the spell](qa/folio/final-page.jpg) · [Timing and movement](qa/folio/final-page.md) · [Art, sound and checks](qa/folio/notes.md)

Nemi can bring anything she draws to life. A rabbit lands on its own paw print. A paper castle rises from the tiles. And somewhere between the covers of Lapin, her spellbook, a whale is trying to swim out.

Open **Aerfall.html** and choose **Boss Rift → Nemi**. Press **Enter** to start, **Space** to skip the opening, and **Tab** to lock on. Choose one of eleven weapons on the title card before entering. Coral ink shows where the next spell will land. A well-timed dash against an ordinary spell restores health and weakens Nemi’s guard. In The Final Page it simply avoids the hit.

| Spell | How to respond |
| --- | --- |
| Margin Hares | Keep moving after each of three paw prints appears. |
| Inkstrike | Sidestep the quill twice. The second stroke takes a new aim. |
| Dog-Eared | Stand in the blank crease, then leave it when the pages turn. |
| Pop-Up Keep | Slip inside the first ring of towers and then move away from the centre. |
| The Sea Above · Chapter II | At 68% health, two whales cross the library on different diagonals. Leave each marked lane. |
| The Final Page · Chapter III | At 34% in either difficulty, evade two ink strokes and two shifting fields of stars. Stand inside the blue eight-pointed star when the swallow dives. Move outside it when it turns coral. |

## Boss Rift · The Silent Eaves

[Challenge Sayo](http://127.0.0.1:5177/?mode=sayo) · [Practise An Alibi in Ink](http://127.0.0.1:5177/?mode=sayo&opening=ink) · [Watch the 13 s ultimate](Aerfall-Sayo-Alibi.mp4) · [Opening scene](qa/sayo/Sayo-Intro.mp4) · [Full duel with sound](Aerfall-Sayo.mp4) · [Frame sheet](qa/sayo/reel.jpg) · [Build and playtest notes](qa/sayo/notes.md)

The Last Nightjar opens her hand. A red bird takes flight. Keep an eye on the shadow she casts on the painted screen.

For a quick rematch, open **Aerfall-Sayo.html** beside the main offline build. Pick a weapon and press **Enter** to start at the third watch.

Open **Aerfall.html**, then select **Boss Rift → Sayo** at the top right. Press **Enter** to begin or **Space** to skip the scene. Move with **WASD**, look with the mouse, lock on with **Tab**, dash with **Space**, attack with **J** or left click, and use **Q E F R** for abilities. Choose one of eleven styles on the title card before the fight. The pause menu includes reduced camera motion.

| Attack | Counterplay |
| --- | --- |
| Red Afterimage | Step across the first seam. Move back into it as the two flanking cuts form. |
| Half-Light | Circle behind her first sweep and cross back before she pivots. |
| Silken Prison | Hold a gap between the three threads. Leave the central strip when the threads retract. |
| Broken Eave | Leave the landing mark. Dash through the expanding water ridge. |
| Ten Thousand Wings | At 68% health, follow three moving openings in the flock. Return to the centre strip for the collapse. |
| An Alibi in Ink | At 34% HP, cross to silver, change sides on the second fold and step inside the black bird before the shadow strikes. Finish all three without taking damage to break her guard for 2.75 seconds. |

A perfect dash through an ordinary hit restores up to 560 HP and damages her guard. Strike during her recovery to break it faster. A broken guard grants 48% extra damage. Save your ultimate for an opening between leaps, phase transitions and her two finishers.

## Boss Rift · The Clockrose Garden

[Enter Mirelle’s garden](http://127.0.0.1:5177/?mode=clockrose) · [Watch a full duel with sound](Aerfall-Mirelle.mp4) · [View the shots](qa/clockrose/reel.jpg) · [See the timings and tests](qa/clockrose/notes.md)

Mirelle stole a minute from midnight to keep her roses in bloom. Her butterfly key winds the entire garden, including the floor under your feet.

Open **Aerfall.html**, choose **Boss Rift**, then **Mirelle** at the top right. Use **Ilyra** in the same place to go back. **Enter** starts the scene and **Space** skips it. In combat, use **WASD** and the mouse, **Tab** to track the boss, **Space** to dash, **J** or left click for the combo, and **Q E F R** for skills. Choose one of eleven weapons before the opening scene.

| Attack | How to respond |
| --- | --- |
| Papillon Parade | Step into the gap between butterflies. Mirelle aims the second flock again. |
| Wind-up Kiss | Wait for the gold lane to lock, then sidestep the key. |
| Inside Out | Leave the rose, then return to the inner circle before the thorns erupt. |
| Keepsake | Keep moving as she marks five of your positions. Avoid retracing your steps while they detonate in reverse. |
| The Thirteenth Hour | At 68% HP, change sectors on each of three bells. Get inside the centre ring before the fourth. |
| One Last Wish | At 34% HP, hit Mirelle for 4,600 damage within 6.75 seconds. Breaking the cocoon gives you a 2.75 second opening with 48% extra damage. An intact cocoon hits the whole stage for 10,500 through a dash. |

Player ultimates pause the attack clock. Save yours for an opening between Mirelle’s leaps, phase gates and ultimates. Your weapon stays equipped throughout the encounter.

## Boss Rift · The Sunken Opera

[Enter Boss Rift](http://127.0.0.1:5177/?mode=rift) or open **Aerfall.html** and choose **Boss Rift** in the top bar. Hold **Alt** or **Option** to free the cursor if you are already playing. Switching modes starts a fresh session and carries over your selected style. The arena has its own stage, audio, boss, camera and encounter state.

[Play One Last Bow offline](Aerfall-Ilyra.html) · [Start at Movement III in Vite](http://127.0.0.1:5177/?mode=rift&opening=one-last-bow) · [Live dodge with sound](Aerfall-Ilyra-One-Last-Bow.mp4) · [Follow Ilyra’s hands and feet](Aerfall-Ilyra-Conductor.mp4) · [Timing and test notes](qa/rift/notes.md)

The tide took Ilyra’s orchestra. For ten seconds she brings them back. Seven masked cellists surface around the stage, and your footwork writes the final bars of their score. The practice link opens the ordinary weapon and difficulty menu at her last phase gate. Press **Enter** or tap **Enter Rift** to play it. Use the regular Boss Rift entry for the full duel.

Press **Enter** for the opening scene. **Space** skips it. Move with **WASD**, look with the mouse, hold left click or **J** for a combo, and press **Tab** to track Ilyra. Choose your weapon on the title card. Use **Q**, **E**, **F** and **R** to attack. Use your ultimate between Ilyra’s leaps, phase transitions and ultimates. Press **Space** to dash. A precise dodge restores up to 560 HP. It also drains her guard during normal attacks. Hit during her recovery to break that guard faster. A broken guard gives you 2.75 seconds to deal 48% more damage.

| Ilyra's move | Response |
| --- | --- |
| Silk Reprise | Move behind her. She reverses the fan on the second sweep. |
| Crossed Strings | Step between the three lanes, then cross the gap on the other axis. |
| Falling Keys | Keep moving. Each descending key locks a new position. |
| Riptide | Dash toward the moving crest as it reaches you. |
| Cathedral of Echoes | At 68% HP she drops bells through shifting lanes of stained glass. Change aisles after each toll. |
| One Last Bow | At 34% HP, leave the first red stave, then the second. Both return twice as wide. Move clear of both before the final chord. Dash invulnerability cannot block it. |

Press **P** for pause and the camera motion setting. After victory or defeat, **Fight again** skips the opening scene. **Return to Expeditions** starts a fresh trip.

## Expeditions

Open **Aerfall.html** in Chrome or start the dev server and play [Expeditions](http://127.0.0.1:5177/?mode=expeditions). The first input starts audio. The [gameplay reel](Aerfall-Expeditions.mp4) uses an instrumented Chrome session with live Web Audio. The recorder moves Liora between selected encounters to show the different regions quickly.

### The Shattered Choir

The island is roughly 380 metres across. Its roads form loops, and you can leave them. Click the compass to pause and open the atlas, or press **B** with Skyweaver and **G** with any other style. Click anywhere on land to pin a destination. The five waystones support instant travel outside combat. White chevrons mark paired wind currents. Press **X** near one to ride over a ridge, then press **X** again to drop early.

| Region | Field notes |
| --- | --- |
| Larkspur Downs | Watch for a Briarback lowering its head. Bait the charge into hard scenery to stun it. Mirthcaps can heal a nearby pack. |
| Petalwater Vale | Frostclaws strike twice and reach farther when stamping in water. Deal 2,200 damage during the Thorn Matriarch's bloom to interrupt its heal and expose it. |
| Rimeglass Pass | Use the pines to redirect charges. A flanking dash can break the Ivory Watcher's frontal guard during its windup. |
| Saffron Rift | Cinderfins circle the mesas and drop a staggered fan of fire. Keep moving until the third impact. |
| Choir of Storms | Walk north from the waystone. **T** at the court summons Vael early. The boss also wakes on a timer. Watch the ground for lightning lanes, alternating inner and outer rings and targeted storms. The second phase brings reinforcements. |

**Move the mouse to look around** while idle, running or holding left click. Click the scene or press **WASD** to capture the cursor. Releasing the last movement key keeps mouse look active. Hold **Alt** (**Option** on Mac) to use the interface. Opening the map or pausing also releases the cursor. If the browser denies pointer lock, free look works up to the screen edge. **Tab** toggles tracking. **C** selects another nearby enemy. Right-drag releases the lock. Dodge through an impact with **Space** to recover one second on the active style's four skills. **V** cycles through the eleven active styles immediately or queues a swap until recovery ends. Venom stays on each affected creature. Damage spreads to nearby enemies according to the move. Health recovers after six seconds out of combat. Defeat returns Liora to a regional waystone.

Event notices on the right can be selected to track them. Hold a sky breach for nine cumulative seconds, defeat the ambushers, intercept a rogue elite or repel two waves of an invasion. Events are optional and expire. The population starts with 87 normal creatures and four elite patrols across five habitats. New expeditions reroll patrols, timing and event locations. The landscape and principal landmarks are fixed. There is no saved progression or item economy.

The terrain, navigation samples and route definitions live in [atlas.js](src/expedition/atlas.js). [field.js](src/expedition/field.js) runs encounters and translates between the island and each ability's local coordinate system. The camera and hero use the same elevation samples. [landscape.js](src/expedition/landscape.js) lays out the habitats. [garden.js](src/expedition/garden.js) builds the branch and foliage geometry, batches plants by distance and shades the ground around their roots. Walking, dashing and knockback sweep against the same scaled trunks. [creature-rig.mjs](work/creature-rig.mjs) adds 7–32 weighted joints per creature to the seven Meshy source meshes during packing. The originals stay in work/meshy. [motion.js](src/expedition/motion.js) poses the exported skeletons in real time. The GLBs contain skins and bind poses. The movement and attacks are authored in JavaScript. [wildlife.js](src/expedition/wildlife.js) manages the actor pool and terrain warnings.

[See Briarback and Frostclaw move and Liora fall in close-up](Aerfall-Motion.mp4) or [watch the encounters, all seven creature falls and Vael’s attacks](Aerfall-Falls.mp4) with live game audio. The [animation notes](qa/expeditions/falls.md) cover the staged encounters, foot contacts, controls and test conditions.

Compare [all five regions](qa/expeditions/world-comparison.jpg) and [all seven creature effects](qa/expeditions/combat-comparison.jpg) side by side. Watch the earlier [creature and mouse-look reel](Aerfall-Monsters.mp4) with live audio. It stages one enemy at a time in its habitat. The [motion and effects notes](qa/expeditions/creatures.md) cover attack timing, render diagnostics and test scope.

Meshy T2.5 with N1 2K produced seven creatures and three buildings for 150 credits. Original references and prompts are in work/art, source GLBs and [task IDs](work/meshy/tasks.json) in work/meshy. Repack with `node work/pack.mjs briarhog puffcap iceclaw cinderfin warden hydra tempest windmill spire arcade`. Stable Audio 3 Medium generated 17 new stereo recordings locally with MLX, seeds 125634–125650. Each region has a loop. Events, creature tells and impacts play on the encounter timeline.

Run `npm test` to check all three modes and `node qa/ground-motion.mjs` to measure foot contact on the animated models. With Vite running, `node qa/field.mjs` captures each region and boss camera. `node qa/field-soak.mjs --timing` measures a boss encounter with a nearby sky breach and scripted phase changes. `node qa/field-offline.mjs` verifies the offline file with keyboard and emulated touch controls. Check free look with `node qa/mouse-look.mjs`, interrupted skills and falls with `node qa/falls.mjs` and boss motion with `node qa/vael-motion.mjs`. Record the animation reel with `sh qa/field-video.sh --falls`. Run `node qa/trunks.mjs` to verify rendered tree positions and hit a real trunk on foot and mid-dash. Capture the creature snapshots with `node qa/monster-motion.mjs`, `--no-bloom` or `--touch`. Record with `sh qa/field-video.sh` for the world or `sh qa/field-video.sh --creatures` for the monster reel. Use `npm run offline` to update the standalone file.

## Cloudspire Terrace

Open the pause menu or world map and choose **Training Grounds**. The [training link](http://127.0.0.1:5177/?mode=training) and legacy style-only links load the original terrace.

Watch [Fulmen](Aerfall-Fulmen.mp4), [Vela](Aerfall-Vela.mp4), [Kasane](Aerfall-Kasane.mp4), [Aporia](Aerfall-Aporia.mp4), [Cindermaw](Aerfall-Cindermaw.mp4), [Viridia](Aerfall-Viridia.mp4), [Vesper](Aerfall-Vesper.mp4), [Tideglass](Aerfall-Tideglass.mp4) or [Nightbloom](Aerfall-Nightbloom.mp4) with live stereo audio. The [glove close-up and two half-speed views of the sword combo](Aerfall-Grip.mp4) are silent.

Liora trains against an immortal clockwork fox. The combo counter shows the damage taken while the fox stays at 40,000 HP. Its arms turn with the target. It never attacks. The green health bar stays full during training. The thin gold bar shows ultimate recovery.

| Input | Action |
|---|---|
| Top-right style button | Open the weapon picker while idle |
| V | Cycle Viridia → Aporia → Cindermaw → Vesper → Tideglass → Nightbloom → Skyweaver → Kasane → Xích Nguyệt → Thiên Xích → Fulmen → Thiên Kính → Hải Táng → Vela → Viridia |
| WASD + mouse | Move and steer the camera |
| Left click or J | Hold for the active weapon’s combo |
| Mouse, wheel | Look around and zoom. Right drag releases tracking. |
| Hold Alt or Option | Show the cursor for menus and buttons |
| Tab | Toggle target tracking |
| Space or Shift | Dash along movement or facing direction |
| Q, E, F, R or 1–4 | Use the active weapon's skills in the order shown below |
| G | Cast Thunderweave with Skyweaver |
| Esc, H or P | Pause, controls, reset, reduced camera motion |
| M | Mute |

| Weapon | Q or 1 | E or 2 | F or 3 | R or 4 |
|---|---|---|---|---|
| Viridia | Adderkiss | Briarwell | Molting Veil | Reign of the Basilisk |
| Aporia | Parallax | Stolen Hour | Roche Limit | The Last Witness |
| Cindermaw | Lionstep | Drumfire | Kilnfall | Twin Suns |
| Vesper | Triplet | Bellgarden | Silkstorm | Midnight Aria |
| Tideglass | Twin Tides | Breakwater | Dragonspout | Ocean of Stars |
| Nightbloom | Rift Waltz | Astral Court | Lotus Spiral | Eclipse Requiem |
| Skyweaver | Slipstream | Frostbloom | Sunshower | Heavenfall |
| Kasane | Reedrunner | Counterfold | Scissor Gate | Six Views of Dawn |
| Xích Nguyệt | Crescent Pursuit | Orbit Breaker | Gravity Waltz | Blood Moon Rush |
| Thiên Xích | Cloud Vault | Three Roads | Wayward Needle | Burglary of Heaven |
| Fulmen | Cast & Call | Skyhook | Cross Peal | When Heaven Rings |
| Thiên Kính | Twin Reflections | Skylark | Still Water | The Inverted Sea |
| Hải Táng | Boarding Hook | Flying Dutchman | Crossfire | Dead Reckoning |
| Vela | Sounding | Crosswind | Keelhaul | The Sea Above |

Viridia is selected by default. To start training with a different style, append `?style=aporia`, `?style=cindermaw`, `?style=vesper`, `?style=tideglass`, `?style=nightbloom`, `?style=skyweaver`, `?style=kasane`, `?style=lunarch`, `?style=skymeasure`, `?style=fulmen`, `?style=zephyr`, `?style=undertow` or `?style=vela` to the game URL. Press V during an action to switch at the end of recovery. Press again before the action ends to cancel the swap. Skill cooldowns run separately. Dash is shared. Reset keeps the current style. Open the pause menu for the active moves.

On touch screens, move with the left thumbstick, drag the scene to turn and tap the combat icons. The larger blue icon attacks. Landscape gives the widest view of the wings.

## Web build

The runtime uses Three.js, WebGL 2, Web Audio and a DOM HUD. It runs locally with no Meshy or Stable Audio account required to play. Use Node 22.17 or a compatible version and npm for development.

```sh
npm ci
npm run dev
npm test
npm run offline
```

The dev server defaults to [localhost on port 5177](http://127.0.0.1:5177/). The offline command builds the static site under `dist/` and embeds the same local assets and fonts into `Aerfall.html` and its `Aerfall.assets-*.js` files. Keep all numbered asset files beside the game and its shortcuts. Serve the contents of `dist/` over HTTP for a conventional web build. Library and font notices are in `public/LICENSES.txt`.

## Combat and rendering

All times below are action seconds. A connected strike briefly holds simulation time, while the impact flash and camera kick continue in real time. The buffered input window is 360 ms.

### Fulmen · The Skybell

[Play offline](Aerfall-Fulmen.html) · [Training](http://127.0.0.1:5177/?style=fulmen) · [Combo with stereo sound](Aerfall-Fulmen.mp4) · [When Heaven Rings](Aerfall-Fulmen-Finale.mp4) · [Skyhook counter](Aerfall-Fulmen-Duel.mp4) · [Full Ilyra fight](Aerfall-Fulmen-Ilyra.mp4) · [Touch controls](Aerfall-Fulmen-Touch.mp4) · [Art, audio and checks](qa/fulmen/README.md)

The hammer can fight while Liora runs. Throw it past an enemy, then keep attacking to send it through the enemy from different sides. Steer each exit with WASD. Call the hammer to your hand or launch yourself after it. A chime rings when you catch it on the beat.

Keep the shortcut beside Aerfall.html and the `Aerfall.assets-*.js` files. From Viridia press **V** nine times in Training or Expeditions. Pick **Fulmen** before entering a Boss Rift.

| Input | Move | Hit times | Cooldown | Play |
| --- | --- | --- | --- | --- |
| J or left click | Three strikes | 0.174 / 0.186 / 0.319 | — | Sweep, backhand and turn through the air. With the hammer out, direct three remote passes. Each remote hit takes 0.34 s off F. |
| Q | Cast & Call | 0.318 out, 0.233 back | 2.75 s on recall | Throw, then Q again to call. Press attack during the glint from 0.153 to 0.411 s on the return. |
| E | Skyhook | 0.326, 0.821 | 4.48 s | Steer the arc. Above 1.75 m, absorb one dodgeable hit for a chime. At 0.469 s, attack or cast F to trade the dive for an airborne follow-up. |
| F | Cross Peal | 0.249, 0.543, 0.827 | 5.72 s | Rebound off two split conductors, then discharge from above. Press attack at 0.817–1.047 s to catch. |
| R | When Heaven Rings | 1.374, 2.575, 3.985 | 14 s | Strike the sky bell. Press attack or tap the scene during **Ring** at 1.79–2.49 s. The last blow deals 25% more damage and refreshes Q and E if it connects. |

A timed catch automatically queues a basic attack, takes 2.15 seconds off E and stores a chime. Both F and R spend up to three, gaining 13% damage per chime. Launch a follow-up attack above 0.52 m for 23% extra damage on that move, except R. Holding attack repeats the string. Release and press again for a timed catch or bell strike.

Try **Q → J → J → Q → J on Catch → E → F at the apex → J on Catch → R → J on Ring → Q → E**. To break off, dash after 0.16 seconds of a regular move. A flying hammer can return during the dodge.

### Vela · Bow

[Play offline](Aerfall-Vela.html) · [Training](http://127.0.0.1:5177/?style=vela) · [Combo with stereo sound](Aerfall-Vela.mp4) · [Full Ilyra fight](Aerfall-Vela-Ilyra.mp4) · [Duel excerpt](Aerfall-Vela-Duel.mp4) · [Expeditions](Aerfall-Vela-Field.mp4) · [Landscape](Aerfall-Vela-Touch.mp4) · [Portrait](Aerfall-Vela-Portrait.mp4) · [Art, sound and tests](qa/vela/README.md)

Vela turns the space between you and a brass anchor into a bowstring. A straight line rewards ranged shots. Step to one side and you can use the same line to escape. At the crest of a turn, hook your opponent and sling yourself around the corner.

Open the shortcut beside Aerfall.html and the `Aerfall.assets-*.js` files. From Viridia press **V** ten times in Training or Expeditions. Pick **Vela** on the Boss Rift title card before entering.

| Input | Move | Cooldown | How to use it |
| --- | --- | --- | --- |
| J or left click | Three draws | — | Strafe while firing. When the cable reads **Taut**, each hit gains 45% power and cuts 0.65 s from E. The third hit renews the anchor. |
| Q | Sounding | 3.7 s | Kick back and plant a brass anchor behind the enemy for six seconds. A miss leaves the previous line alone. |
| E | Crosswind | 4.95 s | Bank left or right with A or D. With no anchor you leave one at takeoff. Ride to the second hit or trade it for a hook at the first bell. |
| F | Keelhaul | 6.1 s | Vault along the cable. A hit moves the anchor to your starting foot. With no line you vault straight through the target. |
| R | The Sea Above | 15 s | Steer the landing with A or D. Tap J on the second draw when **Catch** appears. A successful final hit restores F and lays a fresh line. Casting from **Taut** also restores E on that hit. |

Try **Q → E → F on Hook → F on Return**. The first F bends around the target and refunds itself on contact. For 1.45 seconds the second F retraces the bend. A moving enemy can step out of that path. In Expeditions the ride also cuts through enemies along the way. Watch your angle around trees and walls. An obstacle between you and the anchor breaks the line.

For a different exit, steer **R** away from the original cable and catch the draw. **Hook set** banks a bend for the next F on that line, so you can attack from a new angle and still get a return. On touch, use the stick to steer and tap the scene on **Catch**.

### Kasane · Twinblades

[Play offline](Aerfall-Kasane.html) · [Start in training](http://127.0.0.1:5177/?style=kasane) · [Full combo with sound](Aerfall-Kasane.mp4) · [Ilyra duel excerpt](Aerfall-Kasane-Duel.mp4) · [Touch controls](Aerfall-Kasane-Touch.mp4) · [Art, audio and tests](qa/kasane/README.md)

Keep the shortcut beside Aerfall.html and all `Aerfall.assets-*.js` files. In Training or Expeditions, press **V** seven times from Viridia. In Boss Rift, pick Kasane before entering.

Hold **J** or left click to chain right, left and a double cut. Steer with **A/D** or the left stick during a stroke. Pull back to give ground. In Expeditions, **C** changes targets mid-combo. After a hit, tap an available skill, dodge or tap attack to leave a skill early. This gives up its remaining damage. Holding attack lets the last cut land and resumes the basic chain.

**Fold** rewards a return to the first side you cut. Look for the three small leaves by the enemy. Land another hit at least 60° around the same target within 2 s. When the leaves turn gold, get back within 24° of your first strike and hit within 1.85 s. Any basic or ordinary skill can close the fold for +640 damage and 1.4 s off Q. Changing targets or using R clears it.

| Move | Hits in action seconds | Cooldown | Control |
|---|---|---|---|
| Q · Reedrunner | 0.288, 0.438, 0.607 | 3.55 s | Curve into range with the cranes and chase through three cuts. |
| E · Counterfold | 0.156, 0.323, 0.536, 0.747 | 4.9 s | Sweep a flank behind two opening fans. Reverse direction between strokes. |
| F · Scissor Gate | 0.231, 0.462, 0.836 | 6.6 s | Release the stick for an assisted return on an open fold. Steer to override it. |
| R · Six Views of Dawn | 1.015, 1.330, 1.595, 1.838, 2.047, 2.233, 3.126 | 15 s | Unfold a six-panel painting in accelerating cuts and shear the sun in two. |

First try **Q → E → F → R** with no directional input. Wait for the third, fourth and third hits respectively before continuing. Then try reversing E to get back under your own power. Q, E and F leave Liora vulnerable. **Space** uses the shared dodge.

### Aporia · Magic staff

[Play offline](Aerfall-Aporia.html) with Aerfall.html in the same folder, [start on the dev server](http://127.0.0.1:5177/?style=aporia) or press **V** once from Viridia. Hold **J** or left click for three short strokes of the staff.

Cast **Q**, **E** or **F** once to let the spell complete on its own. A crystal note signals the moment the two diamonds meet. Press the same button again while it glows gold to release the spell early with a bonus. A second tap after 0.32 s but outside the gold window can still launch a normal cast early. Each cast spends one cooldown.

| Spell | Gold window | Hits in action seconds | Cooldown | What happens |
|---|---|---|---|---|
| Q · Parallax | 0.46–0.74 s | 1.086 | 3.4 s | Four bent light paths converge in a single hit. Gold adds 60% damage. |
| E · Stolen Hour | 0.58–0.90 s | 1.248, 1.697 | 6.4 s | The glass turns over, then shatters. Gold catches one dodgeable hit in the next 0.577 action seconds and adds up to 2,200 to the shatter. Cancelling the spell loses the stored hit. |
| F · Roche Limit | 0.74–1.04 s | 1.418, 1.902 | 7.2 s | Two stars collide. Gold strengthens the final impact by 20–100% based on the missing health of the primary target. |
| R · The Last Witness | Single press | 2.046, 3.186, 4.078 | 15 s | Land the last hit to gain Foresight. Your next Q, E or F releases instantly on gold, even if you change styles in between. |

The training dummy never attacks. Try **E** in a duel or in Expeditions to see the return damage. For less camera movement, choose reduced motion in the pause menu.

[Design, visual checks and profiling](qa/aporia/README.md) · [VFX comparison](Aerfall-Aporia-VFX-Compare.mp4) · [Desktop](Aerfall-Aporia-VFX.mp4) · [Touch landscape](Aerfall-Aporia-VFX-Touch.mp4) · [Touch portrait](Aerfall-Aporia-VFX-Portrait.mp4)

### Yozora · Archive

This style is inactive. Its [original recording](Aerfall-Yozora.mp4) and development assets are preserved here for reference.

| Input | Move | Hits in seconds | Cooldown | Effect |
|---|---|---|---|---|
| Q | Foxfire Weave | 0.431, 0.626, 0.843 | 3.65 s | Three spirits turn in from different directions. |
| E | Thunder Shrine | 0.581, 1.222 | 6.1 s | Leap back to 5.18 m if closer. A shrine gate slams down, then a bolt splits through the fox crest and branches across the ground. |
| F | Spirit Recall | 0.556, 1.285 | 7.9 s | A three-tailed fox crosses the target twice. Return damage refunds 2 s on both Q and E. |
| R | Night of Nine Tails | 2.23, 2.53, 2.83, 3.453 | 13.9 s | The guardian sweeps three tails at a time from the left, right and overhead, then dives into the target. |

[Watch E and R with sound](qa/yozora/Thunder-and-Tails.mp4), [compare the two versions at half speed](qa/yozora/Shrine-and-Guardian.mp4) or [inspect the contact frames](qa/yozora/Strikes.jpg). The new version is on the right.

Meshy T2.5 with N1 2K turned the [lantern concept](work/art/yozora.png) into a [16,238-triangle model](public/assets/yozora.glb). The [fox](src/guardian.js) is animated procedurally. Stable Audio 3 Medium generated [15 stereo takes](work/sound/yozora/generate.py) for the [in-game mix](work/sound/yozora/mix.py).

The scripts under [qa/yozora](qa/yozora) require the archived seven-style build.

### Cindermaw

[Start in training](http://127.0.0.1:5177/?style=cindermaw) or press **V** twice from Viridia. Hold **J** or left click for the three-hit combo. Each basic, Lionstep or Drumfire contact lights one of three Embers above F. Switching styles keeps the charge. Reset and falling in Expeditions clear it.

| Input | Move | Hits in seconds | Cooldown | Effect |
|---|---|---|---|---|
| Q | Lionstep | 0.325, 0.578 | 3.3 s | Close up to 9 metres with a two-beat lunge. |
| E | Drumfire | 0.221, 0.395, 0.572, 0.768, 1.129 | 5.6 s | Alternate four quick strikes and a rising finisher. |
| F | Kilnfall | 0.767, 1.062 | 6.8 s | Vault into a ground slam. Each Ember adds 27% to both hits. A complete miss preserves the charge. |
| R | Twin Suns | 1.87, 2.39, 3.14 | 14 s | Call two lion spirits across the arena and dive into their crossing point. Reduced camera motion keeps the shoulder view. |

The gloves share a [Meshy T2.5 model](work/meshy/cindermaw.glb) from the [original concept](work/art/cindermaw.png). One generation used 15 credits and produced 11,929 triangles with N1 2K colour. Repack with `node work/pack.mjs cindermaw`. The eleven stereo effects are Stable Audio 3 Medium takes from [seeds 374026–374036](work/sound/cindermaw/generate.py). Rebuild the trimmed effects with `python3 work/sound/cindermaw/mix.py`.

With the dev server running, `node qa/cindermaw/check.mjs` checks sockets, impacts, audio and reduced motion on desktop and emulated touch. `node qa/cindermaw/review.mjs` renders the action frames. `sh qa/video.sh --cindermaw` records the training sequence with game audio.

### Viridia

Chain **Q → E → F → R** for the full detonation. The pips above the dummy show how many stacks of Venom remain. The thin line drains as they expire. Each stack deals 64 damage every 0.8 seconds for 4.8 seconds of combat time. A new application refreshes the duration without interrupting the pulse rhythm. Switching styles keeps the status on the dummy. Reset or defeat clears it.

| Move | Hits | Duration | Cooldown | Effect |
|---|---|---|---|---|
| Basic chain | 0.324 / 0.36 / 0.566 in each cast | 0.572 / 0.633 / 1.058 | — | Each hit adds a stack, up to six |
| Adderkiss | 0.429 and 0.654 | 1.22 | 3 | Two arcs of sap add a stack each |
| Briarwell | 0.515, 0.874 and 1.28 | 1.862 | 5.8 | The first hit adds a stack. The pool doubles Venom pulses for four seconds |
| Molting Veil | 0.566, 0.786, 0.989 and 1.449 | 2.12 | 7 | Vault back to 4.6 metres if closer. The last hit doubles Venom, with a minimum of two and a maximum of six |
| Reign of the Basilisk | 1.395, 2.153 and 3.474 | 5.32 | 15 | Refresh Venom on cast. The last hit spends the stacks for 985 extra damage each, up to 5,910 |

The close-up temporarily hides the dummy during the reverse angle. Liora then moves to 3.74 metres from the target and the camera follows the basilisk as it rises and strikes. Reduce camera motion keeps a steady view. The finishing caption shows the bonus damage alone.

`src/viridiaPose.js` animates Liora and her orchid. The launches in `src/viridia.js` anchor each projectile to the jewel at release. `src/basilisk.js` joins a moving coil and neck to an articulated jaw and hood. The body, curling tendrils, airborne petals and splashes use 3D geometry. `src/viridiaShader.js` shades the liquids, bark and leaves. The aurora and bloom are screen effects.

### Vesper

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.311 / 0.32 / 0.513 in each cast | 0.564 / 0.602 / 1.025 | — | Pluck two single notes followed by a three-string flourish |
| Triplet | 0.407, 0.614 and 0.821 | 1.36 | 3 | Three butterflies arc in on separate notes |
| Bellgarden | Five at 0.182 intervals starting at 0.55, then 1.543 | 2.01 | 5 | Five hanging bells ring, converge and break into crystal fragments |
| Silkstorm | 0.534, 0.893, 1.252, 1.611 and 1.882 | 2.41 | 7 | A descending run across the lyre launches a rising spin and a spiral of wings |
| Midnight Aria | 1.39, 1.93, 2.47 and 3.422 | 5.18 | 14 | A five-note portrait, twilight, a giant moth unfolding and diving into a burst of petals |

The lyre floats beside Liora at rest. In a cast, her right index finger tracks the seven vibrating strings. `src/vesper.js` provides the pluck times, pitches and hit markers. `src/vesperPose.js` applies curved pose transitions and solves the right arm for the current fingertip position. Silkstorm creates room for the spin by moving back to 4.2 metres when close. Midnight Aria moves closer from long range. Its reverse angle temporarily hides the dummy between cuts so it cannot block the lens. Reduce camera motion keeps the over-the-shoulder view and the dummy visible.

`src/moth.js` builds the curved wing pairs, antennae and body. `src/vesperShader.js` animates the wing fold, veins, travelling highlights, glass and staff lines. `src/vesperFX.js` places those meshes and the ribbons in the depth-tested effects pass.

### Tideglass

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.278 / 0.301 / 0.518 in each cast | 0.56 / 0.61 / 0.97 | — | Alternate hands for two water bolts, then release a heavier third cast |
| Twin Tides | 0.439 and 0.736 | 1.27 | 3 | Two koi curve in from opposite sides |
| Breakwater | 0.613, 0.973 and 1.322 | 1.89 | 5 | Two waves fold toward the target, then a central spout erupts |
| Dragonspout | Seven at 0.158 intervals starting at 0.54, then 1.684 | 2.25 | 7 | A spiraling jet from the astrolabe builds to a final burst |
| Ocean of Stars | 1.45, 2.31 and 3.196 | 4.96 | 14 | A portrait cut leads into an underwater arena, two leaping koi and a plunging shockwave |

The astrolabe floats beside Liora and follows her turns with a delay. At close range, Breakwater and Dragonspout give her room to cast by moving her back to 3.69 and 4.83 metres respectively. Ocean of Stars draws her closer from long range. Reduced camera motion is available in the pause menu.

The action clock in `src/tideglass.js` drives contact sounds and damage. `src/tidePose.js` animates the floating prop, hands, fingers and body. The fish in `src/koi.js` have articulated bodies, scales, fins and tails that bend along their paths. `src/tideFX.js` and `src/waterShader.js` shape the wave crests, jets, spray, foam and moving caustics. The cinematic uses the same scene with underwater lighting and a camera path in `src/camera.js`.

### Nightbloom

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.226 / 0.252 / 0.46 in each swing | 0.55 / 0.59 / 0.91 | — | Wind up, reverse and spin into a heavy finish |
| Rift Waltz | 0.34 and 0.684 | 1.13 | 3 | Rush forward and open two diagonal rifts |
| Astral Court | Six at 0.125 intervals starting at 0.64, then 1.47 | 1.85 | 5 | Six blades descend around the target before a central strike |
| Lotus Spiral | 0.43, 0.766, 1.103 and 1.526 | 2.12 | 7 | Three airborne rotations and a bloom of folded rose petals |
| Eclipse Requiem | 1.94, 2.22 and 2.823 | 4.48 | 14 | Face close-up, stellar corona, crossed slashes, descending blade and shockwaves |

Each finger has three weighted joints. The right glove closes around a fixed palm socket in a forward grip. The forearm and hand rotate together through each attack. Time-based cubic curves carry momentum between poses, and the blade tip and base drive a ribbon that excludes the initial backswing. The same mesh is instanced in Astral Court and Eclipse Requiem. See `src/swordHand.js`, `src/swordPose.js`, `src/nightbloom.js` and `src/nightFX.js`. The scarf anchors sample three red cloth vertices from the posed collar each frame. Recheck the vertex indices with `node qa/sockets.mjs` if the packed character changes.

### Skyweaver

[Play Skyweaver offline](Aerfall-Skyweaver.html). Press **G** or tap the lightning icon to call four strikes down on a target within 15 metres. Each strike also hits nearby enemies within a 3.8 metre radius. The fourth hits hardest. You can dash after the first hit to escape and give up the remaining strikes.

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.19 / 0.23 / 0.39 in each swing | 0.48 / 0.54 / 0.79 | — | Shift weight, sweep a banked jade crescent, scatter gold fragments, spin through the finisher |
| Slipstream | 0.31 and 0.55 | 0.95 | 3 | Gather at wrists, rush forward, intersect two teal cuts, settle into a wide stance |
| Frostbloom | 0.53 and 0.78 | 1.33 | 5 | Crouch, rise, bring hands down, raise blue ridged crystals and curled petals, disperse shards |
| Sunshower | 0.615 through 1.48 | 1.86 | 6 | Leap, launch a staggered fan of gold feathers, land on the seventh impact |
| Thunderweave (G) | 0.68 / 0.88 / 1.08 / 1.32 | 1.94 | 7 | Draw a spark between the hands, strike right then left, lift both hands and drive the last bolt down |
| Heavenfall | 2.31 and 2.74 | 3.85 | 12 | Face close-up, 82 wing feathers unfurl, camera sweeps overhead, ground fractures and fire trails collapse |

The skeleton uses the Meshy running clip. In `src/gait.js`, distance travelled advances the pose and triggers alternating sounds at the measured left and right boot contacts. Both sounds come from separate footfalls in the same Stable Audio recording. Combat uses authored pose curves, model-space two-link leg IK, torso rotation, root motion, blended transitions and two lagging scarf streamers. See `src/actor.js` and `src/combat.js`. The ultimate camera is in `src/camera.js`.

The arena draws into a color and depth target. Effects use the scene depth for occlusion and contact fading. Custom curved surfaces, dynamic wrist trails and instanced 3D fragments use time-driven GLSL. The final pass composites thresholded bloom, shockwave refraction, color separation and a short exposure pulse. High precision color is used if the browser supports it. Touch mode reduces the render resolution budget and disables multisample antialiasing.

## Asset provenance

- Skyweaver's Thunderweave uses [local Stable Audio 3 Medium recordings](work/sound/skyweaver/generate.py). The [mixing script](work/sound/skyweaver/mix.py) blends fifteen stereo takes at their original pitch, with a short blast at each impact and a longer thunder tail on the last strike. See the [audio and timing checks](qa/skyweaver-thunder.md). Run `node qa/skyweaver-thunder.mjs` with the Vite server on port 5227 to capture the animation, game audio and hit timings.
- The built-in ImageGen tool created the original character, dummy, gate and island references, plus the distant sky panorama and paving texture. The original scene prompts are in [prompts.json](work/art/prompts.json) and [environment.json](work/art/environment.json). The portrait uses the character reference.
- Meshy generated the original four textured meshes and rig. See the original [task IDs](work/meshy/tasks.json). The character uses T2.5 and N1, with 31,236 triangles. The dummy, gate and island use T2 and N1, with 15,634, 13,648 and 9,657 triangles. Each generation cost 15 credits, plus 5 for rigging. The original exports are under `work/meshy/`. The game uses packed assets in `public/assets/`. Repack them with `node work/pack.mjs dummy gate island rig`.
- A second [Meshy rig request](work/meshy/fingers-request.json) used 5 credits with `include_fingers=true`. The raw [66-joint rig](work/meshy/fingers.glb) includes the hands and two new toe ends. [The packing step](work/finger-rig.mjs) transfers the finger chains and skin weights onto the existing body, retaining the calibrated run and scarf. The game uses 64 joints, including 30 weighted finger joints and ten finger endpoints. Rebuild locally with `node work/pack.mjs rig`.
- Fulmen uses [one Meshy T2.5 and N1 hammer](work/meshy/fulmen/request.json), a [painted storm horizon](work/art/fulmen-sky.png) and [20 Stable Audio 3 takes](work/sound/fulmen/generate.py) mixed into 17 cues. [The bell](src/fulmen/belfry.js) and [the thunderbird](src/fulmen/raptor.js) are built in 3D at runtime.
- Vela uses [a recurve](work/meshy/vela-request.json) and [Cetus](work/meshy/vela-cetus-request.json) from Meshy T2.5 and N1, a painted [inverted sea](work/art/vela-sea.png) and [20 Stable Audio 3 takes](work/sound/vela/generate.py) mixed into 16 game cues. See the [source and test notes](qa/vela/README.md).
- Kasane uses one [Meshy T2.5 and N1 model](work/meshy/kasane-request.json) held independently in each hand, a [gold leaf painting](work/art/kasane-dawn.png) on six hinged panels and [14 stereo Stable Audio 3 takes](work/sound/kasane/generate.py). The [build notes](qa/kasane/README.md) include the art sources, costs, seeds and live checks.
- Nightbloom was generated with Meshy T2.5 and N1 2K from this [original reference](work/art/nightbloom.png) and its [ImageGen prompt](work/art/nightbloom.txt). The result has 10,735 triangles against a target of 12,000. Generation used 15 additional credits. Repack it with `node work/pack.mjs nightbloom`.
- The Tideglass astrolabe uses Meshy T2.5 and N1 2K from the [koi reference](work/art/tideglass.png) and its [ImageGen prompt](work/art/tideglass.txt). Generation used 15 credits and produced 16,819 triangles against a target of 16,000. Repack the [Meshy export](work/meshy/tideglass.glb) with `node work/pack.mjs tideglass`. The animated koi are separate meshes authored in Three.js.
- Meshy created [Viridia](work/meshy/viridia.glb) from the [original orchid reference](work/art/viridia.png) and [ImageGen prompt](work/art/viridia.txt). T2.5 with N1 at 2K returned 16,517 triangles against a target of 16,000 and used 15 credits. Run `node work/pack.mjs viridia` to repack the web asset.
- The Vesper lyre frame uses Meshy T2.5 and N1 2K from the [original reference](work/art/vesper.png) and [ImageGen prompt](work/art/vesper.txt). The [GLB](work/meshy/vesper.glb) has 16,687 triangles against a target of 16,000. Generation cost 15 credits. Repack it with `node work/pack.mjs vesper`. The strings, bells and butterflies are authored in Three.js.
- The floor inlays, tree branches, foliage, railings, birds, scarf, combat effects and UI icons are authored in code. The distant sky uses a spherical environment texture.
- Stable Audio 3 Medium on MLX generated 12 original stereo WAVs and 9 additional Nightbloom takes, using the SAME-L decoder and 8 steps. [generate.py](work/sound/generate.py) contains the generation prompts and seeds. [mix.py](work/sound/mix.py) contains the trim and fade settings. The live Web Audio graph mixes the results with per-cue timing, pitch, stereo panning, a filtered low-frequency transient from the thunder recording, and a master compressor. Eight new samples were selected (draw, silk, clang, gale, bloom, eclipse, sunder, crash). Swing sounds follow the action clock, while the contact layers are triggered on hits. The six Astral Court contacts rise in pitch. The ultimate lowers the wind ambience during the cinematic. The output WAVs are in `public/sfx/`.
- Tideglass adds ten Stable Audio 3 Medium takes generated on MLX with seeds 125601–125610. The samples are rill, pearl, foam, surge, carp, current, oracle, undertow, deluge and harp. Casts use timed layers. A separate impact layer plays when a hit connects.

- Vesper adds eleven Stable Audio 3 Medium samples generated on MLX with seeds 125611–125621. Web Audio plays a pitched lyre sample for each string. A crystal crack, pitched bell and drum layer respond to confirmed hits. Wind, flutter, shimmer, harp, reverse cymbal, resonance and the final impact follow the action timeline.

- Viridia adds twelve Stable Audio 3 Medium samples generated locally on MLX, seeds 125622–125633. The cast sequence layers leaf swishes, fizz, a hiss, glass resonance, the creature call and a reverse swell. The wet hit, bubble pulse and final bass impact follow combat events.

## Verification

With the dev server running on port 5177 and local Google Chrome installed, run `npm run playtest` for the real-time input test. `npm run checkbuild` independently verifies the single-file game with the browser network offline, using keyboard and emulated touch controls. `node qa/boundary.mjs` samples near and far ultimate casts. `sh qa/video.sh` captures live Chrome frames and the Web Audio output, and uses FFmpeg to mux the clip.

Run `STACKS=1 node qa/viridia.mjs` to capture the full sequence with six stacks before the ultimate. Omit the flag to sample standalone casts. `node qa/tide-check.mjs --viridia` verifies the orchid, scarf, camera and fifteen contact sounds on desktop and emulated touch. Run `node qa/vesper-first.mjs --viridia` to time the opening combo on four page loads. Record live gameplay and stereo sound with `sh qa/video.sh --viridia`.

Run `node qa/vesper.mjs` for a Vesper contact sheet and `node qa/plucks.mjs` to check the fingertip against all 23 pluck markers at two distances. `node qa/tide-check.mjs --vesper` checks Vesper on desktop and emulated touch, including 21 contact sounds across the three basic attacks and four skills. Run `node qa/vesper-first.mjs` to measure frame intervals during the first combo across four new page loads. Record the game with `sh qa/video.sh --vesper`.

Run `node qa/tide.mjs` for a Tideglass contact sheet, `node qa/tide-check.mjs` for desktop and emulated touch checks including audio cues and reduced motion, and `sh qa/video.sh --tide` for a new Tideglass clip.

Run `node qa/inspect.mjs` to measure the scarf anchors in the eleven active styles and the sword hand offset, `node qa/night.mjs` for the Nightbloom effect phases, and `sh qa/video.sh --sword` for a new Nightbloom clip.

Run `node qa/hand-motion.mjs` to measure per-frame hand rotation and prop drift at 60 Hz, `node qa/hand-views.mjs` for close-up stills, and `node qa/combo-camera.mjs --video` for the slow-motion review. The review samples the live game at 120 Hz and encodes 60 frames per second with FFmpeg.

Run `node qa/gait.mjs` to check pose continuity, boot height at each footstep and offline frame times. The running and stopping demo [Aerfall-Run.mp4](Aerfall-Run.mp4) can be recorded again with `sh qa/video.sh --running`.

The character model and animation are original prototype assets. The cinematic uses the same playable rig and runtime effects. Performance varies with resolution and device. Touch checks use browser emulation.
