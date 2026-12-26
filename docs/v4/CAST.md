# Last Shift · English voices

Six roles cover **33 spoken captions in 12 films** and four of those roles also record **56 quest lines**. The 89 mono 44.1 kHz MP3s total 4,399,661 bytes. Decoded durations are 83.155 s in the films and 277.472 s at the counters. Check the live [script](../../src/systems/scene-script.ts), [quest dialogue](../../src/data/shift.ts) and [filename function](../../src/systems/scene-voice.ts) together before replacing a take.

## Cast and direction

These are original dialogue performances made with Sound using read-only VoiceCaster references. The catalog cues below identify the selections for future sessions. No voice was created or saved to a personal library.

| Role | Cast reference | Direction | Lines |
| --- | --- | --- | ---: |
| Rook | Young man, Sacramento, light lower register | Give Odell a plain answer. Call out the sudden stillness in the storm. Save the quietest delivery for the Titan. | 5 |
| Brask | Older man, Albany, low gravel | Quote the order in the captain’s voice. Let the admission come out smaller. Give Reliable the report as if speaking to a tired colleague. | 8 |
| Tally Brock | Young woman, Tempe, clear rising inflection | Do the count for herself. Let the change in the last number carry the joke and the relief. | 5 |
| Ines | Woman in her thirties, dry forward alto | Give instructions without hesitation. Take a breath when Rook misses what the machines are doing. Wait to be sure the cliff holds. | 5 |
| Hob | Young man, Adelaide attendant reference | Let the fall knock the breath out of him. Keep the amazement at the Titan and the invitation to Rook personal. | 6 |
| Odell | Freight yard foreman, older male voice | Question the new arrival across the square. Give the evacuation order immediately and save the soft landing for the bell. | 4 |

## Conversations

The 13 main quests have spoken introductions and hand-ins. Odell takes 11 lines, Tally 6, Ines 14 and Brask 25. Reminders, side work and player choices remain readable text. Click through a sentence, leave or reopen a counter, or start a new line during loading to check that old audio cannot follow the player. A missing take falls back to the written line. The mouth follows the amplitude of the active recording.

The original exports were auditioned and checked against the script. Speech recognition needed vocabulary help for some names, including Big Pallet and Rivet Row. Ines’s first Slag introduction combines the original reading with short sounds from her own “tag” in Roll Call and “against” in Storm. The earlier splice sounded like “slack” in the mix. The replacement reads “Slag” in both full and narrow-band checks, with a slightly pronounced final G. Her exit line restores the R in “tremor” from “pressure” in the same line. The checks in [recordings.test.ts](../../tests/recordings.test.ts) cover the paths and playback behaviour. They do not rate the performances.

## In the game

The [music director](../../src/core/audio/recordings.ts) selects one of eleven 48-second original Sound recordings. Three shorter 22.8-second parts add percussion, night or storm. At most two of the shorter parts accompany a theme, apart from transitions. The score pack is 8,225,514 bytes. The service worker caches both score and dialogue on demand. An offline first visit after installation can play the local score and show all captions. The [foley set](FOLEY.md) is included in the installation.

A 68-second Chromium run included Ines at the counter, muster, the storm, the smith and Hot Mess combat. The mono capture measured −19.7 LUFS and −3.5 dBTP. “Pressure steady. No tremor”, “muster” and “Fourth light” were clear both in the mix and through a 300–3400 Hz filter. A synthetic overlap with the vent obscured “Fourth light”. In the game, the film waited for combat to end and the vent stopped before thunder. Keep this order. The revised Slag introduction was then rechecked separately in the game. Actual phone speaker quality is still unmeasured.

## Film cue sheet

Odell’s four recordings have 170, 530, 499 and 520 ms of caption room respectively, before playback latency.

