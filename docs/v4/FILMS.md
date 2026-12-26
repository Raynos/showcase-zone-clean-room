# Last Shift film review

The 12 films run **149 seconds** across 49 shots. All 33 spoken lines retain their original words, speakers and subtitle windows. The cuts live in [scene-script.ts](../../src/systems/scene-script.ts) and the temporary sets in [scene-stage.ts](../../src/systems/scene-stage.ts).

## Strongest cut

**Roll Call at 6.30 s.** We read the lone tag before Brask speaks. He turns from the name to the worker as he admits it belongs to him. Keeping both in the frame lets the audience see him make that decision. The dark inset keeps the two bright rivets out of the lettering.

![The last tag and its owner in the same frame at 7.70 seconds](films/rollcall.webp)

## Shot notes

Each link opens an in-engine frame. The last column gives the smallest gap between the end of a decoded recording and its caption out point, assuming playback begins on the cue.

| Film | Seconds | Framing and performance | Gap |
| --- | ---: | --- | ---: |
| Arrival | 12 | A four-rotor freight carrier crosses the skyline with its mail on a swinging sling. Cut to Rook, then Odell and back to the playable street. Portrait has a separate flight track. Reduced motion uses a fixed view that covers the whole path. | 170 ms |
| Theft | 8 | [The lift](films/theft.webp) keeps the stamp above the mite and both feet and skids in frame. The brass slides rise with the load. The last track leaves room in the direction of travel. | 280 ms |
| Crack | 7 | The opening tilt follows the fountain up toward the ridge. [The break](films/crack.webp) has five seconds for the warning and falling dust. | 499 ms |
| Span | 9 | A [turning pin](films/pin.webp) connects the warning to the failure. Hob watches it go, catches his balance, then [looks up for help](films/span.webp). The dust comes from below the deck. | 320 ms |
| Storm | 14 | The second view clears the stack that blocked the workers. The wide shot establishes the line before [the feet](films/storm.webp) answer Ines. Keep the dark rock behind the bright joints. | 270 ms |
| Warden | 7 | [The shield](films/warden.webp) shares the close frame with the eyes and dial. The pullback restores the exam floor before control returns. | 254 ms |
| Order | 12 | The captain looks down on the admission. [Rook’s pass](films/order.webp) covers the signature while leaving the command readable. The [paper at night](films/order-night.webp) has its own slight glow. | 244 ms |
| Reliable | 14 | [Brask looks up](films/reliable.webp) across the cut. The riveter waits for permission before lowering the barrel, which turns clear of the captain. | 280 ms |
| Roll Call | 9 | The swinging tag slows before the [two-shot](films/rollcall.webp). The portrait camera steps back to hold name and face together. | 370 ms |
| Titan | 12 | [Under the girder](films/titan.webp), the raised shoe touches the steel above it. The return to the full span shows the weight of the job before the core lights. | 380 ms |
| Release | 20 | The live arena retires the chassis at about 13.33 s. At 13.18 s the camera cuts to [the seated jack](films/release.webp). [Both supports](films/holding.webp) carry the final line. | 270 ms |
| Return | 25 | The [crooked stamp](films/return412.webp) comes back at the same angle. Hold for [Tally’s count](films/tally.webp), then the [handbell](films/bell.webp) or [repaired tower](films/tower.webp). Hob [opens his hands to Rook](films/dance.webp) before the camera rises. | 270 ms |

## What the WebGL pass caught

- At a render scale of 0.55, the camera could be two metres from Brask and show bare paving. The distance culler measured the temporary group from the world origin. Each set now has a parent at its first prop or actor. The inner group cancels that translation so the sockets and camera marks stay in world space. The Order inserts and Warden pullback remained visible after the change.
- The previous Release preview reached its final pose early and kept the machine after the arena would have removed it. Preview now follows the arena’s 7.2-second pose within its 10.8-second clock stretched over 20 seconds. The camera stops reading disposed sockets.
- Staged speakers use the playing recording’s jaw envelope. Hand motion anticipates the cue and settles near its end. A caption-only performance has a fallback rhythm. Once a recording has played, the actor rests through the remaining subtitle time.
- The films leave sky, weather and time of day to the world. Review conditions included clear daylight, Storm at 19.4, Return at 20.5 and selected rainy portrait frames at 22.25. The rain check exposed faint ink in Order. Increasing the paper’s emission preserved contrast without brightening the foundry.

## Verification and replay

1. Run `node --test --import tsx tests/scenes.test.ts` and `npm run typecheck`. All 12 scene tests and TypeScript passed. The moving camera test samples at 12 Hz on all three aspects with real rigs, terrain and camera occluders. Other tests cover skipping, interruption, voice stops, both bells, the live boss clocks and save recovery.
2. For visual review, launch Vite on port 6622 with `?dev`. Wait for the player to be grounded. Use `game.hooks.previewScene('order', 6)` to hold a pose, omit the time to play it, and call `game.hooks.stopPreview()` after review. For interiors, use the Vault or arena with the matching chunks, interior lighting and jack state. For Return, enable the party in an isolated test save and check both clock states.
3. Chromium WebGL 2 rendered all 12 films at **390 × 844**, **844 × 390** and **1280 × 720**. The review sampled 50 poses per viewport, including a second lift angle and both bell branches. Captures retain the game’s letterbox, caption and skip prompt. The dev drawer was hidden. At sampled cues the visible text matched the script and fit the viewport.
4. Chromium decoded all 33 mono MP3s through Web Audio at 48 kHz. The durations total 83.155 s. A separate timed playback of Order produced three voice starts, three stops, changing jaw values and a cleared signal on exit. The margins above exclude network delay. The narrowest margin is Odell’s opening line.

The captures use the director’s preview mode. The first review predated the four-shot Arrival. Its [earlier plate](films/arrival.webp) remains for comparison. The Arrival regression projects the actual geometry of the crate, slings, body and rotors into six screen shapes at 30 Hz with both camera settings. It also checks that the craft disappears at the cut. Ambient pedestrians and dance phases vary, and a passerby can enter the edge of a wide shot. The live encounter tests cover state and timing. Device audio latency, physical phone performance and every possible crowd position remain unmeasured.
