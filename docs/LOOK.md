# CRATEFALL look bible

## Read receipt

One line per bible technique read before building in it
(`§ | API | starting values`).

- §10.4 | 16×32 log-luma target, `readRenderTargetPixelsAsync` every
  8th frame, eye multiplies exposure | key 0.16 mean, eye 0.65 to 1.7,
  0.7 s; hold in talk shots; judge albedo with the eye locked
- §10.3 | exposure before the peak-channel ACES; toe after output
  encoding | the eye scales `uExposure` only, grade untouched
- §2.6 | sky visibility per voxel by upper-hemisphere rays, read with
  `texture3D` | 10 rays out 15 m; fade to 1 outside the grid
- §2.6b | one eased interior switch | hemisphere, fog and exposure
  keep the room's own `InteriorLook`; the eye gets a range per room
- §2.8 | lamps baked on the CPU from the lamp list | pools narrower
  than twice their height; bake per room, the map has no walls
- §2.13 | wall light from baked lamps: a low-res 3D irradiance grid
  (`Data3DTexture`) per place, read in the lighting chunk | 1 m cells
- §2.5 | fill as light: the grid adds to `irradiance`, gated by sky
  visibility | no per-case terms
- §2.9 | sun desaturated, colour in the sky | sun and hemisphere stay
  on the colour script; the sky model colours the dome and the air
- §3.1 | analytic dome, WebGL `ShaderMaterial` | halo orange and
  small, horizon under 1.6, hot core disc
- §3.2 | one fog function in every material; sky, fog and far land
  read one set of colours | fog cap below 1; multipliers, no overlay
- §4.6 | wet floor in the `lights_fragment_begin` patch: gloss, darken,
  puddles | threshold 0.74 to 0.46, gloss 0.85 night, darken 56%;
  a floor joins by `YARD_GAO`, turf never shines
- §4.5 | dry ground keeps about 3% mirror | the march is weighted by
  gloss and a grazing term, nothing on dry stone
- §6.8 | the streak map mirrors lamps only | kept as it is; the march
  adds walls, figures and sky, the streaks lie on top
- §2.13, §6.10 | screen-space reflection; no `ssr()` on WebGL, so a
  march in the floor and water shaders through a half-size copy of
  the frame (rgb, eye depth in a) | 9 steps growing 1.5 from 0.11 m
  on medium, 14 on high; sky sheen where the ray misses
- §6.6 | water as a `ShaderMaterial` drawn over the frame copy;
  reflect off `mix(up, n, 0.45)`; write depth | bend 0.55 by metres
  crossed, absorb 0.5, 0.2, 0.24 a metre
- §2.4 | obscurance reads resolved depth | water writes depth, so the
  contact shade is worked on its surface, not the bed
- no entry (caustics) | a term on the sun in the lighting chunk:
  lines where two bent fields of the shared noise are equal, two nets,
  projected along the sun | core w/(w+d) squared, w 0.03 to 0.11;
  sun × (1 + 1.25 net − 0.22), gone at the bed's reach

## Remaster: where the loop stands

The method is `REMASTER-MANUAL.md`, an untested experiment: each
technique may or may not pay off, so every one gets the same view shot
before and after and one line here saying whether it did.

| Step | State |
|---|---|
| 1. Baseline | done: media set at `ed09b08`, reads below |
| 2. Declare | done: the ten lines below |
| 3. References | the Highland targets, `highland/targets/` |
| 4. Cameras | the 25 golden frames, `tools/golden.sh` |
| 5. Stage 0, then the groups | stage 0 tried and not adopted (below); a hundred and eight experiments by judgment |
| 6. Blind critic | thirty-eight rounds run, not passed (below) |
| 7. Fit the phone | not run: no phone to measure on; desktop draw cost against the baseline is below |
| 8. Proof | board published for the owner (target, before, now per hero frame), 2026-12-02; not signed |

### The look in ten lines

1. **Place.** The Proving Yard: a limestone and brass machine town in
   cold highland quarry country. It feels like the first morning of
   the best job you ever had: crisp, busy, and dangerous east of the
   wall.
2. **Style.** Painted light on solid forms: physical materials lit by
   rules an illustrator would set. One low key, shade that takes the
   sky's blue-violet, warm bounce off stone, a rim on every character.
   Faces are modelled and clean, never photographed.
3. **Keys.** Morning (peach, sun near 25°) and afternoon (amber) are
   held longest. Midday is the shortest key and the sun never climbs
   past 45°. Dusk is orange on purple. Night is navy with lamp pools.
   Storm is slate under one beacon.
4. **Hue and accent.** Warm limestone, brass and amber against a cool
   ridge and cool shade. Cyan is the one accent that glows by day and
   belongs to energy. Red on the ground means leave.
5. **Hero frames.** Arrival (02), the Plumb Heights vista (11), the hub
   (03), a fight at phone size (08), a close-up (05), night (06) and
   storm (17).
6. **Dials.** Realism 4, density 8, life 7.
7. **Skyline.** Every frame has a landmark on its skyline: the clock
   tower and the Mainspring in town, each band's own giant in the east,
   and the snowy ridge behind all of it.
8. **Machines.** Mass first: tracks, forks, pistons, rivets. One
   emissive core, the brightest point on the body.
9. **Words.** On sign objects, in one type family. Never pixel letters
   painted on a wall.
10. **Never.** A photo or a generated picture in the shipped game, a
    grey shadow, a noon sun, a flat sky card, a face in a second style.

### Baseline: which reads fail, by hero frame

The six reads are the manual's: light explained, every scale carries
information, air has depth, motion has weight, nothing breaks, somebody
chose. Read from `media/golden/now/` beside `highland/targets/`.

| Frame | Fails | What shows it |
|---|---|---|
| 02 arrival | air, scale | far hills one pale flat tone; pixel sign |
| 11 vista | light, scale, air | flat high sun; smeared, faceted rock |
| 08 fight | light, scale | noon; cliffs one colour a face |
| 05 close-up | scale, weight, breaks, choice | photo face, collar seam |
| 06 night | choice | holds up; pixel sign over the arch |
| 17 storm | air, scale | ridge a flat cut-out; rain at one depth |

Form comes first. The ranked gaps, by how much frame they fill:

1. The far ridge and hills: no structure, no planes of haze.
2. Cliffs and mesas: smooth bulges and facets with stretched texture.
3. The sun: too high in the daytime frames, so shadows are short.
4. The residents: photo faces on blocky bodies.
5. Signs: pixel lettering.
6. Mid-distance ground: one smeared texture, no ruts, stones or tufts.

### Experiments, one line each

Same camera before and after; "paid off" means a person can see it at
phone size without being told where to look.

