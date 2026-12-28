# The polished 30 s trailer

`cratefall-trailer-30s.mp4`: 1920x1080, 30 fps, 7.2 Mbps, 27.9 MB,
-13.9 LUFS. Recorded 2026-12-27 from the V4 game (commit `c4a1ff89`) against
a thirty-point trailer bar (B1-B30): the format and the master (B1-B6), the
hero always facing the way he should (B7-B9), no bad clips (B10-B16), the
camera (B17-B20), the edit (B21-B25), the wow, which is breadth and finish
(B26-B28), and the sound (B29-B30). Its web copy and its silent loop are
made from it by `tools/media/trailer/make.mjs`.

This is the fourth cut and the first of V4: the same 30 s, the same three
acts, every frame new. What changed from the third:

- The Titan act is staged again. V4's Titan is met in its works and its
  phases turn on the great jack, so the act is now the waking, the planted
  fist, the falling roof of phase two and the blow to the core in phase
  three. The core beam is gone from the game, and from the cut.
- The Titan no longer falls in the trailer. How the fight ends is the
  story's to tell.
- The Warden's blow opens on Rook's face, the court fight is lit and its
  machines burst, the night fight lost the flash that greyed it, the coil is
  seen from higher up, and the Titan's hall and the night yard are graded.
- The music is the same. V4 plays recorded music under the game, 48 s loops
  made to sit behind play; none of them holds the 150 and 140 beats a minute
  this cut is built on, so the score stays the synth one its cuts land on.

The edit is `trailer-30` in `tools/media/trailer/cuts.json`. Its shots are
the `t30-*` scenes in `tools/media/trailer/shots.js`, the card is `card30`
(`adapter.js`), and the sound-design layer is
`tools/media/trailer/design-30.json` (`polish.mjs`).

## What the room is proud of (B26)

Ticked only when a stranger would name it from the frame. 25 of 38 are
in (66%).

Places

- [x] Brasswick's square, the Mainspring fountain, the clock tower
      (t30-town)
- [x] The whole zone at golden hour: the town in its walls, the bands
      climbing to the quarry, the harbour cranes and the peaks (t30-zone)
- [x] The Blast Wall between the peaceful west and the combat east
      (t30-zone, t30-zip)
- [x] The zipline home (t30-zip)
- [x] The Arc Field and the Great Coil, lit at night over wet ground
      (t30-coil)
- [ ] The Plumb Heights: the counter is fought there, but the great plumb
      bob itself is out of its frame
- [x] The Pallet Docks: the crane with its container, the boat in dry
      dock (t30-meteor)
- [x] The Training Vault and the Vault Warden (t30-warden)
- [x] The gauntlet's walled courts, "COURT I" on the wall (t30-blade)
- [x] The Titan Works, the great round hall (t30-wake to t30-ult)
- [ ] The Crate Fields: the mites' yard is there, but only as a yard
- [ ] The Slagworks gate: seen behind Slag, not named
- [ ] Rivet Row: the night yard names the Slagworks gate behind it, small
- [ ] The Drowned Locks under the docks: no slot left
- [ ] The High Workings, 150 m up: no slot left

Mounts and traversal

- [x] The horse on the riding course, through the hoops (t30-horse)
- [x] The hoverboard, a backflip off the park's kicker (t30-board)
- [ ] The grapple course: no slot left
- [ ] The signal masts: fast travel is a map pick, nothing moves on screen

Set pieces, weather and hours

- [x] Storm Hour: the lit beacon, lightning, the soaked road (t30-storm)
- [x] The night shift: the night machines walk out (t30-night)
- [x] The Titan wakes: its core catches and it roars, 15 m of crates and
      boilers (t30-wake)
- [x] Morning, afternoon, golden hour, dusk, storm and night
- [ ] The supply drop: tried twice; the crate and Rook never made one
      picture, so its slot went to the Vault Warden
- [ ] The final bell over the gauntlet's third court
- [ ] The crew, their films and their voices: they are in the clips; a film
      frame at 1.2 s would say nothing

Fights

- [x] A sword string through three Crate Mites (t30-mites)
- [x] A roll out from under a charging Big Pallet, then the rising cut that
      throws it up on one track (t30-counter)
- [x] Meteor Drive: the pike's leap and its crater (t30-meteor)
- [x] Shift Boss Slag, the gate elite, knocked down (t30-slag)
- [x] The arc cutter's spin through four machines (t30-blade)
- [x] The machines: mites, pallets, a welder elite, the night variants
- [ ] Three weapons: they are all there, but at cutting speed the two
      blades look alike