| Cue | Line | Seconds |
| --- | --- | ---: |
| `arrival[0]` | [Last freight in. Any word from the company?](../../public/voice/arrival-0-odell-last-freight-in-any-word-from-the-company.mp3) | 3.030 |
| `arrival[2]` | [Two spare hands. I’ll take them.](../../public/voice/arrival-2-odell-two-spare-hands-ill-take-them.mp3) | 2.970 |
| `crack[0]` | [Get the children out of the north street.](../../public/voice/crack-0-odell-get-the-children-out-of-the-north-street.mp3) | 2.901 |
| `return[3]` | [End of shift.](../../public/voice/return-3-odell-end-of-shift.mp3) | 2.280 |

The other five actors share the following cues.

Each line links to its dry mono 44.1 kHz, 96 kbps MP3. Cue numbers are zero-based within the scene. **Room** is caption length minus the duration of the exported file. Every line must leave more than 0.130 s.

| Cue | Speaker | Line | Length (s) | Room (s) |
| --- | --- | --- | ---: | ---: |
| `arrival[1]` | Rook | [Just me. My papers say “Relief”.](../../public/voice/arrival-1-rook-just-me-my-papers-say-relief.mp3) | 2.770 | 0.430 |
| `theft[0]` | Tally | [Four hundred and twelve.](../../public/voice/theft-0-tally-four-hundred-and-twelve.mp3) | 2.020 | 0.280 |
| `theft[1]` | Tally | [Four hundred and eleven.](../../public/voice/theft-1-tally-four-hundred-and-eleven.mp3) | 2.460 | 0.340 |
| `span[0]` | Hob | [That pin’s walking out.](../../public/voice/span-0-hob-that-pins-walking-out.mp3) | 1.680 | 0.620 |
| `span[1]` | Hob | [I’m all right! Pass me that wedge.](../../public/voice/span-1-hob-im-all-right-pass-me-that-wedge.mp3) | 3.030 | 0.320 |
| `storm[0]` | Ines | [Fourth light. Cut the current.](../../public/voice/storm-0-ines-fourth-light-cut-the-current.mp3) | 2.330 | 0.270 |
| `storm[1]` | Rook | [They’ve all stopped fighting.](../../public/voice/storm-1-rook-theyve-all-stopped-fighting.mp3) | 1.800 | 1.200 |
| `storm[2]` | Ines | [No. Look at their feet.](../../public/voice/storm-2-ines-no-look-at-their-feet.mp3) | 2.870 | 0.780 |
| `warden[0]` | Ines | [One last examiner. Mind the shield.](../../public/voice/warden-0-ines-one-last-examiner-mind-the-shield.mp3) | 2.946 | 0.254 |
| `order[0]` | Brask | [“Hold until relieved.” I gave that order.](../../public/voice/order-0-brask-hold-until-relieved-i-gave-that-order.mp3) | 3.406 | 0.244 |
| `order[1]` | Brask | [I signed the all-clear. I never sent relief.](../../public/voice/order-1-brask-i-signed-the-all-clear-i-never-sent-relief.mp3) | 3.550 | 0.350 |
| `order[2]` | Rook | [That’s what the word on my papers means.](../../public/voice/order-2-rook-thats-what-the-word-on-my-papers-means.mp3) | 2.740 | 0.360 |
| `reliable[0]` | Brask | [Reliable. Report from the surface.](../../public/voice/reliable-0-brask-reliable-report-from-the-surface.mp3) | 2.720 | 0.280 |
| `reliable[1]` | Brask | [Every last one of them got out.](../../public/voice/reliable-1-brask-every-last-one-of-them-got-out.mp3) | 3.070 | 0.530 |
| `reliable[2]` | Brask | [You can put it down now.](../../public/voice/reliable-2-brask-you-can-put-it-down-now.mp3) | 2.740 | 0.560 |
| `rollcall[0]` | Hob | [That’s the muster whistle.](../../public/voice/rollcall-0-hob-thats-the-muster-whistle.mp3) | 1.990 | 0.510 |
| `rollcall[1]` | Ines | [One tag still below.](../../public/voice/rollcall-1-ines-one-tag-still-below.mp3) | 2.420 | 0.380 |
| `rollcall[2]` | Brask | [That one’s mine.](../../public/voice/rollcall-2-brask-that-ones-mine.mp3) | 2.030 | 0.370 |
| `titan[0]` | Hob | [How long has it stood there?](../../public/voice/titan-0-hob-how-long-has-it-stood-there.mp3) | 2.010 | 0.690 |
| `titan[1]` | Brask | [A year. To the day.](../../public/voice/titan-1-brask-a-year-to-the-day.mp3) | 2.520 | 0.380 |
| `titan[2]` | Rook | [Jacks first. Nobody moves alone.](../../public/voice/titan-2-rook-jacks-first-nobody-moves-alone.mp3) | 2.890 | 0.410 |
| `release[0]` | Hob | [Last wedge is in!](../../public/voice/release-0-hob-last-wedge-is-in.mp3) | 1.720 | 0.680 |
| `release[1]` | Brask | [Crew clear. All hands clear.](../../public/voice/release-1-brask-crew-clear-all-hands-clear.mp3) | 2.780 | 0.270 |
| `release[2]` | Rook | [You’re relieved.](../../public/voice/release-2-rook-youre-relieved.mp3) | 1.400 | 2.050 |
| `release[3]` | Ines | [The north face is holding.](../../public/voice/release-3-ines-the-north-face-is-holding.mp3) | 3.010 | 0.340 |
| `return[0]` | Tally | [Four hundred and eleven…](../../public/voice/return-0-tally-four-hundred-and-eleven.mp3) | 2.615 | 0.285 |
| `return[1]` | Tally | [Four hundred and twelve.](../../public/voice/return-1-tally-four-hundred-and-twelve.mp3) | 2.380 | 0.270 |
| `return[2]` | Tally | [Books closed.](../../public/voice/return-2-tally-books-closed.mp3) | 1.707 | 0.343 |
| `return[4]` | Hob | [Rook! You owe me a dance.](../../public/voice/return-4-hob-rook-you-owe-me-a-dance.mp3) | 2.370 | 0.530 |