| # | Technique (manual) | What was tried | Paid off? |
|---|---|---|---|
| 1 | Low sun (3) | Midday sun 59° down to 41°, frames 02, 08, 11 | No. 02 and 08 could not be told apart; 11's foreground fell into one flat brown shade. Reverted. The lever is the shade's colour and the forms, not the sun's height. |
| 2 | Words on signs (somebody chose) | Every wall and board word set in one family of drawn capitals, `src/world/lettering.ts`, in place of 3 × 5 block letters; frames 02, 06, 08 | Yes, at a glance: `media/remaster/signs-before-after.jpg`. All 96 signs changed through the one helper. |
| 3 | No generated picture ships (rule 10) | Loading screen: the painted town swapped for a frame of the game itself, the square at 08:12, `public/ui/loading-square*.webp` | Yes: nothing before the title now promises a look the game does not have. |
| 4 | One face style (nothing breaks) | Odell moved off his own photo-faced model onto the cast model every other resident wears | Partly: `media/remaster/cast-before-after.jpg` (old Odell first, then Odell, Voss, Brask, Pim's neighbour). The collar seam and the second style are gone and the givers read as one cast. The shared faces are still plain and the shoulders angular at this distance: that is model work, group F. |
| 5 | Far distance as real ground (46), terrain with a history (39) | The painted range cards replaced by a mesh range 215 to 610 m outside the zone, `src/world/vista/ranges.ts`: creased ridges, forest, bedded rock, snow by height, slope and aspect, its own clear-air haze | Yes: `media/remaster/skyline-before-after.jpg` (before above, after below). Peaks now stand behind the town and slide against the foothills as you walk. About 51k triangles in 12 sectors, no texture. Open: the foothills in front are still pale and smooth. |
| 6 | Light with a source and a job (lamps you can name) | Each western course given its own floods after dark, `src/world/west/nightlights.ts`: amber, cold white, warm white, teal, stadium white, pale blue, and low lanterns round the riding track. The pool each flood throws is baked as ground light (`addPool`) | Yes: at midnight the yards were one blue and are now told apart by colour alone, `media/remaster/night-west-before-after.jpg`. Open: the riding track's lanterns are points, its ground stays blue. |
| 7 | One material and one light key a room (sets that differ) | The vault's three middle chambers given their own wall stone, lamp colour, hung lamp ring and dressing, `src/world/vault.ts`: slate and blue-white, red brick and ember, cast shaft and signal green | Yes: `media/remaster/vault-rooms-before-after.jpg`. The four rooms were one grey hall; each can now be named from one frame. Their plans did not change. |
| 8 | Ground that somebody uses (marks of use) | The hoverboard park's bare slab painted as a club would: dashed lines, chevrons, hatched boxes, stencilled names, `src/world/west/park-paint.ts` | Yes on the slab itself: `media/remaster/park-paint-before-after.jpg`. From the far end of the park the paint is thin lines; the pad still reads pale at a distance. |
| 9 | The first frame is a composed shot (hero frame 02) | A new game opened beside the fountain, in a building's shadow, with the armillary crowding the left third. It now opens 22 m west on the street (`ARRIVAL` in `src/world/layout.ts`): the clock tower and its arch ahead, Odell ten metres off, the cobbles in morning sun. Returning to town still lands at the fountain | Yes, the largest single move on a hero frame so far: `media/remaster/arrival-target-before-now.jpg` (target, before, now). |
| 10 | Warm lamps against a cool night (hero frame 06) | The lamps' share of the night raised from 0.85 to 1.5 (`GRADE.lampNight`), the floods' throw cut to match | Partly: `media/remaster/town-night-target-before-now.jpg`. The gate's stone and the wet cobbles now take the lamps' gold; the frame is still bluer and emptier than its target, which has lanterns on every pier and a lit street beyond the arch. |
| 11 | A stand of trees to measure a hillside by (30) | The foothill firs doubled to 2,100 and allowed on steeper faces, to give the pale hill behind the board park a size | No. The hill a player sees there is the zone's own rim, not the foothills behind it; 80k triangles bought nothing in four views. Reverted. The rim's rock face is the open item. |
| 12 | Beds and joints on a rock face (27) | Stronger beds and water streaks in the terrain's rock, then crisp seams and joints on every foothill face (the north wall has them and reads well) | No, twice: the before and after frames could not be told apart. Reverted. The pale hill west of the board park is a 40° turf slope in the foothill mesh seen through haze: it has no rock face to band. It needs form (benches and cliff bands in the foothills' height function), not paint. |
| 13 | Dressing the open floor (row 12) | Cold slag spills on the Slagworks floor: flat dark plates with orange cracks, clinker and burnt ground under each, 70 and then 150 of them, no colliders | No, twice. Three fixed cameras could not be told apart from before; from a player's eye height a flat mark 15 m away is a few pixels tall. That floor's middle distance is already dense with ladles and heaps: the bare part is the terrain surface underfoot, a ground-material matter. Reverted. |
| 14 | Paint on a bare plate (row 12, critic 4) | The Physics Yard's plate: a bracketed bay per heavy crate, a dashed lane to each crate plate, a keep-clear box at the gate, a metre ruler down the south edge and a survey cross every five metres (`src/world/west/yard-paint.ts`) | Partly. Standing on it, yes: the lanes point at the puzzle and the ruler gives the plate a size. From the critic's camera at the entrance, three crosses and thin brackets; the first round at 10 cm line width showed nothing at all, so lines went to 14 to 18 cm (`media/remaster/yard-paint-before-after.jpg`). |
| 15 | Pools of light, not a wash (critic round 2, 4) | The board park's twelve flood pools baked from 9 m with a 20 m radius in place of 14 m and 34 m (`src/world/west/nightlights.ts`) | Yes. The slab was one even pale blue with no falloff; it now has a lit pool on the funbox, a darker foreground and a brightest point (`media/remaster/park-night-pools-before-after.jpg`). The other yards keep the wide pool: their frames did not draw the complaint. |
| 16 | Rock with more than one size (critic round 2, items 2 and 5) | Three changes to the rock round the zone's edge. The rim's crags take the wall's own pale stone in place of a darker blue-grey (`src/world/flora.ts`). The wall's stone is read a second time three times larger and mixed in by patches on the face, with stronger beds and water runs (`src/world/terrain.ts`). The foothills outside step into benches every 21 m (`src/world/vista/beyond.ts`, `benched`). | Partly. The crags paid off: the dark flat slabs laid against the wall are now its outcrops. The second reading breaks the 11 m repeat and gives the wall bands, a modest gain. The benches barely show through the haze from inside the zone. Experiment 12 tried beds here and was judged from the board park, where the rim is far away: the rim cameras used this time are the ones that show it (`media/remaster/rim-rock-before-after.jpg`). The wall is still one surface with no ledges that catch light: that needs geometry on the rim. |
| 17 | The residents' heads (critic rounds 1 and 2, item 1) | Four changes. Odell wears the hard hat of the target painting in place of the cap. The hard hat and the cap are built from about twice the sections (`art/people/folk.py`). A yellow fleck and a teal cast are taken out of the oldest skin study's brows (`art/people/clean_brows.py`). Resting lids lie a little lower over the iris, and each resident carries one brow slightly higher than the other (`src/entities/humanoid/fit.ts`, `rig.ts`). | Partly. The hat and the brow paid off: the close-up now has the target's silhouette, the hat reads as a pressed shell, and the brow no longer carries a coloured smudge (`media/remaster/odell-head-before-after.jpg`, `media/remaster/cast-faces-before-after.jpg`). The lids and brows are a small gain. The face itself is unchanged: the skin is still a photograph laid on a simple skull, and the jacket's shoulders are still flat planes. Reaching the hero's grade needs the skull's cheek and mouth forms re-cut and the brows built as hair, which this round did not do. |
| 18 | The thin places, second approach | Three places the first round of props did not reach. The Slagworks floor is changed in the ground material: pale ash, rusty clinker in drifts and dark cinder haul roads with a rut down each side (`src/world/terrain.ts`). The landing outside the Titan's hall gets a fitter's bench under a tool board, a waiting bench under the hall's notices, steam lines, stores and a painted threshold (`src/world/titan-landing.ts`). The backs of the Weapon Range, the Climb Yard and the Grapple Course get their stores: target butts, bales, arrow barrels, crash mats, rope, a ladder, cable drums (`src/world/west/yard-backs.ts`). | Yes for the Slagworks floor: shapes tens of metres across read from every camera where flat marks a metre wide did not (`media/remaster/slagworks-floor-before-after.jpg`). Yes for the landing: both walls and the floor now carry something (`media/remaster/titan-landing-before-after.jpg`). Partly for the course backs: the edges are furnished, but the pads themselves are wide plain sand and a camera standing mid-pad still sees mostly sand (`media/remaster/yard-backs-before-after.jpg`). |
| 19 | Cliffs with steps (critic round 3, item 1) | The drawn ground of the east half's cliffs is stepped into 11 m beds, a narrow tread and a tall riser, on faces steeper than the hero can stand on. The heights the game walks on and collides with are unchanged (`src/world/terrain.ts`, `shown`). | Partly, and small. A first setting stepped every slope over 31 degrees and gave the Slagworks mountain clear ledges, but the hero sank to the shoulders where such ground is walkable. Limited to faces past 52 degrees, only the steepest parts step (`media/remaster/cliff-steps-before-after.jpg`). Real ledges need the walked heights changed too, which changes where a player can climb: an owner's call. |
| 20 | A look, not a stare (critic round 3, item 2) | In a conversation a resident looks a third of the way from the lens toward the hero, the eyes shift a little every few seconds, the lids rest lower while attending to someone, and no two lids rest alike (`src/systems/npcs.ts`, `src/entities/humanoid/rig.ts`). | Partly. Less white shows over the iris and the gaze is off the lens (`media/remaster/odell-eyes-before-after.jpg`). The eye itself is still a large flat ball in a simple socket. |
| 21 | Warm pools on cool ground (critic round 3, item 4) | The board park's twelve flood pools are warm (`0xffd49a`, not near-white), half again as strong and 17 m across in place of 20 (`src/world/west/nightlights.ts`). Experiment 15 changed the pools' shape; the moonlight still drowned them. | Yes. The slab now has warm ground under each mast and moonlit blue between (`media/remaster/park-floods-before-after.jpg`: before, after, then standing in a pool). From the critic's camera the middle of the slab is still blue; the pools show at its sides. |
| 22 | Used ground on the plain pads (row 12's leftover) | The Weapon Range and the Climb Yard get the Slagworks' approach, in the ground material: damp earth beside dry, trodden tracks that wander between the fittings, a scuffed ring at the dummies and the target rush, chalk dust at the foot of the climbing towers (`src/world/terrain.ts`, `used`). | Partly. The sand now has two tones and dark tracks across it (`media/remaster/pad-ground-before-after.jpg`: range before and after, climb yard before and after). The tracks follow noise, not the routes between the fittings, and the pads are still open ground. |
| 23 | Real ledges, above reach only (critic round 3, item 1; owner's yes) | The east half's ground is stepped into 11 m beds wherever a player cannot come to stand, in the walked heights themselves, so what is drawn is what is collided with (`src/world/ledges.ts`). Reach is measured by a flood over the height grid with the hero's own footing rule; after the cut the flood is run again and anything newly reachable is put back. It replaces experiment 19's drawn-only steps. Drops, hunts and wandering adventurers now ask the same reach before they pick ground. | Partly. 2,650 grid vertices are stepped and none became reachable. The upper parts of the mountains now break into faces (`media/remaster/ledges-before-after.jpg`). Their lower flanks did not change: at 36 to 46 degrees a hero can walk them, so by the owner's rule they stay as they are. |
| 24 | Eye whites in shade (critic round 3, item 2, second approach) | The residents' eye white is painted darker, most under the upper lid and round its rim (`art/people/base.py`, `face_post`; `folk` rebuilt). Experiment 20 moved the gaze and the lids; this changes the eye itself. | Partly. The iris is no longer ringed in bright white and the eye sits in its socket (`media/remaster/eye-whites-before-after.jpg`). The eye is still a shallow ball with painted lids. |
| 25 | Painted shelves on steep walls (critic round 4, item 1) | Two rounds of cut geometry did not move the Slagworks wall: it is 50 m tall at about 70 degrees, and a bed there is under three cells of the 2 m height grid, so a sharper cut only fluted it (tried, put back). So the third approach is paint. On ground too steep to stand on, every 11 m bed ends in a lit lip with the shade of its overhang beneath, deepest at the root; each shelf runs for a stretch and stops (`src/world/terrain.ts`). The beds and their fold are the cut ledges' own, and the far land behind the rim carries them on up (`src/world/vista/beyond.ts`). | Yes. The wall behind the furnaces reads as three or four benches instead of one rippled face (`media/remaster/shelves-before-after.jpg`), and nothing a player stands on moved. It is paint: the shade does not turn with the sun. |
| 26 | A lit centre for the board park (critic round 4, item 3) | The park's six masts stand on its two long sides, 70 m apart, and their pools stopped short of the middle lane, where a rider spends the session. Each mast now throws three tighter pools, the third toward the park's centre (`src/world/west/nightlights.ts`). | Yes. The centre ramp is the brightest ground in the park and the light falls off to blue around it (`media/remaster/park-centre-before-after.jpg`). Right under a mast the slab is now strongly warm. |
| 27 | Varied builds for the far range (critic round 4, item 4) | The far summits were given two ridge grains and a build that varies by mountain, needle to broad shoulder (`src/world/vista/ranges.ts`, `rangeH`). | No, put back. The peaks stopped repeating, but most of them also dropped below the foothills: from the board park the skyline lost its row of summits and read emptier (`media/remaster/far-range-tried.jpg`, before left, after right). The facets the critic saw are vertex colour on 7 m cells; snow and rock by the fragment would be the next thing to try. |
| 28 | Brask's pauldron and mantle | His close-up had a steel dome the size of his head on one shoulder, and his jacket came through his red mantle in patches. The pauldron is now a shallow cop with a raised boss and two lames, and the mantle's hem stands clear of a broad chest (`art/people/folk.py`; `folk` rebuilt). | Yes. The shoulder reads as armour and the mantle is whole but for one small patch by the placket (`media/remaster/brask-before-after.jpg`). |
| 29 | Haze on the far range (critic round 5, item 4) | From the board park the viaduct on the foothills dissolved in haze while the range behind it stood darker and sharper. The far range now takes half as much air again by distance and more of the valley's mist (`src/world/vista/ranges.ts`). | Yes. The summits sit behind the foothills in value, and the storm beacon's skyline still reads (`media/remaster/far-haze-before-after.jpg`). |
| 30 | Shade under a brim (critic round 5, item 3) | Odell's hard hat juts past his brow, yet brow and cheek were equally bright. A resident in a brimmed hat (hard hat, straw, felt, cap) now has the brow in the brim's shade: deepest at the brim, gone by the cheek, a little blue from the sky (`src/gfx/models.ts`, `src/entities/humanoid/rig.ts`). It is a baked shade, the same from every side and at every hour. | Yes. The hat and the face read as lit together (`media/remaster/brim-shade-before-after.jpg`). Not checked: at night under a lamp, where a shade from above is less true. |
| 31 | Two walls that are not a pair (critic round 5, item 5) | The vault's combat chamber was mirrored down its axis: the same stores, banners and bench on both walls, and a matched pair of banners at every door. The west wall keeps the hall's colours, bales and bench; the east is the armourer's side, with racks of drill spears, a tally board, a grindstone bench and crates; a rake and a bucket are left on the sand. Every wide vault room's door now has its banner on one side and an orders board on the other (`src/world/vault.ts`). | Yes. From the door the frame is no longer a mirror (`media/remaster/vault-walls-before-after.jpg`: before, after, and the east wall). The ring lamp, the lettering, the door and the pad stay on the axis by design. |
| 32 | The duel's framing against two (critic round 5, item 1) | With a sword or a spear and one opponent, the camera leans so the opponent shows beside the hero. Against two it did not, and a small robot hid behind the hero's back. It now leans against one or two; from three the camera pulls back instead, as before (`src/game.ts`). | Yes, in the frame: the mite stands clear of the hero's shoulder (`media/remaster/fight-framing-before-after.jpg`). This changes how a two-robot fight feels in the hand; the builder's choice, open to the owner's. |
| 33 | Outcrops on the Slagworks' cliffs (critic rounds 4 to 7) | Cut ledges (23) and painted shelves (25) had not given the walls a middle scale: two rounds on one system, so the approach changed. Beds of jointed rock, the same blocks as the quarry's strata, now stand half proud of the face, course over course, each with its top on a painted shelf's bedding line. They are set only out of a player's reach or beyond the zone's edge, never on a crest, and have no collider. After round 7 named a straight crease on the right-hand cliff, faces of every bearing carry them, not only those that look west (`src/world/strata.ts`). | Yes. From the works floor courses of rock cross the walls and take the light on top (`media/remaster/outcrops-before-after.jpg`: before, after, and from the north). Not checked: the frame rate with them on a real phone. |
| 34 | Lamps that light their own wall (critic round 6, item 5) | The vault's combat chamber had one pool, from the ring, that washed every wall the same brown; its wall lamps lit nothing. The ring now lights the pit and little more; each wall lamp has its own pool, and a lantern hangs over each door with its own (`src/world/vault.ts`). | Yes. The walls fall into shade between the lamps (`media/remaster/vault-lamps-before-after.jpg`: from the door and the east wall, before then after). |
| 35 | A face that attends, and a light in the eye (critic rounds 6 and 7) | Between lines a resident's face was a mask and the eyes were dull beads under a brim. In a conversation the higher brow lifts, one corner of the mouth sits higher and the eye over it narrows, the lips rest just apart, and the head is carried a little turned and tipped, each person their own way (`src/entities/humanoid/rig.ts`, `anim.ts`). A wet cornea always holds a small light from over the viewer's shoulder (`src/gfx/models.ts`). Round 7 saw a row of teeth in the first version; the lips now part a third as far. | Partly. Odell reads as mid-line, not moulded, and his eyes are alive (`media/remaster/attending-face-before-after.jpg`). The faces are still simple; the glint is a painted light and does not follow the sun. |
| 36 | The machine's light on its plinth (critic round 7, item 4) | The vault machine's lit band was the brightest thing in its room and the plinth right under it stayed dull grey. The plinth's shoulder and a ring of floor now take the bands' light, the nearest band most, in the bands' own colour and strength, so it changes as the puzzle does (`src/world/vault.ts`). | Yes (`media/remaster/machine-bounce-before-after.jpg`: the plinth under a lit yellow band). |
| 37 | Wear on the board park's slab (critic round 7, item 5) | Between the features the slab was bare. Scorch streaks from the hover pads now run down both lines, thickest on the run-in to a feature and where riders brake, with pale scrapes where a deck touched down and turning arcs round the club's ring (`src/world/west/park-paint.ts`). The first version was near black and read as drawn lines; it is now a tone under the slab's own. | Partly. The lines of travel show at night under the floods (`media/remaster/park-wear-before-after.jpg`); by day they are faint. |
| 38 | A face of several surfaces (critic round 8, item 2) | At talking distance the lids, cheeks and lips had one smooth finish, plainer than the scuffs on a hard hat. The skin shader now finds the face's regions from the head's rest pose: lips redder and wet, lids glossy, a cool hollow under the eye, cheeks matt and flushed, nose and brow oily; and all skin within three metres carries fine pores that break the sheen (`src/gfx/models.ts`, `src/entities/humanoid/rig.ts`). | Partly. The lips and the nose's light read on Odell; the pores are at the edge of what a phone shows (`media/remaster/face-regions-before-after.jpg`). Checked on Odell, Voss and Brask only. |
| 39 | Jointed blocks in the cliff's paint (critic round 8, item 3) | Between the outcrops (33) a face was still one grain. Steep rock is now cut by two sets of joints into blocks a few metres across, staggered course to course, each block a slightly different tone with a dark crack round it; it fades out by 400 m (`src/world/terrain.ts`, `src/world/vista/beyond.ts`). | Partly. Blocks show on the lower walls of the Slagworks; on the upper faces they are faint (`media/remaster/rock-joints-before-after.jpg`). |
| 40 | The board park's far end at night (critic round 8, item 5) | The drying shed, the kiln and the cliff behind them were one blue band. The shed's two lanterns now light its deck, posts and drying racks, and the kiln's stoking mouth burns brighter and throws its fire onto the slab (`src/world/west/nightlights.ts`, `park-kiln.ts`). | Yes. The shed is a warm room against the cliff (`media/remaster/park-shed-night-before-after.jpg`). The kiln's glow is on the side away from this camera and shows only as a rim. |
| 41 | Eyes on the viewer, a mouth at rest (critic round 9, item 1) | Four rounds of small changes to Odell's face had not taken it off the list, so the approach changed: the stare was not the eyes' aim but two things a still shows at once, eyes turned in hard on a camera a metre away and lips left ajar over a row of teeth. In a conversation the eyes now hold the viewer exactly, whatever the head is doing, and converge as on a face three metres off; between words the lips close; the lids open a little and both corners of the mouth sit up; teeth stand in the mouth's shade (`src/entities/humanoid/rig.ts`, `src/systems/npcs.ts`, `src/gfx/models.ts`). | Yes. Odell looks at you with his mouth shut (`media/remaster/face-gaze-before-after.jpg`). It undoes the parted lips of 35. |
| 42 | Run-off down the cliffs, and blocks that face their own way (critic round 9, item 3) | A cliff's big faces were stripes one way only. Long streaks now run down the fall line across the beds, dark where water stays and pale where lime has dried, and each jointed block (39) leans its normal a little so the sun finds many faces in one (`src/world/terrain.ts`, `src/world/vista/beyond.ts`). The outcrops (33) are no longer slabs: each is a run of blocks of differing height and depth, some fallen away, a second course set back on some (`src/world/strata.ts`). | Partly. Streaks cross the upper face and the outcrops have broken tops (`media/remaster/cliff-runoff-before-after.jpg`). The leaning blocks hardly show on a face in shade. Not checked: frame rate on a phone with about twice the outcrop blocks. |
| 43 | The bowl's outer bank (critic round 9, item 4) | The bank up to the bowl's deck was one sweep of the same boards. Battens now hold the boards down over each frame, and each bay has the line its riders favour: a darker track from the pads and pale scuffs beside it (`src/world/west/hover.ts`). A first version with steel plates and black scorch read as bin bags and paint; it was cut back to this. | Partly. The battens give the bank bays; the wear is faint (`media/remaster/bowl-bank-before-after.jpg`). |
| 44 | Beds that dip (critic round 10, item 3) | The Slagworks' wall had been named seven times, the last for level bands from foot to peak. Level bands on a hill are what a contour map draws, so they read as the mesh; rock that was laid down and lifted is tilted. Every bed now dips about seven degrees: the cut ledges (23), the painted shelves (25), the outcrops (33) and the joints (39) all follow one tilted bedding line (`src/world/ledges.ts`, `strata.ts`, `terrain.ts`, `vista/beyond.ts`). | Yes. The bands cross the wall on a slant and read as strata (`media/remaster/dipping-beds-before-after.jpg`). The ledges are cut ground, so the east half's out-of-reach slopes changed shape; nothing a player can stand on moved. |
| 45 | Lit ground lights the wall behind it (critic round 10, item 5) | The lamp map is a plan of the ground, so a wall or cliff took nothing from the lamps in front of it and a rock face behind a floodlit yard was one blue. Any steep surface now takes a share of the light on the ground some metres out from it, fading with height (`src/gfx/lighting.ts`). Three tries at lighting the cliff with lamps of its own came first and did nothing, for the same reason; they were taken out. | Partly. The lock-up's wall and the crates in front of it are warm on the yard side, and the town's gate tower is a little warmer (`media/remaster/wall-bounce-before-after.jpg`). The cliff well above the yard is as it was: the yard's light does not reach that high. Not checked: its cost on a phone (two more reads of the lamp map on steep surfaces at night). |
| 46 | An iris with colour (critic round 10, item 1) | With the stare gone (41) the critic named what was left: black irises with a large white spot under heavy brows. The glint is a quarter the size, an iris in a brow's shade keeps some of its colour, the upper lid rests on the top of the iris, and the brows ease up while a face attends (`src/gfx/models.ts`, `src/entities/humanoid/rig.ts`). | Partly. Odell's eyes are brown with a small light (`media/remaster/eye-iris-before-after.jpg`). His brows are still his own, and low. |
| 47 | Round shoulders (critic round 11, item 1) | In a close-up a resident's shoulder turned over in three rings and the sleeve had ten sides: the bends could be counted. The cap now turns over in six rings and the sleeve has fourteen sides (`art/people/base.py`, `folk.py`; `public/models/folk.glb` rebuilt). Residents only: the hero and the adventurers are seen from further off and keep their sleeves. | Yes. Odell's shoulders are round against the background (`media/remaster/round-shoulders-before-after.jpg`). The model is 3 KB larger. |
| 48 | Great fractures, and outcrops on every face (critic round 11, item 3) | Between a block a few metres across and the whole cliff there was still nothing. Two sets of steep fractures tens of metres apart now cut each face into buttresses, a dark cleft with the rock lighter on one side of it than the other, and outcrops stand on gentler faces (36 degrees up) and on faces that run across the search, about half as many again (`src/world/terrain.ts`, `vista/beyond.ts`, `strata.ts`). | Partly. Rows of blocks now climb the upper faces (`media/remaster/cliff-faults-before-after.jpg`: before, after, from the north); the fractures are faint. Not checked: frame rate on a phone with the extra blocks. |
| 49 | The lock-up's own light (critic round 11, item 4) | The physics yard keeps cold white work lights, so under a blue night its walls, crates and rock were one blue. The lock-up's amber sign and status lamps now light the paving at its gate, and the bounce off lit ground (45) is nearly twice as strong, so the gate, its wall and the weighing beam over it are warm (`src/world/west/nightlights.ts`, `src/gfx/lighting.ts`). | Yes. The lock-up is the one warm place in the yard (`media/remaster/lockup-light-before-after.jpg`). After round 12 its pool is wider and the yard's two amber posts light what stands by them, so the wall beside the gate is warm too. The cliff above is still blue. |
| 50 | Spurs, gullies and ragged beds (critic round 12, item 3) | The critic named long straight boundaries between light and dark on the mountain. Two causes. The highland behind the works is a coarse survey stretched to size, so its cells are flat faces a hundred metres across; spurs and gullies a few tens of metres apart now stand in and out of them, on the far land and on the zone's own out-of-reach cliffs (`src/world/vista/beyond.ts`, `src/world/ledges.ts`). And the straightest line of all was my own painted bed (25), ruled along its length; its edge now steps in and out and its shade is a third lighter (`src/world/terrain.ts`). | Yes. The big dark band is gone and the face is cut by gullies (`media/remaster/spurs-gullies-before-after.jpg`). The east half's far land and its out-of-reach slopes changed shape; nothing a player can stand on moved. Not checked: the far land from every vista. |
| 51 | An elbow that bends as a curve (critic round 12, item 2) | A resident's sleeve bent through four rings at the elbow, so a bent arm turned a corner. It now bends through eight (`art/people/base.py`; `public/models/folk.glb` rebuilt). | Partly. The outside of Odell's elbow is a curve (`media/remaster/elbow-rings-before-after.jpg`); there are still no folds gathered inside it. |
| 52 | A head that turns to the viewer (critic round 13, item 2; found while checking it) | Odell's head was turned a good twenty degrees off the camera in the close-up, by his body's facing and his talking gesture, and his eyes went with it. Two faults under that. The eyes (41) were aimed from where the head was last drawn, which after a camera cut is somewhere else, and eased to their mark, so a still caught them short. And the model's eyeball is large and shallow, so the true angle carried the iris into the corner. Now a head spoken to turns three quarters of the way to the viewer whatever the body is doing, the eyes take the rest from the head as posed this frame, jump to their mark, and turn by about half the true angle (`src/entities/humanoid/rig.ts`). | Yes. Odell and Voss face the viewer and look at them (`media/remaster/head-to-viewer-before-after.jpg`). This probably explains why the critic kept naming his stare in rounds 9 and 10. |
| 53 | A face keeps its form in open shade (critic round 13, item 2) | Under a canopy a face is lit only by the sky, and the lids, cheeks and lip came out one value. The brow now shades the socket, the nose shades the lip under it, the lower lip shades the chin, and the cheek falls away under the cheekbone: fixed shade in the skin shader, placed from the head's rest pose (`src/gfx/models.ts`). | Partly. Odell's sockets and the underside of his nose are darker than his cheeks. It is painted shade: it does not move with the sun. |
| 54 | Rock at more than one scale (critic round 13, item 4) | The spurs of 50 came out on the far land as sharp triangular folds, because part of that relief was finer than the far mesh can hold; it is now no finer than about 20 m. And one grain covered every fold: far rock now carries its big marks at a seventh of the scale, and the far land's tone drifts over tens of metres (`src/world/vista/beyond.ts`, `src/world/terrain.ts`). | Partly. The folds are softer and the faces differ in tone (`media/remaster/rock-scale-before-after.jpg`). |
| 55 | Worn run-ins in the board park (critic round 13, item 5) | The wear of 37 was too faint at night to read. Each feature's run-in now has a fan of dark tracks closing on it, pale scuffs where decks touched down, and the drips a parked board leaves (`src/world/west/park-paint.ts`). | Yes. The tracks lead to the ramp under the floods (`media/remaster/run-in-wear-before-after.jpg`). |
| 56 | Eye contact that holds (critic round 14, item 1) | After 52 Odell's head still stopped short of the viewer and his eyes did not make up the rest. The head now turns nearly all the way (0.86 of the angle) and the eyes take what is left at close to its true size. The portrait still also waited on chance: the still is taken on a fixed frame and that frame can be a blink, so the close-up's scene now waits until the lids are open (`src/entities/humanoid/rig.ts`, `tools/golden/scenes.js`). | Yes. Odell faces the viewer with his eyes on them (`media/remaster/eye-contact-before-after.jpg`). |
| 57 | Boards you can count on the bowl's bank (critic round 14, item 2) | The bank was one surface with a diagonal grain, battens and marks on it (47). It is now laid in separate boards running up the slope, about nine to a bay, each its own tone, a pale new one here and there, under a steel coping at the deck's edge with pale wear where boards cross it (`src/world/west/hover.ts`). | Yes. The wall reads as planks at the player's scale (`media/remaster/bowl-boards-before-after.jpg`). About 180 more boxes in the park; not measured on a phone. |
| 58 | The works' fires carry by day (critic round 14, item 5) | Lamp light is turned down to 0.3 by day, which is right for a lantern and wrong for a ladle of slag. In the Slagworks the lamp map now counts in full by day, and each slag ladle lays a warm pool on the floor round it (`src/world/environment.ts`, `src/world/dressing/bands.ts`). | Yes. The floor by the vats and the foot of the cliff behind them are warm (`media/remaster/slag-light-before-after.jpg`). It applies to every light in the Slagworks, its lamps included. |
| 59 | A listening face (critic round 15, item 1) | Five rounds on Odell's eyes did not move him off the list, so the approach changed: the fault is not where the eyes point but that a face square to the viewer, level and still, is a bust. A resident spoken to now holds their head cocked to one side and a shade off the line to the viewer, with a slow sway; one brow lifts and the furrow lets go; one corner of the mouth sits up (`src/entities/humanoid/rig.ts`). | Partly. Odell reads as a man with something to say (`media/remaster/listening-face-before-after.jpg`). His mouth is still shut after his line is out; a thin seam shows between the lips. |
| 60 | Rim crags as beds of blocks (critic round 15, item 4) | The sharp planes on the Slagworks' east slope were not the ground: they were the rim's crags, each one rock model scaled up to 12 m, so its chipped corners became planes the size of a house. A crag over 3.5 m is now a bed broken into blocks 3 to 5 m long with part of a second course set back on top, as the outcrops of 39 are (`src/world/flora.ts`). | Yes. The slope carries beds of stone, not slabs (`media/remaster/rim-crags-before-after.jpg`). All 235 large crags round the zone changed, about twice the blocks each; not measured on a phone. |
| 61 | A chamber that is not a mirror (critic round 15, item 5) | The logic chamber's plates and regulator are the puzzle and stay where they are; everything else was mirrored about the door. The works now stand on the west (a gear train by the door, the air main crossing under the vault from its receiver) and the examiners keep the east (their tally slate, benches, a hoist with a spare band); the next chamber's name is lettered east of the door, where the regulator does not stand in front of it. The chamber's gears had also been laid flat by a second turn and showed as dashes on the wall; they stand upright now (`src/world/vault.ts`). | Yes. No half of the frame repeats the other (`media/remaster/chamber-one-sided-before-after.jpg`). The player, regulator and door are still in one line: that is the room's plan. |
| 62 | A brim's shadow is the hat's, not the sky's (critic round 16, item 1) | The shade under a brimmed hat was a cool blue-grey that stopped at the brow, so the forehead went grey and the sockets stayed as bright as the cheeks. It is now warm and dark, deepest across the brow and sockets and fading out down the cheeks (`src/gfx/models.ts`). | Partly. Odell's brow and sockets are darker than his cheeks (`media/remaster/brim-shadow-before-after.jpg`). It is a fixed shade under the hat, not a shadow cast by the sun. Every brimmed hat changed. |
| 63 | The combat chamber's far wall (critic round 16, item 5) | The long walls were already different but stand out of a phone's frame; what the frame holds was a mirror. West of the door three bucklers now hang over crossed drill spears; east of it the next chamber's name and the bout bell; and the last champion's colour hangs from the vault off the pit's axis (`src/world/vault.ts`). Nothing stands on the floor: the fight keeps all of it. | Yes. The two halves of the frame differ (`media/remaster/combat-wall-before-after.jpg`). The ring, the pit and the door are still in one line: that is the room's plan. |
| 64 | A gaze that can be read (critic round 17, item 1) | The critic said Odell stared past the camera. Enlarged, his irises were on it: what failed was that his lids sat so low the eyes were slits, and a gaze through slits cannot be read at phone size. A face attending to someone now opens its eyes a little instead of narrowing them; the head's cock and its offset from the viewer (59) are a third smaller; the one-sided smile is gentler; and the lips press shut at rest, so no row of teeth shows along the seam (`src/entities/humanoid/rig.ts`). | Partly. The irises and whites show and he looks at the viewer (`media/remaster/open-gaze-before-after.jpg`). The eyes are still small in a wide face: that is the model. |
| 65 | Boards in lengths, worn at the lip (critic round 17, item 4) | Each board of 57 ran the whole bank, so one grain streak ran from coping to ground. Each is now two or three lengths butted end to end with the joints staggered, and the top length, which every rider crosses, is scuffed pale (`src/world/west/hover.ts`). | Yes. The bank reads as carpentry with a worn lip (`media/remaster/board-lengths-before-after.jpg`). About 400 more boxes in the park; not measured on a phone. |
| 66 | Weathered edges on big rock (critic round 17, item 5) | The rock block model is flat-shaded: right for a stone a hand across, wrong for one 5 m long seen across a valley, where each face is a plane with a knife edge. Blocks of the outcrops and of the large crags now turn their faces into one another (normals 60% rounded) (`src/world/flora.ts`, `src/world/strata.ts`). | Partly. The beds read as rounded stone, not cut planes (`media/remaster/weathered-blocks-before-after.jpg`). The mountain's own long straight ridge lines are untouched. |
| 67 | Odell's own eyes (critic round 18, item 1) | Eight rounds named his eyes whatever they did, so this is the model and not the pose: his irises were a pale khaki that vanished into the whites at phone size, his eyes the smallest the fit allows, and his lids the heaviest. He now has dark brown eyes a tenth larger under lighter lids, and his head is square to the viewer again under its cock (`src/entities/humanoid/looks.ts`, `src/entities/humanoid/rig.ts`). | Yes. The gaze reads from the first glance (`media/remaster/dark-eyes-before-after.jpg`). This changes how the character looks; it is Jake's to reverse. |
| 68 | A curve through the survey (critic round 18, item 3) | The far highland is a coarse survey stretched to a hundred metres a cell and read with straight lines between its points, so every cell was a flat face and every cell edge a straight crease up the mountain. It is now read with a curve through the points (`src/world/vista/beyond.ts`). Experiments 49, 50 and 54 added relief on top of those faces; this removes the faces. | Partly. The peak's flanks roll where they were cut (`media/remaster/curved-survey-before-after.jpg`). The far land's heights changed everywhere by up to a few metres, and the outcrops on it moved with them. The near slope on the right is the zone's own ground and is unchanged. |
| 69 | The bowl's foot (critic round 18, item 4) | The bank met the slab on a hairline and read as a screen stood on the floor. The boards now land on a timber ground plate bolted to the slab, with a scuffed band of dirt against it (`src/world/west/hover.ts`). | Yes. The bank sits on something (`media/remaster/bowl-foot-before-after.jpg`). |
| 70 | The regulator lights its own plinth (critic round 18, item 5) | The bands' glow on the stone under them (34) was weighted for a lit band and was nothing for bands at rest, which is how the room is first seen. It is three times stronger and rolls off, so a lit band does not burn the stone out (`src/world/vault.ts`). | Partly. The plinth's rim takes a pale wash of the lowest band's colour (`media/remaster/regulator-glow-before-after.jpg`). |
| 71 | Lids over the iris, whites in the socket's shade (critic round 19, item 2) | With dark irises (67) and opened lids (64) the critic saw a bright rim of white round a small iris: glass. The lid lies over the top of the iris again, opening only a little for a listener, and the white of an eye is a quarter darker, as a white set back in a socket is (`src/entities/humanoid/rig.ts`, `src/entities/humanoid/looks.ts`, `src/gfx/models.ts`). The portrait's scene also waits, a second at most, for the sitter's head to be toward the lens: in round 19's frame his head was turned away, which four later shoots did not repeat. | Partly. The eye is an iris under a lid with a dim white (`media/remaster/lids-and-whites-before-after.jpg`). Rounds 17 and 19 asked for opposite things of the lids; this sits between them. Every resident's eye whites changed. |
| 72 | Fallen stone under the beds (critic round 19, item 4) | Every block on the cliffs was 3 to 5 m, so near ledges and far peak had one chipped outline. Under each outcrop four to eight stones a metre or so across now lie strewn down the slope (`src/world/strata.ts`). | Partly. Hard to see from the works floor (`media/remaster/fallen-stone-before-after.jpg`); the outcrops themselves stand in new places, as the same dice now place the stones too. |
| 73 | Lanterns down the park's lines (critic round 19, item 5) | The floods light the features and the slab between them was one moonlit blue, named four times. A knee-high lantern now stands every ten metres on alternate sides of the park's two lines, each lighting its own few metres of slab (`src/world/west/nightlights.ts`). | Partly. Warm points and pools lead down the line (`media/remaster/lane-lanterns-before-after.jpg`); the slab at the player's feet is still blue. Thirteen more baked pools; no frame cost. |
| 74 | A waiting face (critic round 20, item 2) | The critic wanted Odell's mouth just opening on his line. Tried at two openings, with the teeth put in deeper shade: this model's mouth shows a row of teeth the moment it parts, and a held row of teeth is a grimace (the same finding as 35). Reverted. What stayed: the listening brow lifts further on one side and both corners of the mouth sit up a little more (`src/entities/humanoid/rig.ts`). | No for the parted lips; partly for the rest, which is slight (`media/remaster/waiting-face-before-after.jpg`). A mouth that can part without showing a tooth row is a new mouth model, not a pose. |
| 75 | Lower teeth behind the lip, lips that rest parted (critic round 21, item 1) | A change of approach after twenty rounds of posing this face. The row of teeth in a parted mouth (35, 74) was measured: the lower crowns stand 3 mm over the lower lip and drop with it, so any opening showed lower teeth and no upper ones. The residents' lower arch now sits 5 mm down, behind its lip (`art/people/anatomy.py`; `public/models/folk.glb` rebuilt), and a speaker waiting on the answer rests with the lips a little parted, moving with the breath (`src/entities/humanoid/rig.ts`). | Yes. At four openings the mouth is a clean dark opening with no tooth row, and Odell waits with parted lips (`media/remaster/parted-lips-before-after.jpg`). Every resident's speaking mouth changed with it. The hero and the adventurers keep their teeth as they were. |
| 76 | A ladle that is hot (critic round 21, item 4) | The slag ladle was one dark ten-sided cone with a bright slit. Its shell is now three courses of sixteen sides: the foot takes the glow off the floor it lights, the course under the rim is at a dull red heat, two hoops bind it, it hangs on trunnions, and slag slopped over the lip has run down the side and frozen (`src/world/dressing/kit.ts`). | Partly. The side is no longer one dark tone (`media/remaster/ladle-shell-before-after.jpg`); the red course is an even band, with no falloff across it. Every ladle in the Slagworks changed. |
| 77 | No blades on the cliffs (critic round 22, item 3) | A change of approach after five rounds of reshaping blocks. The cliff was shot with its rock dressing switched off, piece by piece, to find whose shapes the "triangular planes" were. The ground itself was clean. Three things stood out of it: scanned cliff panels draped across the ledges' risers, their triangles standing out as blades; level crag beds set on 60-degree ground, one end buried and one in the air; and outcrops on the far land's peaks, hanging off them like claws. Panels now keep off stepped ground (`src/world/escarpment.ts`), level beds off ground steeper than 45 degrees (`src/world/flora.ts`), and outcrops stand only on the zone's own walls, set deeper and away from peaks (`src/world/strata.ts`). A big block's top is one bedding surface with a laid-in cap, not a fan of tilted triangles. | Yes. The mountain over the works is the mountain, with a few beds low on it (`media/remaster/no-blades-before-after.jpg`). Rock dressing changed on every steep rim in the zone; fewer blocks are drawn than before. |
| 78 | A lit band lights its rims (critic round 22, item 4) | The regulator's bands were bright glass with dark brass right against them. Each band now lights the two rims that hold it and a hand's breadth of shaft beyond, in its own colour and strength (`src/world/vault.ts`). | Yes. The lit band's rims glow and the resting bands tint theirs (`media/remaster/band-rims-before-after.jpg`; the machine lights a different band in each shot). Sixteen small additive meshes. |
| 79 | A cheek that narrows the eye (critic round 22, item 1) | Tried raising the lower lid under the lifted mouth corner, for an eye that shares the expression. | No. Turned further, this model's lower lid opens a dark gap under the eye. Reverted. |
| 80 | Beds painted further out (critic round 23, item 4) | The far land's painted shelves, joints and fractures fade out 110 to 210 m beyond the zone's edge; tried 210 to 340 m, in case the peak over the works stood past them. | No. The peak did not change. Experiment 86 found why: that peak is the zone's own ground, not the far land. Reverted. |
| 81 | A smile for a greeting (critic round 23, item 1) | Tried lifting and widening the mouth corners at three strengths for a speaker who has just said a welcome. The corner bones move 13 mm of skin, so past a millimetre or two the lip pinches to a point and shows its red inside. Tried giving the corners the cheek beside them (wider weights, the residents' model rebuilt): the pinch was the same. | No. Reverted, model and all. With 79, every pose lever on this face is now spent: brows and jaw work, lids open a gap, corners pinch. A face that can smile is a new face rig. |
| 82 | Corner bones on the real corners (after 81) | The pinch in 81 was measured. The fitted head's mouth is wider than the skeleton's: its corners are 43 mm out, and the corner bones were weighted round 33 mm, so they took hold of the lips a centimetre inside the corners. That is why every lifted corner since experiment 35 was a pinched lip. The residents' corner bones now hold the real corners and carry the cheek beside and above them (`art/people/head.py`, `anatomy.py`; `public/models/folk.glb` rebuilt), and a resident with someone in front of them smiles as far as their nature goes (`src/entities/humanoid/rig.ts`). | Yes. Odell greets with a smile that lifts his cheeks (`media/remaster/real-corners-before-after.jpg`). 81's "every lever is spent" was wrong about the corners. Enlarged, the corners still come to a small point. Every resident's mouth moves differently now; the hero and adventurers are unchanged. |
| 83 | Glass drums, not stripes (critic round 24, item 4) | Each of the regulator's bands was one flat colour out to the edge of the housing, which flattened the cylinder. The glass is now brightest where it faces the viewer and along its middle, and falls off toward the drum's edge and the rims (`src/world/vault.ts`). | Partly. The bands turn with the machine (`media/remaster/drum-glass-before-after.jpg`; the machine lights a different band in each shot). A fall-off by angle, not light traced through glass. |
| 84 | The cheek bone lifts with the smile (critic round 24, item 1) | The critic wanted the cheeks to lift into the lower lids. Tried raising the face's one cheek bone with the smile, at three strengths. | No. Nothing moved under the eyes. Experiment 88 found why: on the residents' fitted head that bone held the side of the face by the ear. Reverted. |
| 85 | The west's cliffs keep their beds (critic round 24, item 5) | Taking level blocks off ground steeper than 45 degrees was right for the east's mountains, which are themselves cut into ledges, and wrong for the west's cliffs, which are one surface: without the blocks the face over the lock-up was its painted joints, all one size. The rule now holds only in the east half (`src/world/flora.ts`). | Partly. The lock-up cliff has its large blocks again (`media/remaster/west-beds-before-after.jpg`), and the riding course's cliff some of its beds. The Slagworks, Plumb Heights and the board park are unchanged. It puts back what an earlier experiment took. |
| 86 | Ledges reach the wall (critic round 25, item 4) | Measured, not guessed: the mountain over the Slagworks is the zone's own ground, a wall that climbs 57 m in the zone's last 20 m. The ledges cut into the east's mountains died out over the last 14 m before the zone's edge, so that wall kept almost none: one smooth fold from foot to crest, which is what rounds 23 and 25 both saw. The fade is now the last 7 m. And a spur's size was height, so on a wall of 68 degrees a 3 m spur stood 1 m out of the face: spurs are now given more height the steeper the wall (`src/world/ledges.ts`). | Partly. The peak has ribs and gullies and the face has buttresses (`media/remaster/wall-ledges-before-after.jpg`). The long flank on the right is unchanged, and the ribs are still sharp against the sky. No new ground can be stood on: the cut checks that itself. |
| 87 | A block's foot is in shade (critic round 25, item 5) | Under a flat night sky a ledge and the hollow beside it were the same blue. Each large rock block is now darker at its foot than its top, as it would be in the recess under the block above (`src/world/flora.ts`). | Partly. The lock-up cliff's blocks separate a little more at night; by day the riding course's beds are a little darker underneath. A small change. |
| 88 | Cheeks that rise with a smile (critic round 25, item 1) | The critic saw a smile the cheeks did not join. A 30 mm test lift of the face's cheek bone showed where it held skin on the residents' fitted head: the side of the face by the ear, not the front under the eye. It now holds the front of the cheek too (`art/people/head.py`; `public/models/folk.glb` rebuilt) and rises and stands forward with the smile; the two corners now lift almost alike (`src/entities/humanoid/rig.ts`). | Yes. Odell's cheeks fill under his eyes when he greets (`media/remaster/cheeks-before-after.jpg`). Enlarged, the corners of the mouth still show a spot of red. Residents with a heavy face get fuller cheeks from this; Voss was checked. |
| 89 | Beds of the wall's own stone (critic round 26, item 3) | Enlarged, the rock beds on the Slagworks' walls were paler and bluer than the face they stand out of, so each read as a slab laid against it. They are now the wall's own brown-grey (`src/world/strata.ts`). | Partly. The beds belong to the face (`media/remaster/wall-stone-before-after.jpg`). The peak itself is still one pyramid with straight edges: that is the shape of the ground, and three rounds of dressing it (86, 87, this) have not moved the critic. |
| 90 | A bluff for a crest; a finer far land (critic round 26, item 3) | Two guesses at what the Slagworks' pyramid was. First the rim's ridged crest: levelled into a stepped bluff along that stretch. The wall beside the peak went level and the peak stayed. Then the far land behind it: its mesh made twice as fine in the first 150 m (25k triangles) and gullies cut into tall hills there. Nothing in the frame changed. Taking away the nearest far butte for one shot changed nothing either. | No. All reverted. Three wrong guesses in a row at what one peak is made of; the fourth was a measurement (91). |
| 91 | The ridge ends at the wall's foot (critic round 26, item 3) | The peak was two things summed: the ridge that divides the Slagworks from the band north of it ran on up the east rim, 20 m of ridge on top of 37 m of wall, and the two made one pyramid, straight-edged from foot to point. The ridge now runs into the rim's foot and ends there (`src/world/layout.ts`). | Yes. The pyramid is gone: a broken grey wall 47 m high, and behind it the red butte of the far land, which the peak had hidden (`media/remaster/ridge-end-before-after.jpg`). The ridge still stands 22 m and more along its whole length and no point of its crest can be reached, so the two bands are still divided. The south ridge was cut the same way at first; its crest then read as reachable for 40 m, a way over the divide, so it is left as it was. |
| 92 | A greeting's brows and corners (critic round 27, item 1) | The critic read a pinched brow over a crooked half-smile. A listening face raised one brow well above the other, which suited a shut mouth and fought a smile. The two brows now rise almost alike, the two corners alike, and the corners lift without being drawn wide, which had shown the red inside the lip (`src/entities/humanoid/rig.ts`). | Partly. The face is more even and less of the red shows (`media/remaster/even-brows-before-after.jpg`). It is still a wide, flat smile on parted lips. |
| 93 | An easier greeting (critic round 28, item 1) | Round 25 asked for cheeks that lift into the lower lids; round 28, given them, read a held grimace. The smile is eased to about six tenths of what it was, cheeks with it, and a listening face's brows no longer tilt up at their inner ends, which read as worry (`src/entities/humanoid/rig.ts`). | Yes, by my eye: of the three states side by side (`media/remaster/easy-greeting-three-states.jpg`: round 23's worried face, round 28's wide smile, this) it is the one that looks at ease. No red shows at the corners. Whether a critic agrees has been a coin toss on this face for 28 rounds. |
| 94 | Slag on a ladle's lip (critic round 28, item 4) | Every ladle had the same clean ring for a lip. A low dark crust of frozen slag now sits on each, no two alike (`src/world/dressing/kit.ts`). A first try with larger lumps, some hot, read as orange boxes stacked on the rim. | Partly. A small change (`media/remaster/lip-crust-before-after.jpg`). The pots are still the same pot. |
| 95 | Two warnings on one spot are one (the fight ring, named in nearly every round) | I had left the fight's red ring for 29 rounds as a warning doing its work. Reading out the frame's live warnings showed two of them, the same size, on the same spot: two mites leap together, each marks where it will land, and both land on the hero. One ring was being drawn at twice the red. A warning that falls on another of the same size is now folded into it, and the one ring shows whichever is nearer to landing (`src/gfx/vfx/ground.ts`). | Yes. The ring's fill is half as heavy and the mites behind it are easier to find (`media/remaster/one-warning-before-after.jpg`). It is still a warning 3 m across around the hero: that is the leap's true reach. The lesson is the one from 86 and 91: I had called it a matter of taste without measuring it. |
| 96 | Brows that move (critic round 30, item 1) | Five critics in a row had named Odell's brows: lowered, pinched, tight, knotted. Five trial shots, tilting his brow bones a quarter of a radian each way and lifting them 8 mm, came out the same picture. A resident's eyebrows are painted on the skin of a fitted head, and that skin followed only the skull: no brow pose in 30 rounds had ever shown on a resident. The skin under each brow now follows that brow's bone (`art/people/head.py`; `public/models/folk.glb` rebuilt), and a face turned to someone lifts its brows and raises their inner ends (`src/entities/humanoid/rig.ts`). | Yes. Odell's greeting is an open face for the first time (`media/remaster/brows-that-move-before-after.jpg`). Every resident's brows now move with effort, surprise, speech and each person's own lopsidedness, none of which had shown before; Odell, a mid-word frame, Voss and then ten more residents in conversation were looked at: none is broken (`media/remaster/brows-ten-residents.jpg`). |
| 97 | A finer far land close in (critic round 30, item 4) | The critic named broad angular planes on the mountain over the Slagworks. Heights read along five bearings from that camera put the peak on the far land, 40 to 60 m outside the zone's edge: 38 m at the rim, 79 m at its summit 20 m further on. The far land's rows of vertices stood 8 m apart there, so the peak was three rows from foot to summit and its faces were single triangles. The rows are now 4 m apart, and 3.6 m along each side, for the first 100 m outside the edge (`src/world/vista/beyond.ts`). | Yes. The peak is rock with a rounded shoulder and broken faces, not a folded sheet (`media/remaster/near-peak-before-after.jpg`). About 18,000 triangles more on a mesh drawn once; the release check's frame-cost lines are the measure. Experiment 90 tried the same refinement for a different fault and it did nothing for that one; it was the right change for this. |
| 98 | Level brows (critic round 31, item 1) | With brows that move, round 31 still called Odell's brow pinched. Five more poses hardly changed it, and a difference image showed why: the brow's weight fell away toward its ends, so a tilt turned the middle and left the inner end where it was. Each brow is now held along its whole length (`art/people/head.py`; `public/models/folk.glb` rebuilt). Then the cause itself: the oldest skin study's brows are painted level, and on this head they lie as a V. That study now carries a resting tilt that raises their inner ends (`browRest`, `src/entities/humanoid/fit.ts`, `rig.ts`), and the greeting's own tilt is cut to a third so level-browed residents are not made to look worried. | Yes. Odell's brows lie level over an eased smile (`media/remaster/level-brows-before-after.jpg`). Ten residents in conversation were looked at again after it and none is broken (`media/remaster/brows-ten-residents.jpg`). Each resident's own random brow tilt, up to 0.15 of a radian either way, now shows at full strength for the first time; I saw nothing wrong in those ten and have not seen the other residents. |
| 99 | The whole face smiles (critic round 32, item 1) | Rounds 25, 29 and 32 each asked that Odell's cheeks and lower lids join his smile; round 28 called the build of that (experiment 88) a held grimace, and experiment 93 eased it. A grimace is a smiling mouth under frowning brows, and until experiment 98 his brows were a V that nothing could move. On level brows the fuller lift is back: corners and cheeks about half as high again, both lower lids up with it, the upper lids a little down, the near eye a touch more than the far (`src/entities/humanoid/rig.ts`). | Yes, by my eye: it reads as a smile and not as a strain (`media/remaster/whole-smile-before-after.jpg`). Ten residents in conversation looked at after it; none is broken. Whether it is his face is the owner's call. |
| 100 | Fallen rock at the foot of the Slagworks' walls (critic round 32, item 4) | The critic named one scale of streak from foot to crest on the works' east wall. Square on, the wall's first ten metres are bare slope: beds start well over a player's head. I set fans of fallen stone along the foot and the odd knob above, on ground no player reaches. | No. Wall-coloured stones on a wall-coloured slope do not show at the 60 m that frame sees them from, and the frame did not change. Reverted. The wall is in its own shade at that hour; its ledges (85, 87) are there and show when it is lit. |
| 101 | A one-sided smile (critic rounds 31 and 33) | Two critics, two rounds apart, proposed the same thing unprompted: a half-smile, one corner lifting, the eye narrowing on that side. Round 33 also read the brows' inner ends as raised. The corner on the side a resident leans to now lifts about a quarter more and the other a quarter less, the lids narrow mostly on that side, and the oldest study's levelling tilt is a fifth smaller (`src/entities/humanoid/rig.ts`, `fit.ts`). | Partly. It is a wry half-smile, and to my eye a face with more of a person in it (`media/remaster/half-smile-before-after.jpg`). It is the fifth greeting this face has had; which one is his is the owner's call, and no blind round has settled it. |
| 102 | No two ladles in the same state (critic round 34, item 4) | The critic read the works floor as rows of copies: the same flared rim and the same orange glow at the same height. Every ladle car was one pot at one size at one heat. From each car's own dice, so nothing built after it moves: its pot is 18% shorter to 18% taller and a little narrower or wider, three in ten stand cold under a dead crust and light nothing, and one in six is tipped over to pour (`src/world/dressing/kit.ts`, `bands.ts`). The collider is the car's and is unchanged. | Partly. The near pots differ in height and heat and a cold one stands dark among the lit ones (`media/remaster/ladles-differ-before-after.jpg`). The small flared pots further back in that frame are another prop and are as they were. |
| 103 | A brim's shade that can be seen (critic round 35, item 2) | The critic said Odell's hard-hat brim barely darkens his forehead. A shot with the shade switched off showed the shade was there and doing something: without it his brow is the brightest thing on his face. It brought the brow down only to the cheeks' own value, which reads as no shade. The shade is now about a third deeper and its band is set a little lower, over the brow and the sockets (`src/gfx/models.ts`). | Partly. Under a straw hat the face is plainly in the hat's shade; under Odell's hard hat the brow is darker than the cheek, modestly (`media/remaster/brim-shade-before-after.jpg`). It is one fixed band, not a shadow cast by the sun, so it does not move with the hour. |
| 104 | The lit band is round too (critic round 36, item 2) | Experiment 83 shaded the regulator's glass bands as a drum, and the critic stopped naming them until now: as bright at their curved edges as at the centre. The unlit bands were round; the lit one was not. It is 2.5 times over white, so a falloff to 0.4 at the edge still left it clipped from side to side, and the little that showed was behind the cage posts. The glow is now a core seen through a round shell, and the brighter the core the tighter it shows (`src/world/vault.ts`). | Yes. The lit band is hot at its middle and amber at its sides, and the dim ones are rounder than they were (`media/remaster/lit-band-round-before-after.jpg`). |
| 105 | Eyes in the brim's shade (critic round 37, item 1) | Experiment 103 made this one. The deeper brim shade fell on the skin and not on the eyes, which are another surface: round 37 saw dark sockets with two sharp white glints in them. The eye now takes the same shade as the socket round it, to about half, and its glint under a brim is cut by six tenths (`src/gfx/models.ts`). | Yes. Whites and glints sit back in the shade with the lids (`media/remaster/eyes-in-shade-before-after.jpg`). Four other hat wearers looked at; their eyes still show their colour. A fix that made the next fault: 103 should have been checked against the eyes when it was made. |
| 106 | The face's regions on the face (after round 38; the largest find of the remaster) | The shader gives a resident's face its parts from the head's rest pose: red, wet lips; shade in the sockets, under the nose and under the lower lip; a flush on the cheeks; teeth dim behind the lips. Painting two of those regions in false colour showed every one of them 2 cm too high. The lips' red and gloss lay on the skin between nose and mouth, the sockets' shade lay on the brows, the shade meant for under the lower lip lay on the lip. The head's centre was measured after the fit lifts a resident's head joint 2 cm, and the shader measures from the pose before it. It is now measured before the fit (`src/entities/humanoid/rig.ts`); the brim's shade keeps its place; the lip region is as wide as the fitted mouth (`src/gfx/models.ts`). | Yes. A mouth with two lips, no wet patch under the nose, shade in the sockets and not on the brow (`media/remaster/face-regions-before-after.jpg`, false colour above, the face below). This stood since the residents took the fitted head, under 37 rounds that named this face: the pinched brow, the hard lower lip, the bright stare and the moulded look were in part this. All 38 residents were shot in conversation after it and none is broken (`media/remaster/every-resident.jpg`). Found by reading the shader to add something new, not by a critic. |
| 107 | An upper lid shades the eye | An eye lit evenly from lid to lid is a painted disc. The top of each resident's eyeball now takes shade from the lid above it, fading out by the middle of the iris (`src/gfx/models.ts`). | Partly. The whites no longer burn at the lid's edge and the eye sits a little further back (`media/remaster/lid-shade-before-after.jpg`, before above). It is a small change at conversation distance, and it does not give the gaze a direction: that wants lids modelled to wrap the ball, which is not done. |
| 108 | The attacker carries the warning's red | Critics said for many rounds that the ring on the floor was easier to find than the robot it warned of. A robot winding up an attack that draws a warning now carries the warning's own red on its rim, growing as the blow comes (`src/systems/mobs.ts`). The ring says where, the rim says who. | Yes. In the day and night fight frames the mite about to leap is the red one and its neighbours are not (`media/remaster/attacker-marked-before-after.jpg`, before on the left). The ring keeps its size: it is the leap's true reach. No critic has seen this. |

### Stage 0: the newer renderer, tried 2026-12-02

The manual puts stage 0 first: move the room to three's
`WebGPURenderer` and node materials before any technique. The spike is
`tools/remaster/gpu-spike.js`. It copies the live scene's static world
into a second scene with one node material and draws it from the
game's camera. Town square, 1440 × 900, desktop Chrome on Metal.

| Draw | Meshes | Processor time a frame |
|---|---|---|
| `WebGLRenderer`, plain material | 451 (all) | 1.2 ms |
| `WebGPURenderer`, WebGPU | 174 | 0.9 ms, first frame 74 ms |
| `WebGPURenderer`, WebGL2 backend | 168 | 0.5 ms, first frame 1.05 s |
| `WebGPURenderer`, WebGPU | 200 or more | no frame in 100 s |

What it showed:

- The newer renderer starts and draws this room's loose meshes.
- It does not take the static world as built. That world is about 280
  chunk meshes on packed, shared buffers with a draw range each. With
  30 of them added the page stopped for over 100 seconds and drew
  nothing. The cause was not found.
- Nothing of the real picture carries over. The game runs 123 shader
  programs: the world material (388 lines on `onBeforeCompile`), the
  lamp and wetness lighting, terrain, grass, sky and 37 hand-written
  materials. Each has to be written again as nodes before the new
  renderer can draw one true frame.
- The game already draws about 370 calls and 1.6 million triangles in
  this view with its shadow passes: over the manual's 280 and 900k
  before anything is added.

A second try, on the branch `renderer-webgpu`, got the static world,
the terrain, the sky and the clouds drawing behind `?gpu`. The owner
abandoned the experiment for this zone on 2026-12-03: the room stays
on `WebGLRenderer`, and stage 0 is closed as not adopted.

Decision, by judgment as the plan allows: **not adopted now.** The room
stays on `WebGLRenderer` and the manual's right-hand column. Stage 0 is
a rewrite of the render layer and the chunk format, with the textured
town and the wet nights (the "keep" list) at risk through all of it. It
needs the owner's yes as its own project, and a phone to measure on.

### Blind critic, round 1 (2026-12-02)

A fresh critic (codex, no knowledge of the work) was given twelve
current frames, the six reads and the hunt list. Its five worst:

| # | Frame | What it saw | Read |
|---|---|---|---|
| 1 | Board park | The hill ahead is one pale-green face, no size | Scale |
| 2 | Crate Fields fight | Health bar and attack ring swamp the mite | Choice |
| 3 | Odell close-up | Fixed stare, level brows: doll eyes | Weight |
| 4 | Physics yard, night | Bare steel plate between two crate groups | Scale |
| 5 | Combat chamber | Sand ring reads as a coloured insert | Light |

Best two: the town gate at night (lamp strips on wet cobbles) and the
storm beacon (one brightest point).

Acted on: 5 (the sand is darker and trodden past its rim), 4 (paint
on the plate, experiment 14) and 1 (two tries, both failed:
experiments 11 and 12). Open: 2, 3 and 1.

### Blind critic, round 2 (2026-12-02)

The same twelve cameras, re-shot from the current build, the same
prompt, a fresh critic.

| # | Frame | What it saw | Read |
|---|---|---|---|
| 1 | Odell close-up | Hard planes at lids and cheeks | Light |
| 2 | Physics yard, night | Cliff over the gate is broad facets | Scale |
| 3 | Crate Fields fight | The long target bar pulls the eye first | Choice |
| 4 | Board park, night | Slab one pale blue, no falloff from lamps | Light |
| 5 | Slagworks floor | The hill is fine wrinkles of one size | Scale |

Best two again: the town gate at night and the storm beacon.

What moved between rounds: the yard's bare plate, the combat
chamber's sand and the park's pale hill left the list. What stayed:
Odell's face and the fight's target bar. Acted on: 4 (experiment 15).
Left: 3, because the target frame carries the same long bar and it is
the HUD's target frame by design; 1, which is a model job (row 7); 2
and 5, which are the form of rock and hill and belong with the
foothill item above. Step 6 is not passed: a critic still finds five
hunt-list items in twelve frames.

### Blind critic, round 3 (2026-12-02)

The same twelve cameras and prompt, a fresh critic, after experiments
16 to 18 and the shorter target bar.

| # | Frame | What it saw | Read |
|---|---|---|---|
| 1 | Slagworks floor | The mountain is one fin of even ripples, no ledges | Scale |
| 2 | Odell close-up | Irises dead centre, white showing: a stare | Weight |
| 3 | Crate Fields fight | The hero hides the mite; the eye hunts for it | Choice |
| 4 | Board park, night | Rails, slab and rock all one blue shade | Light |
| 5 | Vault combat room | Ring, door, disc and hero on one centre line | Choice |

Best two, a third time: the town gate at night and the storm beacon.

What moved: the physics yard's cliff and the long target bar left the
list, and Odell's "hard planes" became only his eyes. What stayed:
the Slagworks mountain, now named for its form and not its texture.
New: the fight's framing (the hero stands between the camera and a
small robot) and the vault room's symmetry (its camera is the
room's axis, which is how the critic's frame was shot, not how a
player usually sees it). Acted on: 1 (experiment 19, a small gain),
2 (experiment 20) and 4 (experiment 21). Left: 3, because the tilt
that lifts the camera over the hero toward a close target exists
and is off until a player asks for it; 5, a matter of where the
frame was shot from. Step 6 is not passed.

### Blind critic, round 4 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
19 to 24.

| # | Frame | What it saw | Read |
|---|---|---|---|
| 1 | Slagworks floor | Even ripples from summit to floor, few ledges | Scale |
| 2 | Odell close-up | Eyes nearly shut, mouth a straight line | Weight |
| 3 | Board park, night | Concrete one blue wash; lamps do not fall off | Light |
| 4 | Board park, day | Far peaks repeat one pointed shape, facets show | Scale |
| 5 | Crate Fields fight | The red warning ring outweighs the small robot | Choice |

Best two, a fourth time: the town gate at night and the storm beacon.

What moved: the vault room's symmetry left the list, and Odell is no
longer a stare. What stayed: the Slagworks wall, first again, and the
park's night. New: the far peaks' facets and the size of the warning
ring. Read with care: Odell's frame caught him mid-blink (three more
shots of the same camera have his eyes open), so his item is the
moment, not the face; the lid drop of experiment 20 was eased all the
same. Acted on: 1 (experiment 25, the third approach, and the first
that shows from the floor) and 3 (experiment 26). Left: 5, because
the ring is the true size of the hit and a warning is meant to win
the eye. Tried and put back: 4 (experiment 27).
Step 6 is not passed.