The boss

- [x] The roof comes down in phase two, crates bursting round Rook
      (t30-roof)
- [x] Face to face with the Titan, blade raised (t30-hero)
- [x] The blow to the core in phase three (t30-ult)
- [x] The planted fist: it comes down behind Rook in a cloud of dust
      (t30-hero)
- [ ] The floor vents: their fire is drawn as ground markings, which the
      cut hides with every other tell

## The storyboard (B21)

19 slots: 75 beats on a 150 bpm grid (0.4 s), the Titan act on the boss
score's 140 bpm (0.43 s). Times are seconds on the trailer's clock.

### 0-8 s, the world

1. 0.0, **t30-town**. Brasswick's square at 9.4 h, low over the basin's
   rim. Camera: an arc round the turning brass wheel, the clock tower
   passing behind it. Sound: boom, title state, vista.
2. 2.0, **t30-zone**. The whole zone at 17 h, the haze thinned and the
   picture graded for contrast. Camera: a crane up and in. Sound: whoosh.
3. 4.0, **t30-zip**. Rook on the zipline, hand and trolley in frame, the
   Blast Wall and the Great Coil behind. Camera: leads him, swinging from
   his front to his flank. Sound: whoosh, zip start.
4. 6.0, **t30-coil**. The Great Coil at 19.8 h over wet ground. Camera:
   from over the yard's lines, up and round. Sound: arc zap; riser into 8 s.

### 8-20 s, the play

5. 8.0, **t30-mites**. Three Crate Mites, three blows, each struck as the
   saw meets the crate; the third scurries in. Camera: front quarter,
   closing round. Rook faces the lens. Sound: boom, gauntlet state, hits.
6. 9.2, **t30-horse**. Galloping the lakeshore hoops at golden hour.
   Camera: leads beside the horse. Sound: whoosh, hooves, whinny.
7. 10.4, **t30-board**. A backflip off the park's kicker, toward the lens.
   Camera: waits down the course, softly following. Sound: whoosh, trick,
   landing.
8. 11.6, **t30-counter**. On the bare deck of the Plumb Heights the Big
   Pallet skids past toward the lens; Rook comes up out of his roll facing
   both, and his rising cut at 12.4 throws it up on one track. Camera:
   front quarter, easing in. Sound: charge, perfect dodge, swing, crit.
9. 12.8, **t30-meteor**. Meteor Drive at the Pallet Docks; the landing on
   beat 33 takes three machines apart. Camera: a slow arc, the leap whole
   in frame. Sound: explosion; design hit.
10. 14.0, **t30-warden**. The Vault Warden; Rook turns into the blow and
    beat 36 breaks it.
    Camera: an arc, Rook three-quarter. Sound: swing, slam, crit.
11. 15.2, **t30-storm**. Rook runs at the lens down the soaked road under
    the lit beacon, one bolt behind. Camera: tracks back ahead of him and
    rises. Sound: thunder.
12. 16.4, **t30-night**. The night shift in Rivet Row: two night mites
    broken, a pallet jack coming in. Camera: front-quarter arc. Sound:
    hits, kill.
13. 17.6, **t30-slag**. Shift Boss Slag at sunset: one great sweep bursts
    on its middle at 17.9, it goes down, Rook steps clear. Camera:
    front-quarter arc. Sound: swing, hit, big kill.
14. 18.8, **t30-blade**. The arc cutter's spin in Court I: four machines
    burst one after another, its name over them. Camera: low front arc.
    Sound: swing, hits, kill.

### 20-26 s, the spectacle

15. 20.0, **t30-wake**. The Titan stands dark in its hall, Rook three-quarter
    to the lens with his blade out; its core catches with a ring of fire
    and it roars. Camera: low, Rook in front. Sound: boom, boss state, the
    Titan's step, a charge, the roar.
16. 21.7, **t30-hero**. Close and low on Rook: he swings his blade up and
    faces the Titan; its fist lands at 22.7 in dust and shakes the lens.
    Camera: a slow push in. Sound: whoosh, slam; design hit.
17. 23.0, **t30-roof**. Phase two: the hanging cargo comes down behind Rook
    as he runs at the lens, four loads bursting on both sides, and he
    dives. Camera: tracks back ahead of him, the Titan whole behind. Sound:
    crates break, explosion; design hit.
