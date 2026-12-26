# Cratefall V4 · Foley listening audit

The [§9 comparison](../V4-MASTER-PLAN.md#9-sound-and-music) covered ten effects. Seven now use 13 original Sound effects in [public/foley](../../public/foley), totaling **74,876 bytes**. Each file is mono 48 kHz, 96 kbps MP3. The other three cues and all warnings keep their procedural recipes.

## Listening decisions

I compared `eef6244`, the V4 recipes and the decoded Sound cuts in shuffled order. I listened to isolated cues, repeated walks, the recorded Brood score, and a mix with Ines and the slam warning. I also listened through a mono phone model with two 300 Hz high-pass stages and a 9 kHz low-pass. These checks used rendered audio. Physical phone playback remains untested.

| Cue | Choice | Bytes | What decided it |
|---|---|---:|---|
| `imp_blade_plate` | 2 cuts | 6,424 | The steel edge cuts through the score. The recipe has more bass but sounds like a pitched mallet. Reserve this light sound for plate. |
| `impH_blade_heavy` | 2 cuts | 21,688 | The casing buckles and a loose part falls. The phone model lost 0.8 LU across the generated takes, versus 3.6 for V4 and 5.3 for the old recipe. I dropped the longest ring because it competed with the slam. |
| `crate_break` | 1 cut | 7,532 | The board cracks at 8 ms and leaves under 2% of its energy after 200 ms. A second candidate sounded like two hits. |
| `rstep_heavy` | V4 | 0 | The valve and piston land immediately. The generated stomp took 40 ms to attack and its delayed puff lagged the foot plant. |
| `step_wood` | 2 cuts | 8,152 | A hollow heel and a distinct weight shift carry on small speakers. The recipe squeak stands out over repeated strides. |
| `step_gravel` | 2 cuts | 11,608 | Tiny stones roll under the sole. Both recipes sounded like switches at walking speed. |
| `step_metal` | 3 cuts | 15,396 | A heel thump and grate tick identify the catwalk. Some body drops away on the phone model. |
| `sentry_zap` | 1 cut | 4,076 | The descending electric snap stays clear through speech. Two longer variants added hiss. |
| `ui_press` | V4 | 0 | Both recipes give an immediate rounded tick. The recorded click came later and added little. |
| `mt_vent_tell` | V4 | 0 | V4 gives the rising windup a clear initial chirp and follows the mechanic's duration. The generated pip competed with speech. |

## Measurements and limits

The comparison used four seeded takes per recipe version and 25 Sound cuts, 105 takes in all. I matched each cue to the loudest common level allowed by its category target and peak cap using the [project meter](../../tools/audio/lab.ts). Maximum deviation was under 0.05 LU at 48 kHz. Phone filtering followed level matching. Attack uses the first 4 ms energy window within 10 dB of the strongest one.

The collision test placed the cue and an 800 ms `tell_slam` 210 ms into “Fourth light. Cut the current.” with the recorded Brood score under the usual 6 dB dialogue duck. Whisper base.en without a prompt matched all 190 non-vent renders across both bands. Only four of 20 simultaneous vent cases matched. This was a deliberate overlap test. The story line and Titan warning occur in separate scenarios. Neither timing nor warning priority changed.

The stress mix used the Titan recording, voice, warning and seven additional simultaneous effects. Peak estimates use 4× oversampling. The stress case depends on the existing limiter. No output sample reached 0.999 magnitude.

| Render | Full dBTP | Phone model dBTP |
|---|---:|---:|
| Brood, voice, warning and cue, all takes | −2.76 | −1.23 |
| Titan stress, first take per version, before limiting | +3.97 | +1.45 |
| Titan stress, same takes after limiting | −2.01 | −1.27 |

## Playback and release checks

- The service worker precaches the cuts. The page starts fetching and decoding them on audio unlock after activation. Each cue switches only when its full set is ready. Missing or corrupt cuts leave that cue synthesized for the session.
- [Foley gains](../../src/core/audio/foley.ts) are linear and indexed by the zero-based filename suffix. The [engine](../../src/core/audio.ts) applies either the cut gain or the synthesized trim once. The recipe trim still sets the distance rejection threshold. Sampled voices use the existing panner, low-pass, send, limits and cleanup. Single-cut cues shuffle pitch variants.
- Chrome on a production build under the Pages subpath showed 13 cached files, zero page requests before activation and 13 served by the worker afterward. At 44.1 and 48 kHz, all 13 independently decoded cuts rendered within 0.1 LU of the rounded comparison levels at unity pitch. Worst sample peak was −4.5 dBFS.
- On `/dev/audio.html`, delayed downloads kept synthesis active. A simulated 404 and invalid MP3 left only the affected cues on synthesis. Two forced steals returned to zero voices and sources and the original node count. At 11 m to the right the heavy hit retained pan 0.8, a 14.14 kHz low-pass and 0.164 reverb send.
- Run `node --test --import tsx tests/sfx-*.test.ts` for file coverage, fallback, shuffled variants and recipe checks. The offline recipe calibrator measures synthesis. Keep sample trims separate when recalibrating.