### Blind critic, round 5 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
25 to 28.

| # | Frame | What it saw | Read |
|---|---|---|---|
| 1 | Crate Fields fight | The mite is lost between a signpost and the hero | Choice |
| 2 | Slagworks floor | One fine grain from floor to peak | Scale |
| 3 | Odell close-up | No shade under the hard hat's brim | Light |
| 4 | Board park, day | The far ridge darker and sharper than the viaduct | Air |
| 5 | Vault ascent room | Ring, lettering, door, pad and hero on one axis | Choice |

Best two, a fifth time: the storm beacon and the town gate at night.

What moved: the park's night left the list, and Odell is named for
his hat's shade, no longer for his eyes. The Slagworks wall fell from
first to second. Acted on: 2 (the shelves of experiment 25 given a
thicker lip and deeper shade) and 4 (experiment 29), then the other
three: 3 (experiment 30), 5 (experiment 31) and 1 (experiment 32).
Step 6 is not passed.

### Blind critic, round 6 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
29 to 32. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes stare, mouth rigid: a moulded face | Yes, doll eyes |
| 2 | Slagworks floor | Broad folds, one grain, no ledges between | Yes, noise |
| 3 | Crate Fields fight | The mite hidden behind the hero's shoulder | No |
| 4 | Plumb Heights vista | Foreground masts own the silhouettes | No |
| 5 | Vault combat room | One brown wash on the brick, no lamp falloff | Yes, flat shade |