## Edit and verification notes for the five-actor session

- The 29 exports total **71.974 s and 887,443 bytes**. Only MP3s ship. Source WAVs, paired continuation files, edit points and pre-encode masters stay outside the repository.
- Edits preserve the performed pitch and speed. They include trims, short edge fades, low-frequency filtering, gain and peak control. Tally’s return count joins her second “Four hundred” to “and eleven” from the earlier count because the second reading dropped “and.” Hob’s pause after calling Rook is shorter in the party scene.
- In scene order, the encoded dialogue was reviewed at the scripted start times, including the exchanges with Odell. Individual integrated levels run from −19.5 to −17.1 LUFS with a maximum true peak of −1.8 dBTP. A 300 Hz to 6.5 kHz band-pass check gave −21.6 to −17.3 LUFS. A phone speaker and the complete game mix still need separate checks.
- Whisper base.en checked each decoded export at 16 kHz with no transcript prompt. **28 of 29** match in isolation after normalizing case, punctuation, hyphens and numerals. The model writes “Jack’s” for “Jacks” and “paper’s” for “papers.”
- **Hob, `rollcall[0]`** sounds like “muster” but Whisper reports “monster” in isolation. On the complete nine-second dialogue track, with the first cue at 0.60 s, Whisper gets all three lines right. It also returns “muster” across Hob’s six lines in order, with and without the band-pass filter. Keep this cue flagged for independent review.
- Chromium loaded the actual scene module through Vite and rendered all 33 cues through the voice hook into Web Audio offline buffers at 44.1 and 48 kHz. Each played with the correct caption and one initial duck request. A changed caption or muted voice stayed silent. On the storm line, a mid-word skip stopped output within 24 ms. This checks the audio path independently of the rendered game.
