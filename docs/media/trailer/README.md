# The trailer

![Poster: the Mainspring turning over Brasswick's square](cratefall-trailer-30s-poster.jpg)

## Cratefall in 30 s

Rook rides the zipline into the walled town of Brasswick, gallops the lake
shore, flips a hoverboard, and fights crate robots by day, in a storm and on
the night shift. Then a hall of crates stands up into the Crate Titan, 15
metres tall, and he has to bring it down. Every shot is the game itself, cut
to its own score.

## The files

| File                               | What it is               | Size    |
|------------------------------------|--------------------------|---------|
| `cratefall-trailer-30s.mp4`        | The master, 1080p, sound | 40.8 MB |
| `cratefall-trailer-30s-web.mp4`    | The same, for a website  | 23.1 MB |
| `cratefall-trailer-30s-loop.mp4`   | 720p, silent, no card    | 7.7 MB  |
| `cratefall-trailer-30s-poster.jpg` | Frame 0 of the master    | 0.5 MB  |

Watch [the master](cratefall-trailer-30s.mp4), [the web
copy](cratefall-trailer-30s-web.mp4) or [the
loop](cratefall-trailer-30s-loop.mp4). All are H.264 High at 30 fps. The
loop is the first 26 s, the shots before the title card, so it crops cleanly
on a tall screen.

- What: 18 shots and a card in three acts: the world (Brasswick, the whole
  zone, the zipline, the Great Coil at night), the play (mites, the horse,
  the hoverboard, the Big Pallet, Meteor Drive, the Vault Warden, Storm Hour,
  the night shift, Shift Boss Slag, the gauntlet), and the Crate Titan.
- Where: every shot is a `t30-*` scene in `tools/media/trailer/shots.js`; the
  edit is `trailer-30` in `cuts.json`, the sound design `design-30.json`, the
  card `trailer.card30` in `tools/media/adapter.js`. The storyboard and the
  checks are in [TRAILER-30.md](TRAILER-30.md).
- How: the HUD is off and every frame is recorded on a fixed clock. The sound
  is the game's own score and effects, rendered offline, over a layer of
  booms, risers and hits. Fights are staged: foes are spawned, Rook cannot
  die, hours and weather are set, lenses are held.
- [PLAN.md](PLAN.md) is history: the plan of the first trailers, which this
  one replaced.

## Remaking it

One command, with `serve.mjs` running on a build ("Re-shooting it" in
`../README.md`):

```sh
node tools/media/shoot.mjs trailer
```

It records the shots and the card, renders the score, cuts, masters and
reviews, and replaces the four files here only when the review passes. After
a change to the edit or the sound alone, `trailer/make.mjs --from <frames>`
does the same from frames already recorded, in about a minute.