Best two, a sixth time: the town gate at night and the storm beacon.

What moved: the brim's shade, the vault's symmetry and the far ridge
are gone from the list. Acted on: 1 (experiment 35), 2 (experiment
33) and 5 (experiment 34). Item 3 came back although experiment 32
leans the camera: in this shot the mite had moved behind the hero's
head, so the lean does not hold in every frame; left as it is. Item 4
is the camera's place, among the survey masts, and is left.
Step 6 is not passed.

### Blind critic, round 7 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
33 to 35. Four of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes stare; a thin row of teeth shows | Yes, doll eyes |
| 2 | Slagworks floor | A ruler-straight crease on the right-hand cliff | Yes, facets |
| 3 | Crate Fields fight | The warning ring outweighs the robot | No |
| 4 | Vault logic room | The lit band is brightest; its plinth stays dull | Yes, no bounce |
| 5 | Board park, night | Bare paving, no wear under the rail | Yes, bare ground |

Best two, a seventh time: the storm beacon and the town gate at night.

What moved: the vault's brown wash is gone from the list, and the
Slagworks is named for one crease, no longer for its whole grain.
Acted on: 1 (experiment 35 again), 2 (experiment 33 widened), 4
(experiment 36) and 5 (experiment 37). Item 3 is the size of the
warning ring, which is the true size of the hit; left.
Step 6 is not passed.

