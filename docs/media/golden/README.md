# Golden frames

Twenty-five fixed shots that every art phase is measured against (`docs/AAA-PLAN.md` section 3, "Method: golden frames and remaster targets"; the rules drawn from the targets are `docs/LOOK.md`). Each is scripted in `tools/golden/scenes.js`: a fixed camera, hour, weather and game state on the phone tier, on a seeded RNG and a fixed 60 Hz clock, so a re-shoot months later frames the same moment. The scenes were framed for an upright phone (402x874).

Two rows per frame:

- **Now**: re-shot for this library from the Highland Foundry production build named in `../README.md`, in portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout's HUD (`now/<frame>-p.jpg`, `-l.jpg`, `-d.jpg`). The HUD is on, as it is in the start frame and the concept.
- **Start and target**: the November baseline (`../../golden/now/`, kept as committed then) and the Highland Foundry concept for the same camera (`../../highland/targets/`). Both are portrait only.

The [original November targets](../../golden/target/) and [November contact sheets](../../golden/sheets/) are archived alongside the baseline. Re-shoot the now row with `node tools/media/shoot.mjs golden/` (each item borrows its scene from `tools/golden/scenes.js`, with the scene's own seed). `tools/golden.sh` still shoots the 804x1748 portrait frames that `docs/golden/` compares.

## 01. Title screen

Tests: first impression.

Now, in portrait, landscape and desktop:

<a href="now/01-title-screen-p.jpg"><img src="now/01-title-screen-p.jpg" height="180" alt="Title screen, portrait 402x874"></a> <a href="now/01-title-screen-l.jpg"><img src="now/01-title-screen-l.jpg" height="180" alt="Title screen, landscape 874x402"></a> <a href="now/01-title-screen-d.jpg"><img src="now/01-title-screen-d.jpg" height="180" alt="Title screen, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/01-title-screen.jpg"><img src="../../golden/now/01-title-screen.jpg" height="180" alt="Title screen, start"></a> <a href="../../highland/targets/golden--now--01-title-screen.webp"><img src="../../highland/targets/golden--now--01-title-screen.webp" height="180" alt="Title screen, target"></a>

## 02. First frame after Start

Tests: the brief's "wow".

Now, in portrait, landscape and desktop:

<a href="now/02-first-frame-p.jpg"><img src="now/02-first-frame-p.jpg" height="180" alt="First frame after Start, portrait 402x874"></a> <a href="now/02-first-frame-l.jpg"><img src="now/02-first-frame-l.jpg" height="180" alt="First frame after Start, landscape 874x402"></a> <a href="now/02-first-frame-d.jpg"><img src="now/02-first-frame-d.jpg" height="180" alt="First frame after Start, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/02-first-frame.jpg"><img src="../../golden/now/02-first-frame.jpg" height="180" alt="First frame after Start, start"></a> <a href="../../highland/targets/golden--now--02-first-frame.webp"><img src="../../highland/targets/golden--now--02-first-frame.webp" height="180" alt="First frame after Start, target"></a>

## 03. Town square, morning

Tests: architecture, light.

Now, in portrait, landscape and desktop:

<a href="now/03-town-square-morning-p.jpg"><img src="now/03-town-square-morning-p.jpg" height="180" alt="Town square, morning, portrait 402x874"></a> <a href="now/03-town-square-morning-l.jpg"><img src="now/03-town-square-morning-l.jpg" height="180" alt="Town square, morning, landscape 874x402"></a> <a href="now/03-town-square-morning-d.jpg"><img src="now/03-town-square-morning-d.jpg" height="180" alt="Town square, morning, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/03-town-square-morning.jpg"><img src="../../golden/now/03-town-square-morning.jpg" height="180" alt="Town square, morning, start"></a> <a href="../../highland/targets/golden--now--03-town-square-morning.webp"><img src="../../highland/targets/golden--now--03-town-square-morning.webp" height="180" alt="Town square, morning, target"></a>

## 04. Market street and stalls

Tests: surfaces, props.

Now, in portrait, landscape and desktop:

<a href="now/04-market-street-p.jpg"><img src="now/04-market-street-p.jpg" height="180" alt="Market street and stalls, portrait 402x874"></a> <a href="now/04-market-street-l.jpg"><img src="now/04-market-street-l.jpg" height="180" alt="Market street and stalls, landscape 874x402"></a> <a href="now/04-market-street-d.jpg"><img src="now/04-market-street-d.jpg" height="180" alt="Market street and stalls, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/04-market-street.jpg"><img src="../../golden/now/04-market-street.jpg" height="180" alt="Market street and stalls, start"></a> <a href="../../highland/targets/golden--now--04-market-street.webp"><img src="../../highland/targets/golden--now--04-market-street.webp" height="180" alt="Market street and stalls, target"></a>

## 05. Dialogue close-up

Tests: faces, cloth.

Now, in portrait, landscape and desktop:

<a href="now/05-dialogue-closeup-p.jpg"><img src="now/05-dialogue-closeup-p.jpg" height="180" alt="Dialogue close-up, portrait 402x874"></a> <a href="now/05-dialogue-closeup-l.jpg"><img src="now/05-dialogue-closeup-l.jpg" height="180" alt="Dialogue close-up, landscape 874x402"></a> <a href="now/05-dialogue-closeup-d.jpg"><img src="now/05-dialogue-closeup-d.jpg" height="180" alt="Dialogue close-up, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/05-dialogue-closeup.jpg"><img src="../../golden/now/05-dialogue-closeup.jpg" height="180" alt="Dialogue close-up, start"></a> <a href="../../highland/targets/golden--now--05-dialogue-closeup.webp"><img src="../../highland/targets/golden--now--05-dialogue-closeup.webp" height="180" alt="Dialogue close-up, target"></a>

## 06. Town at night

Tests: local lights.

Now, in portrait, landscape and desktop:

<a href="now/06-town-night-p.jpg"><img src="now/06-town-night-p.jpg" height="180" alt="Town at night, portrait 402x874"></a> <a href="now/06-town-night-l.jpg"><img src="now/06-town-night-l.jpg" height="180" alt="Town at night, landscape 874x402"></a> <a href="now/06-town-night-d.jpg"><img src="now/06-town-night-d.jpg" height="180" alt="Town at night, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/06-town-night.jpg"><img src="../../golden/now/06-town-night.jpg" height="180" alt="Town at night, start"></a> <a href="../../highland/targets/golden--now--06-town-night.webp"><img src="../../highland/targets/golden--now--06-town-night.webp" height="180" alt="Town at night, target"></a>

## 07. Blast Wall gate, looking east

Tests: scale, vista.

Now, in portrait, landscape and desktop:

<a href="now/07-blast-wall-gate-p.jpg"><img src="now/07-blast-wall-gate-p.jpg" height="180" alt="Blast Wall gate, looking east, portrait 402x874"></a> <a href="now/07-blast-wall-gate-l.jpg"><img src="now/07-blast-wall-gate-l.jpg" height="180" alt="Blast Wall gate, looking east, landscape 874x402"></a> <a href="now/07-blast-wall-gate-d.jpg"><img src="now/07-blast-wall-gate-d.jpg" height="180" alt="Blast Wall gate, looking east, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/07-blast-wall-gate.jpg"><img src="../../golden/now/07-blast-wall-gate.jpg" height="180" alt="Blast Wall gate, looking east, start"></a> <a href="../../highland/targets/golden--now--07-blast-wall-gate.webp"><img src="../../highland/targets/golden--now--07-blast-wall-gate.webp" height="180" alt="Blast Wall gate, looking east, target"></a>

## 08. Crate Fields fight, midday

Tests: grass, robots.

Now, in portrait, landscape and desktop:

<a href="now/08-crate-fields-fight-p.jpg"><img src="now/08-crate-fields-fight-p.jpg" height="180" alt="Crate Fields fight, midday, portrait 402x874"></a> <a href="now/08-crate-fields-fight-l.jpg"><img src="now/08-crate-fields-fight-l.jpg" height="180" alt="Crate Fields fight, midday, landscape 874x402"></a> <a href="now/08-crate-fields-fight-d.jpg"><img src="now/08-crate-fields-fight-d.jpg" height="180" alt="Crate Fields fight, midday, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/08-crate-fields-fight.jpg"><img src="../../golden/now/08-crate-fields-fight.jpg" height="180" alt="Crate Fields fight, midday, start"></a> <a href="../../highland/targets/golden--now--08-crate-fields-fight.webp"><img src="../../highland/targets/golden--now--08-crate-fields-fight.webp" height="180" alt="Crate Fields fight, midday, target"></a>

## 09. Sword finisher, impact frame

Tests: VFX, weight.

Now, in portrait, landscape and desktop:

<a href="now/09-sword-finisher-p.jpg"><img src="now/09-sword-finisher-p.jpg" height="180" alt="Sword finisher, impact frame, portrait 402x874"></a> <a href="now/09-sword-finisher-l.jpg"><img src="now/09-sword-finisher-l.jpg" height="180" alt="Sword finisher, impact frame, landscape 874x402"></a> <a href="now/09-sword-finisher-d.jpg"><img src="now/09-sword-finisher-d.jpg" height="180" alt="Sword finisher, impact frame, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/09-sword-finisher.jpg"><img src="../../golden/now/09-sword-finisher.jpg" height="180" alt="Sword finisher, impact frame, start"></a> <a href="../../highland/targets/golden--now--09-sword-finisher.webp"><img src="../../highland/targets/golden--now--09-sword-finisher.webp" height="180" alt="Sword finisher, impact frame, target"></a>

## 10. Pallet Docks landmark

Tests: hard surfaces.

Now, in portrait, landscape and desktop:

<a href="now/10-pallet-docks-p.jpg"><img src="now/10-pallet-docks-p.jpg" height="180" alt="Pallet Docks landmark, portrait 402x874"></a> <a href="now/10-pallet-docks-l.jpg"><img src="now/10-pallet-docks-l.jpg" height="180" alt="Pallet Docks landmark, landscape 874x402"></a> <a href="now/10-pallet-docks-d.jpg"><img src="now/10-pallet-docks-d.jpg" height="180" alt="Pallet Docks landmark, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/10-pallet-docks.jpg"><img src="../../golden/now/10-pallet-docks.jpg" height="180" alt="Pallet Docks landmark, start"></a> <a href="../../highland/targets/golden--now--10-pallet-docks.webp"><img src="../../highland/targets/golden--now--10-pallet-docks.webp" height="180" alt="Pallet Docks landmark, target"></a>

## 11. Plumb Heights vista

Tests: depth, backdrop.

Now, in portrait, landscape and desktop:

<a href="now/11-plumb-heights-vista-p.jpg"><img src="now/11-plumb-heights-vista-p.jpg" height="180" alt="Plumb Heights vista, portrait 402x874"></a> <a href="now/11-plumb-heights-vista-l.jpg"><img src="now/11-plumb-heights-vista-l.jpg" height="180" alt="Plumb Heights vista, landscape 874x402"></a> <a href="now/11-plumb-heights-vista-d.jpg"><img src="now/11-plumb-heights-vista-d.jpg" height="180" alt="Plumb Heights vista, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/11-plumb-heights-vista.jpg"><img src="../../golden/now/11-plumb-heights-vista.jpg" height="180" alt="Plumb Heights vista, start"></a> <a href="../../highland/targets/golden--now--11-plumb-heights-vista.webp"><img src="../../highland/targets/golden--now--11-plumb-heights-vista.webp" height="180" alt="Plumb Heights vista, target"></a>

## 12. Slagworks at dusk

Tests: emissive, heat.

Now, in portrait, landscape and desktop:

<a href="now/12-slagworks-dusk-p.jpg"><img src="now/12-slagworks-dusk-p.jpg" height="180" alt="Slagworks at dusk, portrait 402x874"></a> <a href="now/12-slagworks-dusk-l.jpg"><img src="now/12-slagworks-dusk-l.jpg" height="180" alt="Slagworks at dusk, landscape 874x402"></a> <a href="now/12-slagworks-dusk-d.jpg"><img src="now/12-slagworks-dusk-d.jpg" height="180" alt="Slagworks at dusk, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/12-slagworks-dusk.jpg"><img src="../../golden/now/12-slagworks-dusk.jpg" height="180" alt="Slagworks at dusk, start"></a> <a href="../../highland/targets/golden--now--12-slagworks-dusk.webp"><img src="../../highland/targets/golden--now--12-slagworks-dusk.webp" height="180" alt="Slagworks at dusk, target"></a>

## 13. Rivet Row

Tests: industrial detail.

Now, in portrait, landscape and desktop:

<a href="now/13-rivet-row-p.jpg"><img src="now/13-rivet-row-p.jpg" height="180" alt="Rivet Row, portrait 402x874"></a> <a href="now/13-rivet-row-l.jpg"><img src="now/13-rivet-row-l.jpg" height="180" alt="Rivet Row, landscape 874x402"></a> <a href="now/13-rivet-row-d.jpg"><img src="now/13-rivet-row-d.jpg" height="180" alt="Rivet Row, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/13-rivet-row.jpg"><img src="../../golden/now/13-rivet-row.jpg" height="180" alt="Rivet Row, start"></a> <a href="../../highland/targets/golden--now--13-rivet-row.webp"><img src="../../highland/targets/golden--now--13-rivet-row.webp" height="180" alt="Rivet Row, target"></a>

## 14. Arc Field

Tests: energy VFX.

Now, in portrait, landscape and desktop:

<a href="now/14-arc-field-p.jpg"><img src="now/14-arc-field-p.jpg" height="180" alt="Arc Field, portrait 402x874"></a> <a href="now/14-arc-field-l.jpg"><img src="now/14-arc-field-l.jpg" height="180" alt="Arc Field, landscape 874x402"></a> <a href="now/14-arc-field-d.jpg"><img src="now/14-arc-field-d.jpg" height="180" alt="Arc Field, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/14-arc-field.jpg"><img src="../../golden/now/14-arc-field.jpg" height="180" alt="Arc Field, start"></a> <a href="../../highland/targets/golden--now--14-arc-field.webp"><img src="../../highland/targets/golden--now--14-arc-field.webp" height="180" alt="Arc Field, target"></a>

## 15. Gate elite fight (Shift Boss Slag)

Tests: enemy design.

Now, in portrait, landscape and desktop:

<a href="now/15-gate-elite-fight-p.jpg"><img src="now/15-gate-elite-fight-p.jpg" height="180" alt="Gate elite fight (Shift Boss Slag), portrait 402x874"></a> <a href="now/15-gate-elite-fight-l.jpg"><img src="now/15-gate-elite-fight-l.jpg" height="180" alt="Gate elite fight (Shift Boss Slag), landscape 874x402"></a> <a href="now/15-gate-elite-fight-d.jpg"><img src="now/15-gate-elite-fight-d.jpg" height="180" alt="Gate elite fight (Shift Boss Slag), desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/15-gate-elite-fight.jpg"><img src="../../golden/now/15-gate-elite-fight.jpg" height="180" alt="Gate elite fight (Shift Boss Slag), start"></a> <a href="../../highland/targets/golden--now--15-gate-elite-fight.webp"><img src="../../highland/targets/golden--now--15-gate-elite-fight.webp" height="180" alt="Gate elite fight (Shift Boss Slag), target"></a>

## 16. Night shift in the fields

Tests: night readability.

Now, in portrait, landscape and desktop:

<a href="now/16-night-shift-fields-p.jpg"><img src="now/16-night-shift-fields-p.jpg" height="180" alt="Night shift in the fields, portrait 402x874"></a> <a href="now/16-night-shift-fields-l.jpg"><img src="now/16-night-shift-fields-l.jpg" height="180" alt="Night shift in the fields, landscape 874x402"></a> <a href="now/16-night-shift-fields-d.jpg"><img src="now/16-night-shift-fields-d.jpg" height="180" alt="Night shift in the fields, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/16-night-shift-fields.jpg"><img src="../../golden/now/16-night-shift-fields.jpg" height="180" alt="Night shift in the fields, start"></a> <a href="../../highland/targets/golden--now--16-night-shift-fields.webp"><img src="../../highland/targets/golden--now--16-night-shift-fields.webp" height="180" alt="Night shift in the fields, target"></a>

## 17. Storm hour at a beacon

Tests: weather drama.

Now, in portrait, landscape and desktop:

<a href="now/17-storm-beacon-p.jpg"><img src="now/17-storm-beacon-p.jpg" height="180" alt="Storm hour at a beacon, portrait 402x874"></a> <a href="now/17-storm-beacon-l.jpg"><img src="now/17-storm-beacon-l.jpg" height="180" alt="Storm hour at a beacon, landscape 874x402"></a> <a href="now/17-storm-beacon-d.jpg"><img src="now/17-storm-beacon-d.jpg" height="180" alt="Storm hour at a beacon, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/17-storm-beacon.jpg"><img src="../../golden/now/17-storm-beacon.jpg" height="180" alt="Storm hour at a beacon, start"></a> <a href="../../highland/targets/golden--now--17-storm-beacon.webp"><img src="../../highland/targets/golden--now--17-storm-beacon.webp" height="180" alt="Storm hour at a beacon, target"></a>

## 18. Rock lookout bench

Tests: the big vista.

Now, in portrait, landscape and desktop:

<a href="now/18-rock-lookout-p.jpg"><img src="now/18-rock-lookout-p.jpg" height="180" alt="Rock lookout bench, portrait 402x874"></a> <a href="now/18-rock-lookout-l.jpg"><img src="now/18-rock-lookout-l.jpg" height="180" alt="Rock lookout bench, landscape 874x402"></a> <a href="now/18-rock-lookout-d.jpg"><img src="now/18-rock-lookout-d.jpg" height="180" alt="Rock lookout bench, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/18-rock-lookout.jpg"><img src="../../golden/now/18-rock-lookout.jpg" height="180" alt="Rock lookout bench, start"></a> <a href="../../highland/targets/golden--now--18-rock-lookout.webp"><img src="../../highland/targets/golden--now--18-rock-lookout.webp" height="180" alt="Rock lookout bench, target"></a>

## 19. Riding course, on horseback

Tests: mount, motion.

Now, in portrait, landscape and desktop:

<a href="now/19-riding-course-p.jpg"><img src="now/19-riding-course-p.jpg" height="180" alt="Riding course, on horseback, portrait 402x874"></a> <a href="now/19-riding-course-l.jpg"><img src="now/19-riding-course-l.jpg" height="180" alt="Riding course, on horseback, landscape 874x402"></a> <a href="now/19-riding-course-d.jpg"><img src="now/19-riding-course-d.jpg" height="180" alt="Riding course, on horseback, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/19-riding-course.jpg"><img src="../../golden/now/19-riding-course.jpg" height="180" alt="Riding course, on horseback, start"></a> <a href="../../highland/targets/golden--now--19-riding-course.webp"><img src="../../highland/targets/golden--now--19-riding-course.webp" height="180" alt="Riding course, on horseback, target"></a>

## 20. Zipline into town

Tests: speed, composition.

Now, in portrait, landscape and desktop:

<a href="now/20-zipline-into-town-p.jpg"><img src="now/20-zipline-into-town-p.jpg" height="180" alt="Zipline into town, portrait 402x874"></a> <a href="now/20-zipline-into-town-l.jpg"><img src="now/20-zipline-into-town-l.jpg" height="180" alt="Zipline into town, landscape 874x402"></a> <a href="now/20-zipline-into-town-d.jpg"><img src="now/20-zipline-into-town-d.jpg" height="180" alt="Zipline into town, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/20-zipline-into-town.jpg"><img src="../../golden/now/20-zipline-into-town.jpg" height="180" alt="Zipline into town, start"></a> <a href="../../highland/targets/golden--now--20-zipline-into-town.webp"><img src="../../highland/targets/golden--now--20-zipline-into-town.webp" height="180" alt="Zipline into town, target"></a>

## 21. Training Vault, Warden

Tests: interior light.

Now, in portrait, landscape and desktop:

<a href="now/21-vault-warden-p.jpg"><img src="now/21-vault-warden-p.jpg" height="180" alt="Training Vault, Warden, portrait 402x874"></a> <a href="now/21-vault-warden-l.jpg"><img src="now/21-vault-warden-l.jpg" height="180" alt="Training Vault, Warden, landscape 874x402"></a> <a href="now/21-vault-warden-d.jpg"><img src="now/21-vault-warden-d.jpg" height="180" alt="Training Vault, Warden, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/21-vault-warden.jpg"><img src="../../golden/now/21-vault-warden.jpg" height="180" alt="Training Vault, Warden, start"></a> <a href="../../highland/targets/golden--now--21-vault-warden.webp"><img src="../../highland/targets/golden--now--21-vault-warden.webp" height="180" alt="Training Vault, Warden, target"></a>

## 22. Gauntlet court, mid-wave

Tests: crowd combat.

Now, in portrait, landscape and desktop:

<a href="now/22-gauntlet-wave-p.jpg"><img src="now/22-gauntlet-wave-p.jpg" height="180" alt="Gauntlet court, mid-wave, portrait 402x874"></a> <a href="now/22-gauntlet-wave-l.jpg"><img src="now/22-gauntlet-wave-l.jpg" height="180" alt="Gauntlet court, mid-wave, landscape 874x402"></a> <a href="now/22-gauntlet-wave-d.jpg"><img src="now/22-gauntlet-wave-d.jpg" height="180" alt="Gauntlet court, mid-wave, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/22-gauntlet-wave.jpg"><img src="../../golden/now/22-gauntlet-wave.jpg" height="180" alt="Gauntlet court, mid-wave, start"></a> <a href="../../highland/targets/golden--now--22-gauntlet-wave.webp"><img src="../../highland/targets/golden--now--22-gauntlet-wave.webp" height="180" alt="Gauntlet court, mid-wave, target"></a>

## 23. Crate Titan, phase 2

Tests: boss scale.

Now, in portrait, landscape and desktop:

<a href="now/23-crate-titan-phase2-p.jpg"><img src="now/23-crate-titan-phase2-p.jpg" height="180" alt="Crate Titan, phase 2, portrait 402x874"></a> <a href="now/23-crate-titan-phase2-l.jpg"><img src="now/23-crate-titan-phase2-l.jpg" height="180" alt="Crate Titan, phase 2, landscape 874x402"></a> <a href="now/23-crate-titan-phase2-d.jpg"><img src="now/23-crate-titan-phase2-d.jpg" height="180" alt="Crate Titan, phase 2, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/23-crate-titan-phase2.jpg"><img src="../../golden/now/23-crate-titan-phase2.jpg" height="180" alt="Crate Titan, phase 2, start"></a> <a href="../../highland/targets/golden--now--23-crate-titan-phase2.webp"><img src="../../highland/targets/golden--now--23-crate-titan-phase2.webp" height="180" alt="Crate Titan, phase 2, target"></a>

## 24. HUD and bag panel

Tests: UI.

Now, in portrait, landscape and desktop:

<a href="now/24-hud-bag-panel-p.jpg"><img src="now/24-hud-bag-panel-p.jpg" height="180" alt="HUD and bag panel, portrait 402x874"></a> <a href="now/24-hud-bag-panel-l.jpg"><img src="now/24-hud-bag-panel-l.jpg" height="180" alt="HUD and bag panel, landscape 874x402"></a> <a href="now/24-hud-bag-panel-d.jpg"><img src="now/24-hud-bag-panel-d.jpg" height="180" alt="HUD and bag panel, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/24-hud-bag-panel.jpg"><img src="../../golden/now/24-hud-bag-panel.jpg" height="180" alt="HUD and bag panel, start"></a> <a href="../../highland/targets/golden--now--24-hud-bag-panel.webp"><img src="../../highland/targets/golden--now--24-hud-bag-panel.webp" height="180" alt="HUD and bag panel, target"></a>

## 24b. HUD and controls in play

Tests: action cluster, target frame, tracker.

Now, in portrait, landscape and desktop:

<a href="now/24b-hud-controls-p.jpg"><img src="now/24b-hud-controls-p.jpg" height="180" alt="HUD and controls in play, portrait 402x874"></a> <a href="now/24b-hud-controls-l.jpg"><img src="now/24b-hud-controls-l.jpg" height="180" alt="HUD and controls in play, landscape 874x402"></a> <a href="now/24b-hud-controls-d.jpg"><img src="now/24b-hud-controls-d.jpg" height="180" alt="HUD and controls in play, desktop 1440x900"></a>

Start and target:

<a href="../../golden/now/24b-hud-controls.jpg"><img src="../../golden/now/24b-hud-controls.jpg" height="180" alt="HUD and controls in play, start"></a> <a href="../../highland/targets/golden--now--24b-hud-controls.webp"><img src="../../highland/targets/golden--now--24b-hud-controls.webp" height="180" alt="HUD and controls in play, target"></a>