18. 24.3, **t30-ult**. Phase three, the lamps red: Rook leaps and drives the
    blade into the Titan's core on the boss beat. It rocks back steaming
    and he lands under it, facing the lens. Camera: from beside the core
    down to the floor and out. Sound: swing, finisher, explosion, roar.

### 26-30 s, the card

19. 26.0, **card30**. CRATEFALL, Highland Foundry and "Level 1 in
    Brasswick to the Crate Titan" over Brasswick at golden hour, the lens
    drifting; no white flash. Sound: victory state, sting.

## The bar (B1-B30)

Read from `review.mjs`'s report, its strips and full-size frames of the
shipped file. "weak" is what a harsh eye would still say.

| Item | Pass | Note                                                     |
|------|------|----------------------------------------------------------|
| B1   | yes  | 1920x1080, 30 fps, yuv420p, H.264 High, 30.00 s          |
| B2   | yes  | 7.2 Mbps, 27.9 MB; no frame repeats                      |
| B3   | yes  | -13.9 LUFS, true peak -1.8 dBTP                          |
| B4   | yes  | frame 0 is the fountain and the clock tower              |
| B5   | yes  | no flat frame; the card has no white flash               |
| B6   | yes  | 19 shots 1.2-2.0 s, card 4.0 s; storm bolt is lightning  |
| B7   | weak | face, quarter or profile; his back in the finisher leap  |
| B8   | yes  | runs and rides move with the ground                      |
| B9   | yes  | feet down, weapon out in every fight                     |
| B10  | yes  | one subject and one action per shot                      |
| B11  | yes  | blows strike when the blade meets the body               |
| B12  | yes  | no bars, tells or guide marks; rings are hit effects     |
| B13  | yes  | no lens in a wall; debris passes close to it             |
| B14  | yes  | no pop-in or seams seen                                  |
| B15  | yes  | every shot has a subject                                 |
| B16  | yes  | seven fights in seven places; no framing twice           |
| B17  | yes  | every lens on an arc, a crane or a track                 |
| B18  | yes  | whole body or a clean three-quarter; card in safe band   |
| B19  | yes  | act changes step up; no hard direction flips             |
| B20  | yes  | golden hour, lit night, storm; seven shots graded        |
| B21  | yes  | world 0-8, riser into 8, play 8-20, Titan 20-26, card    |
| B22  | yes  | cuts on the grid; meteor, Warden, finisher on beats      |
| B23  | yes  | out on the move; the last blow rests 0.5 s on the pair   |
| B24  | yes  | no supers                                                |
| B25  | yes  | title over a living Brasswick, readable, centred         |
| B26  | no   | 25 of 38 (66%), counted as a stranger would              |
| B27  | yes  | 9 places, 2 mounts, 2 bosses, storm, night, golden hour  |
| B28  | yes  | 1.2-1.7 s cuts on the Titan's biggest moves              |
| B29  | yes  | states follow the acts; effects land on their pictures   |
| B30  | yes  | booms 0/8/20, risers, whooshes, hits, sting under card   |

## Notes for the next pass

- B26 needs six more items; at 1.2 s a shot the play act has no room, so
  a longer cut is the honest way to more.
- The plaza's cyan line is an inlaid compass, not a guide line, but it looks
  drawn on the picture. `unmark` (adapter.js) folds its lit pieces away in
  the world's shader, with the beads on the wire and the hook rings.
- `untell` (shots.js) takes the red warning off a robot, `pose` holds one
  frame of a melee move, `litter` thins the pieces robots shed.
- `contact` (shots.js) holds a blow until the blade is within reach of the
  body. With it, robots can keep their own health and break on one hit.
- `grade` on a shot in `cuts.json` burns an ffmpeg filter into the frames
  it uses; `T30.air(k)` thins the haze for long views.
- The skyline beams (`skyline-beams`) draw white bars in the day sky and
  the freight drones (`traffic-drones`) cross the square; both are hidden
  by name where they spoil a frame.
- The Titan's phases turn on the jack: `T30.arena` plants a fist and calls
  the arena's transfer for phase two, then the pylon for phase three.
- Robots staged inside a gauntlet court need the court's `floor`, or they
  take no damage there.
- The flash on a kill lifts the whole frame; by night it greys the picture,
  so t30-night holds it at nothing.
- Scene detection misses cuts between shots of one palette (the Titan
  hall), so the review is given the edit's own cut times (`--cuts`).