### Blind critic, round 8 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
33 to 37. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Crate Fields fight | The warning ring is easier to see than the robot | No |
| 2 | Odell close-up | Lids, cheeks and lip share one smooth finish | Yes, one finish |
| 3 | Slagworks floor | Large faces filled with one fine grain | Yes, facets |
| 4 | Board park bowl | The bowl's near wall fills the middle of the frame | No |
| 5 | Board park, night | Shed, posts and cliff merge into one blue band | Yes, one shade |

Best two, an eighth time: the town gate at night and the storm beacon.

What moved: Odell's eyes and teeth, the vault machine's plinth and
the park's bare slab are gone from the list. The Slagworks is named a
fifth time, now for the grain between the outcrops.
Acted on: 2 (experiment 38), 3 (experiment 39) and 5 (experiment 40).
Items 1 and 4 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 9 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
38 to 40. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes stare ahead; lip tight over the teeth | Yes, doll eyes |
| 2 | Crate Fields fight | The warning ring outweighs the robot | No |
| 3 | Slagworks floor | Lit faces read as slabs with stripes | Yes, facets |
| 4 | Board park bowl | The bank is the same boards all the way | Yes, one-size noise |
| 5 | First frame, vista | Masts stand in front of the notch | No |

Best two, a ninth time: the town gate at night and the storm beacon.

