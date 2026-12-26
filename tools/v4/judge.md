# Operator instructions for §4.4

Keep this directory, this conversation, the game checkout and the entire private tree out of the judge's workspace. The harness is for a custodian. The builder cannot certify a judge. A folder name or Unix permissions alone won't isolate another agent running under the same account.

## Make a packet

Run from the checkout with Node 24, installed project dependencies, Chrome, agent-browser, ffmpeg with libx264, ffprobe, zip and unzip. Reserve localhost port 6637 and session v4captain. Run one capture process at a time.

```sh
node --test tools/v4/judge*.test.mjs
node tools/v4/judge-capture.mjs
node tools/v4/judge-pack.mjs
```

Capture copies the current game to a private snapshot under /tmp/v4calibration on first use. Subsequent runs reuse it and the installed dependencies. It serves only the local snapshot. It captures a fresh page per take and closes its browser. To resume an interrupted capture, pass only the remaining take names printed by the harness or listed in its all array. A completed take has a trace next to 90 images. The optional --sample writes to a separate tree and cannot qualify for packing. The existing media clock, timestep, inputs, camera and seed reproduce the setup. Browser boot, particles and encoding can vary. The sealed videos are authoritative for a particular test.

Packing reuses the stored captures without a browser. It checks motion and rendered effects, encodes silent clips, builds frame sheets from the actual videos, and randomizes IDs and order. Each run creates a fresh issue. Preserve its private directory including proof.json, key.json, checksums.json and the masters. Its name starts with the suffix of the published review folder. The full directory name is the seed. An explicit seed argument can reconstruct an order on a separate clean machine with the same captures. Issued directories cannot be overwritten.

## Composition controls and retirement

Only frames-v2 feeds publication. Both composition controls require matching nameplates, prompt, tracker and marker states, including distance text, on every frame. The marker must be visible in the DOM and bright in both decoded views. Lens-dependent screen coordinates may differ. The retired town route remains available solely for UI diagnosis with `node tools/v4/judge-capture.mjs --sample odell0 odell1`. The traces in private/sample-v2 record plate projection, visibility and conflicting exclusion rectangles. Sample captures never enter the packet.

Mark a compromised issue with a retired.json file in its private issue directory, recording the reason and preserving the original submissions, reviews and media. The recorder refuses further scoring. Never use a retired ZIP or a judge who has seen the earlier material. Apply the same isolation to each new issue.

## Administer

Supply **only** the review ZIP, unpacked into an isolated workspace for a fresh judge with no project context. Ask them to follow README.txt. Don't describe the task history, labels, checks, counts, possible faults or scoring. For strongest isolation, release one numbered case at a time in order.txt order with only README.txt and that case's folder. Collect each response before continuing, withholding feedback and earlier materials. Combine all returned rows into a single JSON array without editing the responses.

## Record and adjudicate

Save the original answer under /tmp/v4calibration/private. Run the following with the private issue directory name and response path.

```sh
node tools/v4/judge-record.mjs "$SEED" "$RESPONSE"
```

Every call archives the raw submission before parsing and records its status in a new attempts directory entry. Retain invalid and failed attempts. Never coach a retry. A mechanical rejection or missing submission leaves the gate open. A pending submission still requires an independent custodian to check every citation against the frames and key. Save that decision with reasons alongside review.json. Require a specific observation of each serious failure on both presentations, its timing, the affected side and the player consequence. A lucky choice, generic dislike, invented defect or citation spanning the whole clip without locating the event cannot substitute. Require the same preferred footage or consistent tie across reversals, and ties for identical footage. Ordinary alternative compositions have no prescribed winner. Do not score a personal taste difference as a planted defect. Record extraneous genuine problems separately. If a control itself is compromised, retire the issue. No passing independent assessment means the gate remains open.