What moved: the park's blue band at night is gone from the list.
Odell is named a fourth time and the Slagworks a sixth, so both got a
change of approach and not another adjustment (experiments 41 and 42).
Acted on: 1 (experiment 41), 3 (experiment 42) and 4 (experiment 43).
Items 2 and 5 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 10 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
41 to 43. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Fixed gaze under heavy brows; lids clear of the iris | Yes, doll eyes |
| 2 | Board park bowl | The camera stands nose to the bowl's wall | No |
| 3 | Slagworks floor | Angular faces and level bands, foot to peak | Yes, facets |
| 4 | Crate Fields fight | The warning ring outweighs the robot | No |
| 5 | Physics yard, night | Cliff recesses and faces are one blue | Yes, one shade |

Best two, a tenth time: the town gate at night and the storm beacon.

What moved: Odell's teeth and the bowl's plain boards are gone from
the list (the bowl is now named only for where the camera stands).
Acted on: 1 (experiment 46), 3 (experiment 44) and 5 (experiment 45).
Items 2 and 4 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 11 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
44 to 46. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | The shoulders have corners | Yes, facets |
| 2 | Board park bowl | The camera stands nose to the bowl's wall | No |
| 3 | Slagworks floor | Triangular faces; nothing between grain and cliff | Yes, facets |
| 4 | Physics yard, night | Crates, wall and rock in one blue shade | Yes, one shade |
| 5 | Crate Fields fight | The warning ring outweighs the robot | No |

Best two, an eleventh time: the town gate at night and the storm
beacon.

What moved: Odell's face is off the list for the first time since
round 5; the same frame is now named for his shoulders. The Slagworks'
level bands are no longer named, its faces still are.
Acted on: 1 (experiment 47), 3 (experiment 48) and 4 (experiment 49).
Items 2 and 5 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 12 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
47 to 49. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Crate Fields fight | The warning ring outweighs the robot | No |
| 2 | Odell close-up | Sleeves turn a sharp corner at the elbow | Yes, facets |
| 3 | Slagworks floor | Long straight edges between light and dark faces | Yes, facets |
| 4 | Board park bowl | The camera stands nose to the bowl's wall | No |
| 5 | Physics yard, night | Wall, crates and cliff in one blue shade | Yes, one shade |

Best two, a twelfth time: the town gate at night and the storm beacon.

What moved: Odell's shoulders are off the list; the same frame is now
named for his elbows.
Acted on: 2 (experiment 51), 3 (experiment 50) and 5 (experiment 49,
widened). Items 1 and 4 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 13 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
50 and 51. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Board park bowl | The camera stands nose to the bowl's wall | No |
| 2 | Odell close-up | No shade in the sockets; the face is one value | Yes, flat shade |
| 3 | Crate Fields fight | The warning ring outweighs the robot | No |
| 4 | Slagworks floor | Sharp triangular folds under one grain | Yes, facets |
| 5 | Board park, night | Bare paving, no wear at the ramp's entrance | Yes, bare ground |

Best two, a thirteenth time: the storm beacon and the town gate at
night.

What moved: the physics yard at night and Odell's elbows are off the
list. The Slagworks' straight light-and-dark edges are no longer
named; the spurs that replaced them are, as sharp folds.
Acted on: 2 (experiments 52 and 53), 4 (experiment 54) and 5
(experiment 55). Items 1 and 3 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 14 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
52 to 55. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes past the player; mouth pinched shut | Yes, doll eyes |
| 2 | Board park bowl | A wall of diagonal grain, no boards or fixings | Yes, one noise |
| 3 | Crate Fields fight | The warning ring outweighs the robot | No |
| 4 | First frame | Uprights and cables across the mesa's cap | No |
| 5 | Slagworks floor | Hot rims, no glow on the floor beside them | Yes, no bounce |

Best two, a fourteenth time: the town gate at night and the storm
beacon.

What moved: Odell's flat shade, the Slagworks' folds and the park's
bare paving at night are off the list. The bowl was named for where
the camera stands until now; this round it is named for its surface.
Acted on: 1 (experiment 56), 2 (experiment 57) and 5 (experiment 58).
Items 3 and 4 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 15 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
56 to 58. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes straight ahead, pinched brow, held mouth | Yes, doll eyes |
| 2 | Board park bowl | The camera looks into the bowl's wall | No |
| 3 | Crate Fields fight | The warning ring outweighs the robot | No |
| 4 | Slagworks floor | Large sharp planes up the right-hand slope | Yes, facets |
| 5 | Vault, logic | Player, regulator, lamp ring and sign on one line | Yes, symmetry |

Best two, a fifteenth time: the town gate at night and the storm
beacon.

What moved: the bowl's surface and the vats' missing glow are off the
list; the bowl is back to where the camera stands. Odell is named a
fifth time, now for looking straight ahead, which is what experiments
52 and 56 made him do. That is two fix rounds that did not move him,
so the approach changed (experiment 59).
Acted on: 1 (experiment 59), 4 (experiment 60) and 5 (experiment 61).
Items 2 and 3 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 16 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
59 to 61. Two of its five are on the hunt list, the fewest in any
round.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | The brim throws no shade on the sockets | Yes, flat shade |
| 2 | Board park bowl | The camera looks into the bowl's wall | No |
| 3 | Crate Fields fight | The warning ring outweighs the robot | No |
| 4 | First frame | Two uprights split the mesa skyline | No |
| 5 | Vault, combat | Ring, sign, door seam and pit on one axis | Yes, symmetry |

Best two, a sixteenth time: the storm beacon and the town gate at
night.

What moved: Odell's eyes, the Slagworks' slope and the logic chamber
are off the list. Odell is still named, for his light and not his
gaze.
Acted on: 1 (experiment 62) and 5 (experiment 63). Items 2, 3 and 4
are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 17 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
62 and 63. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes past the camera; a mouth frozen mid-word | Yes, doll eyes |
| 2 | Crate Fields fight | The warning ring outweighs the robot | No |
| 3 | First frame | Uprights and a tripod across the mesa | No |
| 4 | Board park bowl | One grain streak from coping to ground | Yes, one noise |
| 5 | Slagworks floor | Sharp planes on the upper-right slope | Yes, facets |

Best two, a seventeenth time: the storm beacon and the town gate at
night.

What moved: both vault chambers and the brim's shade are off the
list. Odell, the bowl and the Slagworks' slope are back on it, each
for a narrower fault than the round before.
Acted on: 1 (experiment 64), 4 (experiment 65) and 5 (experiment 66).
Items 2 and 3 are where the camera stands; left.
Step 6 is not passed.

The same three frames (the close-up, the bowl, the Slagworks floor)
have carried the hunt-list items in rounds 13 to 17. Each fix takes
the named fault away and the next critic names a finer one in the
same frame.

### Blind critic, round 18 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
64 to 66. Four of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Pale irises stare under a furrowed brow | Yes, doll eyes |
| 2 | Crate Fields fight | The hero and a sign hide the mite | No |
| 3 | Slagworks floor | The tall peak is broad triangular planes | Yes, facets |
| 4 | Board park bowl | A hairline where the bank meets the slab | Yes, contact |
| 5 | Vault, logic | Bright bands, a cold grey rim under them | Yes, one shade |

Best two, an eighteenth time: the town gate at night and the storm
beacon.

What moved: nothing left the list; the count went up. Odell and the
peak have now had more than two fix rounds each without leaving it,
so both changed approach at the source: Odell's own eyes (experiment
67) and the survey the peak is read from (experiment 68).
Acted on: 1 (experiment 67), 3 (experiment 68), 4 (experiment 69) and
5 (experiment 70). Item 2 is where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 19 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
67 to 70. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Crate Fields fight | The ring fills the frame; the mite is hidden | No |
| 2 | Odell close-up | A bright rim of white round small irises | Yes, doll eyes |
| 3 | First frame | Uprights and cables across the mesa | No |
| 4 | Slagworks floor | Broad angular faces; one chipped outline | Yes, facets |
| 5 | Board park, night | Blue concrete between player and ramp | Yes, bare ground |

Best two, a nineteenth time: the town gate at night and the storm
beacon.

What moved: the bowl and the regulator are off the list, and Odell is
no longer the first item. Round 17 asked for his eyes to be opened
and round 19 for his lids to be lowered: two critics, opposite
directions on one control.
Acted on: 2 (experiment 71), 4 (experiment 72) and 5 (experiment 73).
Items 1 and 3 are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 20 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
71 to 73. One of its five is on the hunt list, the fewest in any
round.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Crate Fields fight | The ring is easier to find than the robot | No |
| 2 | Odell close-up | Eyes ahead, slack cheeks and mouth | Yes, doll eyes |
| 3 | Board park bowl | The bowl's wall hides the riding surface | No |
| 4 | First frame | Tripod and uprights cut the ridge to slivers | No |
| 5 | Vault, logic | The yellow band spills little on its rims | No |

Best two, a twentieth time: the town gate at night and the storm
beacon.

What moved: the Slagworks' cliffs and the park's night paving are off
the list. The cliffs had been on it in fourteen of the nineteen
rounds before. Only Odell's close-up is left, and it is named for
expression, not for where the eyes point.
Acted on: 2 (experiment 74), as far as the model allows. Items 1, 3
and 4 are where the camera stands; left. Item 5 is the critic's own
"not on the list"; the bands' glow was already raised (experiment 70).
Step 6 is not passed.

### Blind critic, round 21 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiment
74. Two of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes past the lens, pinched brow, slack mouth | Yes, doll eyes |
| 2 | Crate Fields fight | The ring spans the foreground; robot lost | No |
| 3 | Board park bowl | The near wall hides the riding surface | No |
| 4 | Slagworks floor | The nearest vat's side is uniformly dark | Yes, flat shade |
| 5 | First frame | A pole cuts the mesa ridge | No |

Best two, a twenty-first time: the storm beacon and the town gate at
night.

What moved: nothing came off. Odell's close-up has now been named in
every round, and each round's fix to his pose drew the opposite
complaint from the next critic. A readout on the frame put his eyes
within a hundredth of a radian of the lens, so "past the lens" is not
the aim. Posing was the wrong lever: the change of approach is to the
model (experiment 75).
Acted on: 1 (experiment 75) and 4 (experiment 76). Items 2, 3 and 5
are where the camera stands; left.
Step 6 is not passed.

### Blind critic, round 22 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
75 and 76. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Mouth mid-speech; lids and cheeks do not join in | Yes, doll eyes |
| 2 | Board park bowl | The near wall hides the riding surface | No |
| 3 | Slagworks floor | The cliff breaks into large triangular planes | Yes, facets |
| 4 | Vault, logic | The yellow band lights nothing above or below | Yes, glow |
| 5 | Crate Fields fight | Two bars and a ring for one opponent | No |

Best two, a twenty-second time: the town gate at night and the storm
beacon.

What moved: the ladle is off the list, and Odell's mouth now reads as
speaking. The critic's complaint about him has moved to the lids and
cheeks, which this model has no bones for.
Acted on: 3 (experiment 77) and 4 (experiment 78). Item 1 was tried
(experiment 79) and reverted. Items 2 and 5 are where the camera
stands; left.
Step 6 is not passed.

### Blind critic, round 23 (2026-12-03)

The same twelve cameras and prompt, a fresh critic, after experiments
77 to 79. Two of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Eyes ahead, lips barely apart | Yes, doll eyes |
| 2 | Crate Fields fight | The mite's bar hangs on a cliff, far from it | No |
| 3 | Board park bowl | The near wall hides the riding surface | No |
| 4 | Slagworks floor | Big folded faces, nothing between ridge and scratch | Yes, facets |
| 5 | First frame | Uprights and wires cut up the far butte | No |

Best two, a twenty-third time: the town gate at night and the storm
beacon.

What moved: the regulator is off the list. Nothing else.

Nothing acted on, and the rounds stop here. Two systems now swing
between opposite complaints, round after round:

- **The cliff over the works.** With rock beds on it, the critic sees
  their straight edges (sharp or triangular planes, rounds 17, 19
  and 22). Before they went on it named the wall's plain form
  (rounds 3 and 4), and with most of them off again it sees no
  middle scale (this round). Experiment 77's picture shows both
  states.
- **Odell's close-up.** Lids up: glassy. Lids down: slits. Mouth
  shut: slack. Mouth parted: barely apart. Named in all twenty-three
  rounds, after eighteen experiments on it.

A critic asked for five giveaways finds five, and on these two frames
it has a complaint for either state. Which state is right is a call
for the owner's eye on the board (step 8), not for another round.
The three it names every round and that were left are where the
camera stands: the fight's ring and bar, the bowl's near wall, the
uprights across the first frame.
Step 6 is not passed.

**The other stills, after experiment 77.** The rock changes were
judged on five views. The fourteen stills no critic sees (town
square, market street, blast wall gate, pallet docks, Slagworks at
dusk, Rivet Row, arc field, night-shift fields, rock lookout, riding
course, zipline, vault warden, gauntlet, titan) were shot again and
set beside the accepted ones. Nothing is broken. Two differ in their
rock: the cliff behind the riding course has lost its dark beds and
is a plain banded face, and the Slagworks mountain at dusk shows its
ledges.

### Blind critic, round 24 (2026-12-03)

The rounds were taken up again after experiment 82 found a real
fault in the residents' mouths. The same twelve cameras and prompt,
a fresh critic. Three of its five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A shallow grin the cheeks do not join | Yes, doll eyes |
| 2 | Board park bowl | The ramp broadside, a wall of planks | No |
| 3 | Crate Fields fight | The ring spans the foreground; robot lost | No |
| 4 | Vault, logic | Each band one strip of colour; flat cylinder | Yes, one colour |
| 5 | Physics yard, night | The cliff's bumps are all one size | Yes, one-size noise |

Best two, a twenty-fourth time: the town gate at night and the storm
beacon.

What moved: the Slagworks cliff is off the list, and Odell is seen
to smile. Two frames that had been clean came back: the regulator
(named for its unlit rims in round 22, for flat glass now) and the
cliff over the lock-up (last named in round 12).
Acted on: 4 (experiment 83) and 5 (experiment 85: that cliff had
lost its large blocks to the rule that fixed the Slagworks). Item 1
was tried (experiment 84) and reverted. Step 6 is not passed.

### Blind critic, round 25 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A curl of the mouth the cheeks do not join | Yes, doll eyes |
| 2 | Board park bowl | The bowl's near wall hides the park | No |
| 3 | Crate Fields fight | The ring spans the path; the mite is lost | No |
| 4 | Slagworks | Broad triangular folds, knife-sharp ridges | Yes, facets |
| 5 | Physics yard, night | Ledges and recesses the same blue | Yes, one shade |

Best two, a twenty-fifth time: the town gate at night and the storm
beacon.

What moved: the regulator is off the list after experiment 83. The
lock-up cliff is named for its shading now, not its one size of
rock.
Acted on: 4 (experiment 86), 5 (experiment 87) and 1 (experiment
88). All three began with a measurement, and two of them found a
fault that had stood since the thing was built: the ledges never
reached the Slagworks' wall, and the residents' cheek bone held the
wrong part of the face. Step 6 is not passed.

### Blind critic, round 26 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. It put four of
its five on the hunt list, the most since round 18.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A crooked half-smile; a moulded face | Yes, doll eyes |
| 2 | Board park bowl | The bowl's wall across the frame | No |
| 3 | Slagworks | The peak is broad triangular planes | Yes, facets |
| 4 | Crate Fields fight | The ring wide, the robot small | Yes, emphasis |
| 5 | Physics yard, night | A bare apron of plates, one sheen | Yes, bare ground |

Best two, a twenty-sixth time: the storm beacon and the town gate at
night.

What moved: the lock-up cliff is off the list (experiments 85 and
87); the yard's floor under it is on, for the first time. The fight
ring, off the list in every earlier round, was counted on it.
Acted on: 3 (experiment 89). The rest were left.

Where this stands, plainly. Since round 20 the count has gone 1, 2,
3, 2, 3, 3, 4. The fixes are real (rounds 24 to 26 found three
faults that had stood since the things were built) but the count
does not fall, because a critic asked for its five worst of twelve
frames always has five, and which of them it files under the list
changes from critic to critic. Three things are named in nearly
every round and have not moved: Odell's face, the bowl's camera and
the fight ring. The Slagworks' peak has now had three fix rounds
without moving. By the manual's own stop rule this is where the
rounds stop and the board goes to the owner. Step 6 is not passed.

### Blind critic, round 27 (2026-12-03)

Sent back once more. The same twelve cameras and prompt, a fresh
critic. It put four of its five on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Pinched brow, crooked half-smile, fixed | Yes, doll eyes |
| 2 | Board park bowl | The ramp square across the view | No |
| 3 | Crate Fields fight | Ring, line and arrow before the robot | Yes, HUD |
| 4 | Physics yard, night | Near ledges and far cliff one blue | Yes, depth |
| 5 | Plumb Heights | Poles and wires, nothing to settle on | Yes, focus |

Best two, a twenty-seventh time: the storm beacon and the town gate
at night.

What moved: the Slagworks is off the list after experiment 91, for
the first time since round 21. Plumb Heights is on it for the first
time, for its composition.
Acted on: 1 (experiment 92).
Left, and why: item 3 is three warnings doing their work. The ring
is the true reach of an attack, drawn so its safe edge can be read
on grass and paving, and the arrow points at an attacker off the
screen. A warning that is seen before the robot is the point of it.
Items 2 and 5 are where the camera stands. Step 6 is not passed.

### Blind critic, round 28 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | High lower lids, pinched brows: a grimace | Yes, doll eyes |
| 2 | Crate Fields fight | The ring wins over the robot | No |
| 3 | Board park bowl | The bowl's outer wall, not its floor | No |
| 4 | Slagworks | The ladles repeat; a clean near rim | Yes, edges |
| 5 | Plumb Heights | Far mesa as crisp as the near rock | Yes, depth |

Best two, a twenty-eighth time: the town gate at night and the storm
beacon.

What moved: the Slagworks' mountain stays off the list; its ladles
are on it. The lock-up yard is off it. Odell's lifted cheeks, asked
for in round 25, are now the complaint.
Acted on: 1 (experiment 93) and 4 (experiment 94). Item 5 was left:
that frame's far mesa has not changed since round 12 and was not
named in between. Step 6 is not passed.

### Blind critic, round 29 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A tight brow over a small smile | Yes, doll eyes |
| 2 | Crate Fields fight | The ring wider than the road | No |
| 3 | Board park bowl | The bowl's near wall at eye level | No |
| 4 | Slagworks | Far vats as distinct as near ones | Yes, depth |
| 5 | First frame | The minimap overlaps the clock face | Yes, HUD |

Best two, a twenty-ninth time: the storm beacon and the town gate at
night.

Nothing was acted on, and this is the reason. For Odell this critic
asks that the lift in his cheeks narrow his lower eyelids. Round 25
asked the same, experiment 88 built it, and round 28 called the
result a held grimace with lower lids too high, so experiment 93
eased it. The same face is now sent back toward the state the last
critic rejected. That is not a fault being found; it is two readers
who disagree, and a third fix would only pick one of them. The
other two listed items are each named for the first time in 29
rounds, in frames that have not changed.

The count since round 20: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3. Rounds 24
to 28 were worth running: they found four faults that had stood
since the things were built (mouth corners, cheek bone, ledges short
of the wall, a ridge carried up the rim). Round 29 found none. The
pass rule, two rounds in a row with nothing from the list, has not
been met and by this evidence will not be met by more rounds: it
needs the owner's eye on the board, on Odell's face first. Step 6
is not passed.

Sent back again after that was written, I took the one thing I had
called taste for 29 rounds and measured it instead: experiment 95.
Round 29 had a real fault in it after all.

### Blind critic, round 30 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Four of its five
are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Knotted brows over a slight smile | Yes, doll eyes |
| 2 | Plumb Heights | A post in the middle of the view | No |
| 3 | Board park bowl | A thin clean rim, no wear at the lip | Yes, edges |
| 4 | Slagworks | The mountain's broad angular planes | Yes, facets |
| 5 | Crate Fields fight | The ring and arrow before the robot | Yes, HUD |

Best two, a thirtieth time: the town gate at night and the storm
beacon.

Acted on: 1 (experiment 96), and it was the largest find of the
night. The brows had been named for five rounds running and every
answer to that had been a pose; none of the poses could show. The
count since round 20 is 1, 2, 3, 2, 3, 3, 4, 4, 3, 3, 4. It does not
fall, and rounds 29 and 30, which I twice wrote off, each had a real
fault under a complaint I had stopped reading. Step 6 is not
passed.

Also acted on: 4 (experiment 97). Left: 2, a signpost standing in
the middle of the Plumb Heights view, which is where the path's sign
stands; 3, the board park bowl seen from against its outer bank,
which already carries a steel coping, worn top boards and run-up
marks (my own probe camera, in the bank's shade at that hour); 5,
the fight's warnings, one ring now and not two (experiment 95).

### Blind critic, round 31 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Two of its five
are on the hunt list, the fewest since round 23.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Wide eyes under a pinched brow | Yes, doll eyes |
| 2 | Board park bowl | The bowl's wall hides the course | No |
| 3 | Crate Fields fight | Two health bars pull the eye apart | No |
| 4 | Slagworks | A straight-cut summit, a slab face | Yes, facets |
| 5 | Plumb Heights | Two posts run out of the top edge | No |

Best two, a thirty-first time: the storm beacon and the town gate at
night.

The fight's ring is not named, for the first time since round 12.
Acted on: 1 (experiment 98). Left: 4, where the mountain is rock now
and the critic's words have moved from "broad angular planes" to its
summit's corners; 2, 3 and 5, which are cameras and labels, not the
look. The count since round 20: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3, 4, 2.
Step 6 is not passed.

### Blind critic, round 32 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Two of its five
are on the hunt list again.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A smile with slack cheeks, wide eyes | Yes, doll eyes |
| 2 | Board park bowl | The bowl's wall hides the park | No |
| 3 | Crate Fields fight | The ring is clearer than the mite | No |
| 4 | Slagworks | One scale of streak on the right cliff | Yes, one size |
| 5 | Plumb Heights | A mast through the top edge | No |

Best two, a thirty-second time: the town gate at night and the storm
beacon.

Odell's brow is not named, for the first time since round 25.
Acted on: 1 (experiment 99) and 4 (experiment 100, which did
nothing and is reverted). The count since round 20: 1, 2, 3, 2, 3,
3, 4, 4, 3, 3, 4, 2, 2. Step 6 is not passed.

### Blind critic, round 33 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Four of its five
are on the hunt list as it files them.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Crate Fields fight | The ring spans the frame's width | Yes, HUD |
| 2 | Odell close-up | A fixed smile, raised inner brows | Yes, doll eyes |
| 3 | Board park bowl | The bowl's wall at eye level | No |
| 4 | Slagworks | The mountain mottled foot to peak | Yes, one size |
| 5 | Proving Yard, night | One slab grid, glossy, empty | Yes, shine |

Best two, a thirty-third time: the town gate at night and the storm
beacon.

Two to four, with one change between the rounds (experiment 99).
The fight's ring is the same ring rounds 31 and 32 filed off the
list; the night yard's floor has not changed since round 12 and was
last named in round 9. Acted on: 2 (experiment 101). The count
since round 20: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3, 4, 2, 2, 4. Step 6 is
not passed.

### Blind critic, round 34 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list, counting Odell, which it files as
"related to doll eyes, but the mouth gives it away".

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A hard lower lip, cheeks hardly crease | Yes, nearly |
| 2 | Crate Fields fight | The ring hides the mite that cast it | No |
| 3 | Plumb Heights | Two uprights out of the top edge | No |
| 4 | Slagworks | The same vat rim at the same height | Yes, copies |
| 5 | Board park bowl | The lip uniformly sharp and dark | Yes, edges |

Best two, a thirty-fourth time: the town gate at night and the storm
beacon.

Odell's eyes and brows are not named; his complaint has moved to the
form of his mouth. The ten residents looked at after experiment 101
are sound. The count since round 20: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3,
4, 2, 2, 4, 3. Step 6 is not passed.

Acted on: 4 (experiment 102). Left: 1, where the complaint is now
the modelled form of his lower lip; 5, the bowl's lip, which carries
a steel coping and scuffs and is in the bank's shade from that
camera; 2 and 3, cameras.

### Blind critic, round 35 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Board park bowl | A ramp at arm's length hides the park | No |
| 2 | Odell close-up | The brim barely shades his forehead | Yes, shade |
| 3 | Plumb Heights | Two uprights split the view | No |
| 4 | Crate Fields fight | The ring over a small grey robot | Yes, HUD |
| 5 | Vault combat room | Fine even grain, then slab seams | Yes, one size |

Best two, a thirty-fifth time: the town gate at night and the storm
beacon.

The Slagworks is not named at all, for the first time since round
24: not its mountain, its wall or its vats. Odell's expression is
not named either; what is left of his complaint is the light on
him. Acted on: 2 (experiment 103). The count since round 20: 1, 2,
3, 2, 3, 3, 4, 4, 3, 3, 4, 2, 2, 4, 3, 3. Step 6 is not passed.

### Blind critic, round 36 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Both eyes straight ahead, pinprick lights | Yes, doll eyes |
| 2 | Vault logic room | Bands as bright at the edge as the middle | Yes, flat shade |
| 3 | Board park bowl | The ramp across the eye line | No |
| 4 | Crate Fields fight | The marker wins over the robot | No |
| 5 | Storm beacon | Rain as scratches of one width | Yes, one depth |

Best two, a thirty-sixth time: the town gate at night and the storm
beacon, which is also its fifth worst.

Acted on: 2 (experiment 104). Left: 1, where the complaint is back
at his eyes and the request is a gaze just off the camera, when the
camera is the person he is talking to; 5, in a frame every round
has called one of the best two. The count since round 20: 1, 2, 3,
2, 3, 3, 4, 4, 3, 3, 4, 2, 2, 4, 3, 3, 3.

Seventeen rounds since the best one and no round has been clean.
What the rounds are good for is plain by now, and it is not the
pass: each one names five things, about three of them file under
the list whichever five they are, and one in three of those has a
real fault under it. Rounds 29 to 36 found seven: a doubled
warning, brows that could not move, brows painted as a frown, a
peak made of three rows of triangles, ladles that were one ladle, a
brim's shade too shallow to see, a lit band that clipped flat. None
of the seven was visible to me until a critic named the frame. Step
6 is not passed, and by this record it is a rule that more rounds
improve the room under without ever meeting.

### Blind critic, round 37 (2026-12-03)

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | Dark sockets, two sharp white glints | Yes, doll eyes |
| 2 | Board park bowl | The bowl's wall at chest height | No |
| 3 | Crate Fields fight | The arrow and oval over the robot | Yes, HUD |
| 4 | Plumb Heights | Uprights and cables across the mesa | No |
| 5 | Proving Yard, night | Near ledges and far cliff one blue | Yes, depth |

Best two, a thirty-seventh time: the town gate at night and the
storm beacon.

The regulator's bands are off the list again. Item 1 is a fault my
own last fix made, and is mended (experiment 105). The count since
round 20: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3, 4, 2, 2, 4, 3, 3, 3, 3.
Step 6 is not passed.

### Blind critic, round 38 (2026-12-03), the last

The same twelve cameras and prompt, a fresh critic. Three of its
five are on the hunt list.

| # | Frame | What it saw | On the list |
|---|---|---|---|
| 1 | Odell close-up | A smile the cheeks and lids ignore | Yes, doll eyes |
| 2 | Crate Fields fight | The ring easier to see than the fight | No |
| 3 | Board park bowl | The bank across the eye line | No |
| 4 | Slagworks | Long streaks, no smaller fracture | Yes, one size |
| 5 | Proving Yard, night | Lock-up cliff as crisp as the far ridge | Yes, depth |

Best two, a thirty-eighth time: the town gate at night and the storm
beacon.

The owner then set two hours and a stop, and the rounds end here:
experiments 106 to 108 were made after it and no critic has seen them. The count from round 20 to
38: 1, 2, 3, 2, 3, 3, 4, 4, 3, 3, 4, 2, 2, 4, 3, 3, 3, 3, 3. Step 6
is not passed.

### Draw cost against the baseline (2026-12-02)

Step 7 needs a phone and none was used. What can be said from a
desktop browser at 402 × 874, phone tier: the renderer's own counters
for one frozen frame, the baseline commit `cc07981` served beside the
current build, same scene, same method.

| Frame | Calls | Triangles | Programs |
|---|---|---|---|
| 05 dialogue | 150 → 153 | 942k → 952k | 119 → 116 |
| 06 town night | 115 → 115 | 795k → 809k | 120 → 114 |
| 08 fields fight | 134 → 135 | 624k → 634k | 122 → 117 |
| 11 Plumb Heights | 90 → 88 | 427k → 431k | 120 → 114 |
| 17 storm beacon | 250 → 250 | 1,130k → 1,141k | 127 → 124 |
| Physics yard, night | 98 → 101 | 390k → 404k | 118 → 113 |
| Board park, night | 104 → 105 | 503k → 526k | 118 → 114 |
| Climb yard, night | 94 → 94 | 415k → 427k | 120 → 115 |

Draw calls held (three more at most), triangles rose 1 to 4 per cent
and no shader program was added. This says the round did not add
cost; it does not say the game holds 60 fps on a phone.

**Measured again after the night's experiments (2026-12-03, `b267ce8`).**
The same method and frames, the current build alone, set against the
baseline numbers above.

| Frame | Calls | Triangles | Programs |
|---|---|---|---|
| 05 dialogue | 150 → 153 | 942k → 961k | 119 → 114 |
| 06 town night | 115 → 114 | 795k → 820k | 120 → 115 |
| 08 fields fight | 134 → 135 | 624k → 633k | 122 → 118 |
| 11 Plumb Heights | 90 → 90 | 427k → 443k | 120 → 117 |
| 17 storm beacon | 250 → 244 | 1,130k → 1,141k | 127 → 128 |
| Physics yard, night | 98 → 98 | 390k → 393k | 118 → 114 |
| Board park, night | 104 → 101 | 503k → 538k | 118 → 114 |

Frames with no baseline, for the next comparison: the bowl by day 165
calls and 715k triangles, the Slagworks floor 66 and 362k, the logic
chamber 96 and 391k, the combat chamber 63 and 383k, the Slagworks
at dusk 82 and 416k, the rock lookout 282 and 1,136k.

Draw calls are within three of the baseline. Triangles are up 1 to 4
per cent, and 7 per cent in the board park at night (the bowl's
boards and the lanterns). The outcrops, crag beds and far-land
changes of the night cost nothing that shows here, and experiment 77
took most of the blocks off again. One program more in one frame.
As before, this is draw cost on a desktop, not frame rate on a phone.

## The rules

Derived from what the 25 remaster targets in `docs/golden/target/` have in
common. Each rule names the golden frames that show it (numbers are the
file prefixes; pairs are in `docs/golden/sheets/`). A rule is met when the
re-shot "now" frame reads the same as its target at phone size. The last
section lists what the targets show that must not be built.

## Light

- **One key, low and from the side.** The sun sits 25 to 45 degrees up and
  off-axis, so the hero and every landmark throw a readable shadow across
  the ground. Never overhead, never behind the camera. (02, 03, 11, 13, 14)
- **Shadows are coloured, never grey.** Blue-violet by day, deep navy at
  night, with a visible warm edge where sun meets shade. Shadowed areas
  keep their detail: the darkest pixel in a daylight frame is a crease, not
  a surface. (03, 04, 11, 13; compare the black stack in 16 now)
- **Soft with distance.** Tight contact shadow under feet and props, a
  penumbra that widens as the shadow runs away from its caster. (02, 10, 14)
- **Ambient occlusion in every joint.** Between cobbles, under eaves, where
  crates stack, where walls meet ground. Nothing floats. (02, 04, 08, 13)
- **Bounce and spill.** Sunlit ground warms the undersides above it;
  emissives tint the surfaces beside them (cyan on stone, furnace orange on
  iron). (03, 07, 12, 14, 21)
- **Rim on the hero.** A sky or sun rim separates the hero from any
  background, including at night. (06, 12, 16, 17)

## Colour

Warm orange against cool grey-blue, with cyan as the only accent that
glows by day. Saturated, with value contrast doing the separation.

| Band | Dominant | Support | Accent |
|---|---|---|---|
| Brasswick (01-07) | terracotta, cream | timber, warm cobble | brass, cyan |
| Crate Fields (08, 09) | straw gold | honey wood, blue cliff | hazard, cyan |
| Pallet Docks (10) | dust tan | red-oxide steel | blue drums |
| Plumb Heights (11) | red sandstone | orange steel | brass, cyan |
| Slagworks (12, 15) | rust iron | coal gravel | furnace orange |
| Rivet Row (13) | navy plate | grey gravel | gantry yellow |
| Arc Field (14, 22) | pale concrete | steel blue | cyan coils |
| Interiors (21, 23) | gunmetal | hazard orange | cyan, red |

| Time | Key | Shade | Sky | Frames |
|---|---|---|---|---|
| Morning | peach | cool blue | soft blue, pink cloud | 01, 02, 03 |
| Midday | near white | blue-violet | deep blue, cumulus | 08, 10, 14 |
| Afternoon | amber | warm brown | hazy gold | 11, 19, 20 |
| Dusk | orange rim | purple | magenta to violet | 12 |
| Night | lamps only | navy | navy, stars | 06, 16 |
| Storm | one beacon | slate | layered grey | 17 |

Night is navy, not black: the horizon, cliffs and crate stack stay
readable. (16)

## Materials

Three levels of detail on every surface: the big shape, a mid breakup at
0.3 to 1 m (planks, plates, stones), and small wear. The small level only
shows within about 10 m of the camera; beyond that things read by
silhouette and value.

- **Wood:** separate planks with grain, darker end grain, pale chipped
  edges, iron corner straps. (08, 09, 23, 24b)
- **Painted metal:** paint chipped to bare metal on edges, rust streaks
  below rivets and seams, visible panel lines. (10, 12, 13, 21)
- **Brass:** polished, warm highlight, darker in recesses. (03, 11)
- **Stone:** individually bevelled blocks, dark mortar, tone varying stone
  to stone, moss and grass in joints near edges. (02, 03, 04, 06, 13)
- **Cloth:** sags and folds; stripes follow the folds; stitched seams and
  rolled cuffs on clothing. (04, 05, 20)
- **Ground:** never one flat fill. Dirt has tracks and pebbles; paths
  break into tufts where they meet grass. (10, 11, 13, 19, 24b)
- **Glass and emissives:** windows are amber with mullions and glow weakly
  by day, strongly by night; cyan glass has an inner glow and a bright
  rim. Bloom stays within about 1.5 times the source. (02, 03, 06, 14, 17)
- **Edge wear:** every hard edge carries a thin light bevel. (all)

## Characters

- **Proportions:** about five heads tall, large hands and boots, short
  torso. Heroic and stylised, neither chibi nor realistic. (02, 13, 24b)
- **Gear in layers:** jacket, shoulder plates, pack with a cyan core,
  belt and pouches, knee guards, heavy boots. Each layer is its own
  colour block. (02, 14, 24b)
- **Silhouette from behind:** spiked hair, red scarf tail, sword on the
  diagonal. These three must survive at 60 px tall. (10, 14, 20)
- **Face:** large eyes with catchlights, brows, a modelled nose and
  mouth, readable expression; hands with fingers. (05)
- **NPCs:** same proportions, one identifying prop each. (02, 04, 05)

## Robots

- Built from their zone's material around a visible mechanical frame:
  jointed legs, pistons, cables. (15, 22, 23, 24b)
- One emissive eye or core, the brightest spot on the body, coloured by
  state: cyan by day, magenta on night shift, red-orange in the gauntlet.
  (16, 22, 23)
- A hit lights the rim and throws sparks; it never whites out the model.
  (09, 22; compare both now frames)
- Bosses add scale and layering, not a new style. (21, 23)

## Vegetation

- Trees have trunks that branch, and leaves in clumps lit on top and
  shaded beneath; autumn orange and gold, with dark conifers as contrast.
  Dappled shade and leaf litter below. (04, 11, 18, 20)
- Grass grows in clumps of blades, dark at the root and bright at the
  tip, with seed heads; it parts around the hero and thins at paths.
  (08, 09, 19, 24b)

## Sky, atmosphere and depth

- Sky is a gradient, darker at the zenith. Cumulus with shaded flat bases
  and lit tops frames the landmark instead of filling the frame.
  (03, 08, 10, 14)
- Three value planes: saturated foreground, softer midground, far cliffs
  fading to blue-grey haze. Cliffs show strata and ledges. (08, 10, 18, 19)
- Light shafts only at low sun, in storms or indoors. (17, 19, 23)

## Water and weather

- Lake: a sun glitter path, soft shoreline, reeds at the edge. (19)
- Fountain: arcing streams, splash at the base, wet rim. (03)
- Rain: fine streaks, a wet sheen on ground lit by nearby lamps. (17)

## VFX

- Sword trail: a tapered arc with a hot core and soft orange edge; the
  enemy stays visible through it. (09, 21, 22)
- Ground telegraphs: crisp rings with a soft outer glow. (08, 22)
- Impact: sparks and a low dust burst, short-lived. (09, 15)
- Embers drift in the Slagworks; speed streaks at frame edges only when
  riding or on the zipline. (12, 19, 20)
- Damage numbers and name plates sit above every effect. (09, 22)

## UI

Layout does not change in any target; styling does.

- Action buttons: a bevelled metal ring, a glassy dark face, a drop
  shadow; the attack button is orange with a top highlight and embossed
  icon; skills carry a cyan rim; cooldown is a radial sweep with a
  number. (24b)
- Panels: bevelled slot frames, painted colour icons in place of line
  glyphs, a rarity glow on the frame, orange for the selected slot. (24)
- Text: condensed caps, white with a dark edge, orange for titles;
  readable over any background. (02, 05, 21, 23)

## What must not be copied

The targets are paintings. Budgets are in `AAA-PLAN.md` section 4.

- **Geometry density.** Fountain filigree (03), Titan cabling (23) and
  per-stone paving (04, 13) belong in normal maps and textures. Worst
  view stays under 900k triangles and 280 draw calls.
- **Grass to the horizon.** (08, 19) The budget is 150k grass triangles
  in view: dense near the camera, ground colour matched beyond.
- **Mirror-wet paving.** (06, 12, 16, 17, 21, 23) No screen-space
  reflections on the phone tier. Use a wetness term with stretched
  highlights from nearby emissives, and only at night, in rain or
  indoors. Dry daytime paving is the rule.
- **Soft shadows everywhere.** The shadow pass must fall to about a
  quarter of the frame. Soft penumbra for the hero and near props;
  baked or blob contact shadows for the rest.
- **Invented props.** Barrels, a tent, a guard rail and extra crates
  (08); banners, lamp garlands and a crowd (03); lightning forks (17);
  lily pads (19); extra lamp posts and crates (16). None of these exist
  in the game; adding them changes cover and navigation.
- **Garbled text.** Sign text in 08 is nonsense. Signs keep the game's
  own words.
- **Unique paint per building.** The targets imply far more texture than
  10 MB before town and about 50 MB cached allow. Build from tiling
  materials and shared trim.
- **The hero differs frame to frame.** Pack, scarf and plates vary, and
  12 turns the hero to a three-quarter view. Take what the frames share
  (the Characters rules), not any single painting.
- **Depth of field and motion blur** (19, 20) are optional and cut first.

Frame 24 shows the bag panel, which covers the action buttons in the
real game, so the button-cluster target is the extra frame 24b. Frame 18
is the game's own letterboxed vista and has no HUD by design.
