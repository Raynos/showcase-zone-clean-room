# HUD

The HUD's design and its contract with the rest of the game. It replaces
the HUD parts of `docs/UI-ENGINE-PLAN.md` (U1 to U3 and U5's HUD) and is
built on the study in `docs/HUD-STUDY.md`. Code: `src/ui/hud.ts`,
`src/ui/layout.ts`, `src/ui/quick.ts`, `src/ui/style.css`,
`src/ui/chat.ts`. Check it with `tools/hud-matrix.sh`.

## Principles

1. A phone has **seven regular actions plus a dedicated repair kit**.
   The normal count includes the cluster, the context seat and the
   interaction prompt. The prompt takes the context seat's turn.
   The repair kit is the sole extra seat for the action thumb.
   In playtests the shared seat could swap weapons or change the camera
   while someone was trying to heal. A stable position keeps the emergency
   tap predictable while moving, aiming and fighting.
   Melee has the primary, dodge, jump, up to three skills and the context
   seat. Orbit has fire, three skills, dodge, aim and the context seat.
   Its jump and reload live in the quick wheel. Classic has fire, aim,
   dodge, jump, a skill fan, the context seat and reload when needed.
   The extra aimed fire button belongs to the stick thumb. The stick,
   minimap, menu, camera recenter and chat remain outside the action count.
2. **One primary button.** Attack (or Fire) is the only large, warm
   button: 72 pt, 18% of a landscape phone's height (84 pt in the orbit
   layout). Every other is 44 to 52 pt. Nothing a thumb uses in a fight
   is under 44 pt.
3. **Icons, not words.** No button carries a label. A skill's name is in
   Character, Loadout; it is shown over the health bar the first three
   times the skill is used, and on a desktop when the pointer is on its
   hotbar slot.
4. **What cannot be used is not shown.** No padlocks. A locked skill slot
   or a locked Overdrive takes no space and draws nothing.
5. Mount, emote, chat, the view toggle and the five panels remain
   available from one chip or one menu glyph.
6. **Context decides.** The HUD knows six contexts: exploring, fighting,
   aiming, riding, talking, and a boss. Each shows only what it needs.
7. **Information appears when it changes and fades when it does not.**
   Health and energy at full and out of a fight, scrip, the zone name,
   chat lines and experience fade after a few seconds without change. The
   quest line stays while exploring and goes in a fight.
8. **The middle belongs to the game.** On a landscape phone and a desktop
   the HUD draws nothing between 30 and 70% of the width and 22 and 75%
   of the height, except the interaction prompt, combat text, the
   crosshair, the quest waypoint (a marker in the world) and a choice
   the player opened. This binds every system
   that draws over the view, not only the HUD's own frames: see
   "Overlays".
9. **Every element earns its place.** If it is on screen, a player needs
   it now, in this context.
10. **One system.** Phone landscape, phone portrait and desktop are three
    tables over the same slots and the same buttons; left-handed is the
    mirror of each, and every offset is measured from the safe area.

## Decisions

**Skills.** A weapon has four skills; three are slotted in Character,
Loadout (the third slot opens at level 6), as combat already has it. The
cluster shows the slotted skills and nothing for an empty or locked slot.

**The context seat** sits above jump, or above aim in the orbit layout.
`Hud.ctxPick` selects its current action.

- An interaction prompt takes priority and supports holding for the wheel.
- A mounted character gets Dismount or Step off.
- In combat the first available action wins in the order Overdrive,
  Grapple and weapon swap.
- Out of combat Grapple takes priority near a hook, followed by Mount
  and weapon swap. A survey from a safe lookout keeps swap accessible.

A tap is the button's own action, on release. A hold of a third of a
second on the seat or on the prompt opens the quick wheel under the
thumb, which carries what the seat is not showing. The cluster dims while
the wheel is open.

**Overdrive.** The meter is a thin gold arc round the primary button, so
its progress is seen without a button. The Overdrive button exists only
while the meter is full or the ultimate is running, and it takes the
context seat in a fight with a pop and a gold pulse; out of a fight a
full meter waits on the arc. On a desktop it is a hotbar slot once it is
unlocked, with the meter as its fill.

**Heavy attack, counter, draw.** Tap or hold the primary and drag to
steer. A perfect dodge lights the primary and puts a steady Counter
caption inside the touch button. The mint ring drains with the real
counter window. The second trigger shows the same ring while aiming.
Desktop shows Counter · LMB above the hotbar. If Big Pallet has left the
reticle, the Turn or Aim instruction takes precedence until the shot
lines up.

**Target lock.** No button. Combat already targets automatically in a
fight and a tap on a robot picks it. The frame at the top is the control:
tap the target frame (or the boss bar) for the next target, hold it to let
go. Tab still cycles.

**Weapon swap and the quick wheel.** The weapon chip shows the other
weapon. A tap swaps on release. A hold opens the wheel. When the player
has one weapon, the chip shows three dots and a tap opens the wheel too.
Slide onto an item and release, or release and tap one. Tap elsewhere
to close it. The fan grows beyond five items to keep them separated.

The wheel offers unlocked actions the current stance needs, including
weapon swap, Overdrive, Draw and Grapple when another action occupies
the seat. Mount and Board are available outside combat. Heal Kit
appears on the wheel while riding with kits in stock. Emote, Chat
and View sit at the end.

**Repair kits** have a dedicated 48 pt button on foot, centred 117 pt
in and 26 pt up from the safe bottom corner at scale 1. This placement
mirrors for left-handed play. Pressing or holding it requests one heal.
It never swaps weapons, changes view or opens the wheel. The count
stays visible, the face brightens below half health, and a cooldown
sweep and seconds show when the next kit will be ready. An injured
player with empty stock sees a zero. On a mount kits are in the wheel.
Desktop retains the hotbar and H key.

**Mount.** In the wheel once there is a mount to call (the horse comes
from Wren's job at the stable, the hoverboard from one finished Trick
Session at the park). Both are called anywhere outdoors, either side of
the wall, out of a fight; never in the Training Vault or the arena. Mount
is the horse once the whistle is learned, else the board; with both, the
board is a second wheel entry, Board, beside Mount (no thumb seat of its
own). The context seat shows Mount out of a fight when a mount can be
called, and Dismount or Step off
while riding; the swap is then in the wheel. Desktop: hotbar, key X for
Mount and key Z for the board.

**Emote, chat.** Emote is in the wheel and in the chat panel. Chat is one
glyph in the stick-side bottom corner while exploring. Its last lines are
the feed: up to three single lines under the quest line, in the same
column and type, that fade after nine seconds. In a fight the glyph and
the zone's talk go and the feed is two lines of loot, quest and warning.
Desktop: a chat window, bottom left, with tabs.

**Grapple.** Earned by finishing the Grapple Course once (the course's
own rings need nothing). From then on hook rings hang on tall things
across the zone (`data/hooks.ts`), on both sides of the wall, and the
ring in reach nearest the middle of the view lights amber with the
reticle on it. In a fight a robot in reach can be the one in its sights
instead (the target first). Grapple then takes the context seat; when
the seat shows another action such as Overdrive it is in the wheel,
and while the fight pull cools it is in the wheel dim with its seconds.
It shares the regular action budget. Never mounted, never
indoors. Desktop: hotbar, key Y, at what the middle of the view is on.

**Holster.** In the wheel on foot: Holster puts the weapon on the back,
so the hands are empty and the view is from behind, whatever the weapon.
The same entry then reads Draw and the weapon's name; in a fight it is in
the wheel only to draw. An attack, a skill or Overdrive with empty hands
draws the last weapon: a blade swings on the same press, a bow, crossbow
or rifle only comes up to the eyes, and the next press shoots. A swap
draws the weapon it brings in. "First person" in Settings still wins.
No thumb seat of its own. Desktop: hotbar, key U.

**View toggle.** In the wheel and in Settings. Desktop: micro menu.

**Recenter camera.** Tap the framed eye above the action buttons,
or press N on desktop. This restores the horizon and follows the
character's heading or the selected melee opponent. It preserves both
the current weapon and camera mode. The eye has a 44 pt touch target
and mirrors with the controls. It stays clear while aiming down sights
or choosing a menu or wheel item.

**The six menus.** One menu glyph, top corner on the thumb side. It opens
a tray: Pack, Quests, Map, Character, Tally, Settings, with the clock,
scrip, place and experience written under them. The minimap still opens
the map and the quest line the journal. Desktop: a micro menu row, bottom
right, with a key on each (the Tally Book is `K`).

The tray is a grid (`hud.trayCols`). A phone on its side has room for one
row. An upright phone gets one row up to five entries and two rows past
that: six is three and three, seven or eight is four across. That is the
references' answer too: a grid of glyphs with a word each, never a row
that scrolls. The tray hangs from the glyph and is held inside the safe
area whatever its width (`hud.trayFit`); its first entry was once cut to
"ACK" by the left edge.

**Counts on the menu.** `hud.menuBadge(id, n)` puts a count on a menu
entry and the sum on the menu glyph: perk points to spend, on Character.
It is a quiet number, not a pulse and not a headline: a level's headline
says what the level opened and nothing about points. A pip without a
number (`alert`) still means "look here" (a quest to hand in).

**Frame rate.** Always there, as the references show ping: two digits in
9.5 pt on the top edge beside the minimap, no box. Tap for the detail.

**Scrip.** Shown for four seconds when it changes, beside the menu glyph;
always in the tray, the Pack and shops.

**Clock.** In the tray and the map. Night and storm, which matter in
play, are icons in the buff row. Desktop: under the minimap.

**Experience.** A hairline under the health bar that shows for five
seconds when experience is gained. The level is beside the health bar.
Desktop: a hairline under the hotbar with the numbers, always.

**Health numbers.** The current value, beside the bar, only while hurt.
Desktop: current and maximum, always.

**Zone name.** The name stays under the minimap on desktop. On a phone
it appears there for five seconds when entering a zone. On arrival in
Brasswick the headline and clock pennant sit to one side of the street
to keep the tower and Odell in view. Indoors, `hud.placeName` gives
the place's own name, such as Training Vault or Titan's Arena.
The zone's headline in the lane is true
only while the hero stands in that zone, in the open and on their feet:
a fast travel, a door into the vault, the gauntlet or the arena, or a
fall puts it away at once, and it is not raised indoors or started while
a conversation, a menu or a cutscene has the screen. Those rules are
the zone's, not the lane's: `enclosed` and `screenBusy` in
`systems/intro.ts`.

**Shooter stance.** Fire is the primary: a tap or a hold shoots, and
the bow still draws on a hold and looses on release. A phone has two
layouts for it, chosen in Settings, Controls ("Ranged layout": Orbit or
Classic). The orbit layout is the default on a phone, upright and on its
side; a desktop keeps the classic hotbar until the player picks Orbit.
Melee is the same in both.

*Orbit.* A larger fire (84 pt) with the three skills and the context
seat round it at one distance, each skill its own button; dodge and aim
on the edge. Aim has jump's seat and is a toggle: a tap aims down the
sights, a tap again leaves (Settings, Aiming can make it a hold). Jump
is in the quick wheel on foot, at its head, and back on its seat in the
saddle, where aim and the skills go. Reload has no button: an empty
magazine, or fire on one, reloads, and the wheel carries Reload while
the magazine is short. Aiming down sights the left-thumb fire comes
over the stick, as in the classic layout. The action thumb keeps up to
seven regular controls and the repair kit on foot, including while
aiming or using the grapple.

*Classic.* Aim and dodge are permanent; jump is too, except while aiming
down sights, when the left-thumb fire button takes its turn (the right
thumb is busy on the view). Reload appears only while the magazine is
short of full (the bow has none) and carries the magazine count. The
three skills share one seat, where the third skill sits in melee: a tap
is the first skill, a hold fans out the other two with their names and
cooldowns (slide onto one, or let go and tap). Two pips on the seat's
rim say the other two are there, lit while each is ready. The context
seat is as in melee, on the same seat.

**Riding.** The cluster shows what a rider can do: jump, and on the board
in the park its two tricks and the flip. The context seat is Dismount.
Attack, skills, Overdrive and the shooter's buttons are gone until the
hero is on foot, on a phone and on a desktop hotbar alike, and their keys
do nothing (the mount swallows them). A hit in combat throws the rider
off either mount. Interaction prompts stay live on a horse and on the
board out on open ground (`systems/interact.ts`): what is done on foot (a
talk, a stall, a board) steps the rider down first, and what is done
from the saddle (`saddle: true`, a riding course's start) leaves them on.
Inside the Hoverboard Park the board suppresses prompts.

**Talking, and panels.** The whole HUD is hidden while a dialogue is open,
and on a phone under any full-screen panel. The notice lane still shows;
a tip does not (its control is away).

**Boss.** The boss bar takes the top centre. On a phone the target frame
goes (the plates carry an add's health, and the boss bar is the target
control); on a desktop it steps down under the bar. The quest line and
chat go, as in any fight. The notice lane hangs under the bar.

## Nameplates

Robots carry a plate only as far as it helps (`hud.plate`, `focus`):

- **The target and every elite or rare:** the full plate (level, name,
  health, stagger, status icons). The target's bar is wider and ringed.
- **Any other robot:** a thin health bar once it is hurt or hunting, and
  nothing before.
- **No two plates overlap.** Each frame they are placed in rank (target,
  elite, a marked NPC, then the nearer): one that would cross another
  steps up clear of it, and in a crowd sits the frame out.
- **Damage numbers stop under a plate** and slide out sideways.
- A broken robot says BROKEN once, over its head as it breaks; the
  target frame shows the state as an icon and a white bar, with no word.

Who a plate belongs to is its colour, before any word is read:

| Who             | Name            | Under the name           |
|-----------------|-----------------|--------------------------|
| Robot           | white           | red bar                  |
| Elite, rare     | gold, purple    | red bar                  |
| Townsperson     | green           | trade, amber capitals    |
| Other player    | periwinkle blue | guild or title, same hue |
| Someone's fight | grey            | grey bar, whose it is    |

Another player's plate (`cls: 'npc lz-adv'`, `ui/living.css`) carries
the level as a chip before the name. A friend's health bar is green (an
escort, a stack being defended: any `npc` plate given `hp`).

A name in the world never runs through the HUD's own words. A plate
whose box would cross the quest column's lines, a chat line, the notice
lane, the timer, the target frame or the boss bar is left out for the
frame (`hud.keepOut`, measured four times a second).

### Elites and bosses on the frame

Every elite-class robot has a signature mechanic (docs/COMBAT.md,
"Elites and bosses"). `ui/mechRead.ts` reads what it is doing, and
`hud.drawMech` shows it as one row: on the target frame in the line
"Elite" had, so the frame grows no taller; on the boss bar under its
sub line. The row is a chip, then the answer in a few words.

| State  | Chip                         | Examples                |
| ------ | ---------------------------- | ----------------------- |
| weak   | struck solid, gold, pulsing  | Venting, Grounded 2 s   |
| rage   | red outline                  | Overtime, Grudge, Laser |
| shield | pale outline, shield glyph   | Shelled, Front shield   |
| timer  | amber outline with a bar     | Deadline, Laser lock    |
| note   | no chip: the answer only     | Dodge the dive          |

A state is a glyph and a word, never colour alone. A clock is a bar on
the chip, a grudge is three pips. An opening (a stun that takes extra
damage: grounded, dazed, venting, line cut) and the Titan's planted fist
drain on the bar with their seconds beside the word; a deadline counts
its last ten. The bar and the seconds change in place, so the chip's
pulse never restarts.

**One place per fact.**

- The target frame carries name, level, health and stagger. A robot on
  the frame yields its world plate. During a brood fight the mother stays
  on the frame with her own health, shell and larva count. A selected
  larva keeps its name and health beside its body. The reticle still tracks
  the selected robot, including any roaming robot caught in the fight.
- *What it is doing now*: the chip.
- *What to do*: the few words after the chip.
- The introduction appears once when a fight starts, unless the active
  counter already teaches the mechanic. A hold on the frame shows the
  longer explanation. Keep holding to let the current target go.
- *A state word over the robot* (GROUNDED, VENTING, PLATED): a short
  floater on its own dark plate with a hairline, gold when it is good
  for the player. It rises straight, lasts 1.3 s, and reads over a
  night sky, sand or the robot's own glow. No floater, word or number,
  is drawn over the frame, the boss bar, the lane, the timer or the
  quest column: it is pushed below them.

A boss with phases says which it is in ("Phase 2 of 3") unless its own
script names them, and the bar's ticks mark where the phases turn.

**The Warden's final question** reads on its bar: "Question" while the
lamps are shown, then the seconds left on a draining bar and three pips
that fill as lamps are answered. A wrong answer shakes the chip once,
empties the pips and says the question comes again. The order is never
written down: remembering it is the exam. The lamp asked next is marked
at the edge of the view only while it is out of sight (a cyan point and
arrow, `hud.drawPoint`), which gives away no more than the hall does:
that lamp already pulses hardest.

## Overlays

Everything that appears for a moment, whichever system raises it, goes
through one of the lanes below. No system draws its own toast, card or
meter (`tools/hud-matrix` fails a stray one).

**The lanes.**

- **Notice lane** (`ui/notices.ts`, the `banner` slot). Top centre. One
  item at a time: a toast, a headline or a tip. The rest wait in a queue
  of four, highest priority first; an item that overflows or waits too
  long is dropped, and a toast that is dropped is written to the feed. The
  same message again ("Mites broken: 3/5" then "4/5") replaces in place.
- **Top-centre stack.** The target frame or the boss bar, then the timer
  slot's line (a course or wave timer, the crate's channel bar), then the
  notice lane. The HUD measures them and hangs each under the one above
  (`laneStep` in `hud.ts`), so they never cross; with all three up on a
  landscape phone the lane ends at 30% of the height.
- **Caption** (the `caption` slot). A refusal ("Not enough energy") and a
  skill's name on first use. Immediate; the last one wins. Over the
  health bar on a landscape phone, beside the hero's feet on the stick
  side in portrait, over the unit frame on a desktop: never on the hero.
- **Feed** (the `log` slot, under the quest line). Loot, quest and chat
  lines, one line each, cut with an ellipsis; the chat panel has the rest.
- **Left column.** The quest line first, then what the zone adds (the
  crate drop's line, a bounty), then the feed. One column of bare text on
  the stick side. Its budget on a phone is one quest and the drop's
  line; until bounties open every form shows one such line at most, the
  drop (which is timed) over the bounty (`.early`). When they open is
  `bountiesOpen` in `systems/intro.ts`, which also gates the lines
  themselves; the HUD keeps no rule of its own.
- **The column and the lane on an upright phone** share the top of the
  screen. The quest line keeps its place: a lit notice hangs under the
  column's last line (`laneStep`), and the feed, which only passes,
  fades out while a notice is lit over it and comes back after.
- **Health bar's end.** The kill streak (`hud.setStreak`).
- **Edge chip.** An offer that needs a choice (the tuning offer): one
  44 pt chip under the menu glyph; a tap opens the choice in the middle.
- **World.** Damage text, plates, the reticle, hurt arcs, wind-up arrows.

**One family.** Bare type with the quest line's shadow, 11 to 13 pt, an
icon and the title in the kind's colour, a quieter line under it. A
headline is the same line a size up on a hairline. No panels, no bands.

**In a fight** the lane carries only what the fight needs: a warning to
act on, an encounter's own call-outs (a boss, a vault chamber, the
gauntlet), and a first-time tip that points at a control. Rewards and news
become feed lines. Headlines wait for the fight to end.

| Overlay               | Lane        | Pri | Max | In a fight         |
|-----------------------|-------------|-----|-----|--------------------|
| Damage and XP text    | world       | -   | 40  | shows              |
| Plates, reticle       | world       | -   | -   | shows              |
| Hurt arcs             | round hero  | -   | 5   | shows              |
| Wind-up arrows        | screen edge | -   | 4   | shows              |
| Low-health vignette   | screen edge | -   | 1   | shows              |
| Refusal, skill name   | caption     | now | 1   | shows              |
| Warning to act on     | notice      | 5   | 1   | shows              |
| Encounter call-out    | notice      | 5   | 1   | shows              |
| Boss intro, DOWN      | notice      | 5   | 1   | shows              |
| Level up, quest done  | notice      | 4   | 1   | waits; feed line   |
| Zone name             | notice      | 4   | 1   | waits 8 s          |
| Cratefall, rare, etc. | notice      | 4   | 1   | waits 10 to 20 s   |
| Tip about a control   | notice      | 3   | 1   | shows, sentence    |
| Tip, other            | notice      | 3   | 1   | waits              |
| Quest, secret toast   | notice      | 3   | 1   | feed line          |
| Quest count toast     | notice      | 3   | 1   | quest line only    |
| Loot, good, pb toast  | notice      | 2   | 1   | feed line          |
| Info toast            | notice      | 1   | 1   | feed line          |
| Loot, chat, sightings | feed        | -   | 3   | 2; no chat         |
| Quest line            | left column | -   | 1   | on change, 7 s     |
| Cratefall line        | left column | -   | 1   | only at the drop   |
| Wave or course timer  | top stack   | -   | 1   | shows, one line    |
| Crate channel bar     | top stack   | -   | 1   | shows              |
| Kill streak           | health bar  | -   | 1   | shows              |
| XP-boost note         | under scrip | -   | 1   | hidden             |
| Tuning offer          | edge chip   | -   | 1   | hidden             |
| Quest waypoint        | free band   | -   | 1   | hidden             |
| Interaction prompt    | prompt      | -   | 1   | shows              |

**The mouse.** A click on the game view takes the mouse (pointer lock)
and does what the button does, in the same click: left attacks, fires or
starts the draw; right aims with a ranged weapon and rolls with a blade
once the mouse is held. `Esc` gives the mouse back, and a second `Esc`
opens Settings. Until the browser grants the mouse, or where it will
not, a left drag still turns the view. With a window open a click
belongs to the window: inside it works the window, outside it closes
it, and neither takes the mouse nor swings; opening a window gives the
mouse back. Hints say "click", not "tap", on a desktop (the title,
loading). The line under a cutscene is the HUD's: `hud.skipWords()`
("TAP TO SKIP" on touch layouts, "CLICK OR SPACE TO SKIP" on a desktop)
in `.skiphint`, bare type low on the frame. START on the title plays the
interface's rising cue (`ui_open`), not a quest's.

**Tips** (`systems/coach.ts`) are worded for the controls on screen
(`hud.touchUi`), not for the pointer last seen: touch wording with the
control's own glyph on a phone layout, key caps on a desktop. A tip that
teaches a control names it in `at`; the HUD pulses that control while the
tip is up (`.teach`). First-use lessons put HOLD, ROLL or KIT on the
touch button itself, including in a left-handed layout. A low-health kit
lesson takes priority. The ram gives its own directional roll cue during
the charge. A tap on a tip puts it away.

**Finish and Punish** show the recipient and the remaining window on the
interaction prompt. A touch commits on press so the last visible opening
is usable. A short result names the defeated robot, the partial hit or the
closed opening. Other interaction prompts keep the hold for the wheel.

**The streak** is a flame, the count and the XP multiplier at the far end
of the health bar, with a hairline that runs down as it cools; the tier's
name shows for two seconds when a tier is reached. Over the bar where the
bar is at the bottom, under it where it is at the top.

**The waypoint** (`systems/guide.ts`) keeps to `hud.freeBand()`: inside
the HUD's columns, so an off-screen target's arrow never lands on the
quest line or the cluster. On a wide screen the band's top is above the
clear middle, and an arrow that would land on its bottom edge (over the
hero) goes to the nearer side. On an upright phone the band also ends
above the thumb cluster's highest seat. A phone held sideways has no free
edge (the band starts a third of the way in), so there an off-screen
target's arrow and distance follow the words of the tracked quest's first
objective ("Crate Mites broken 0/5 > 62 m", `hud.wayDock`). That line
keeps the room for them whether they are there or not, so the quest's
name is never cut and nothing re-wraps. A target in view keeps its
marker in the world. The distance is one line centred under the marker;
near the band's edge it hangs inward from the marker instead, so it
never runs over the quest column nor off the screen.

A nearby interaction moves the direction into the quest column. During
the courier chase the player sees the current step and the moving crate's
identity. The directional arrow returns when the crate leaves view. An
active brood fight in view or a nearby supply drop takes priority over
distant errands. Within 18 m of a landed drop, gold stars identify its
guards. The drop card gives a live count and points to the selected guard
or the nearest survivor. After the last guard falls, it points back to the
crate through the claim window.

**Key caps follow the layout.** A key is printed (`Esc`, `Space`, `E`,
the hotbar's keys, Settings' Keys page) only on the desktop layout
(`body.desktop` is the form, not the pointer last seen). A mouse on a
window the size of a phone gets the touch layout and no key caps.

## Panels

Every screen behind the menu glyph, the vendors, the conversation and the
title is one frame (`ui/panels.ts`, `ui/panels.css`, parts in
`ui/components.css`, colours and sizes in `ui/tokens.css`). The study is
`docs/HUD-STUDY.md`, "Panels".

**The frame.** Head (icon, title, the purse when the screen spends scrip,
close), sections, content, and a foot for what is selected and its
action. Three shapes, chosen by the screen alone:

| Shape         | When                   | Sections       | Detail        |
|---------------|------------------------|----------------|---------------|
| Bottom sheet  | phone upright          | bar at bottom  | under list    |
| Window, short | phone on its side      | rail, 132 pt   | right, 300 pt |
| Window        | 700 pt wide and up     | rail, 164 pt   | right, 340 pt |

- The sheet is as tall as what it holds, from 52% to 84% of the height
  (the map: 90%), and stops above the home indicator. While it stays
  open it only grows: a shorter section, or the next menu screen from
  the strip, leaves the top edge and the strip where they were. The
  windows sit inside both notches. A desktop window is 980 px wide and as
  tall as its content, from 500 to 760 px, then it scrolls.
- **Close:** the X (44 pt), a tap outside, a drag down from the head on
  the sheet (past 96 pt, or a flick), `Esc` on a desktop. A screen opened
  from another (the armoury from a conversation) shows Back, and close
  returns there first.
- **Sections** are tabs with an icon and a name, 44 pt or taller: under
  the thumb along the sheet's foot, down the left edge of a window.
  A count rides the name as a small figure, never in brackets.
- **A switcher** for the five menu screens (pack, character, quests,
  map, settings) is in every head: beside the title in a window, with
  the keys on a desktop (`I P L M Esc`); a strip of five across the top
  of the sheet, the open one lit.
- **Opening** takes the controls: the stick and the look let go, held
  buttons release, and the thumb that was on the stick takes it up again
  if it is still down when the screen closes. Settings and the title
  pause the world; every other screen dims it and leaves it running.
- **Motion** is one 180 ms slide or fade (`--t-sheet`), presses 70 ms;
  reduced motion makes both instant.

**Rules a screen keeps.**

1. One orange button in view: the action the screen is for. A price in a
   list row is gold on dark (`.pn-btn.buy`); a choice that spends points
   or fills a slot is cyan; a button that cannot be used now is dark with
   grey words and says why.
2. No target under 44 pt on a phone (24 px for a mouse). Item cells are
   52 pt or more.
3. No type under 11 pt, the map's names included.
4. Nothing under a notch or the home indicator.
5. Rarity is one colour everywhere (`--r-common` to `--r-epic`): the
   cell's rim, the word in the detail, the tuning's name.
6. An empty list is drawn and says what fills it.
7. No text is cut: a title that will not fit drops a size before it gets
   an ellipsis.

**The screens.**

| Screen      | Sections                 | Its one action             |
|-------------|--------------------------|----------------------------|
| Pack        | items, gear              | use; equip to slot 1       |
| Sell        | (the pack as a counter)  | sell the stack             |
| Character   | overview, loadout,       | none: slots and points     |
|             | perks, records           | are cyan                   |
| Quest log   | active, open, done       | track                      |
| Map         | none                     | none: it is a chart        |
| Settings    | controls, camera,        | none; reset is red         |
|             | aiming, display, sound,  |                            |
|             | game                     |                            |
| Armoury     | weapons, supplies, sell  | none: prices are gold      |
| Outpost     | supplies, sell           | none: prices are gold      |
| Workshop    | none                     | none: prices are gold      |
| Board       | bounties, hunts, wanted  | claim, when one is ready   |
| Trophy wall | none                     | none                       |
| Title       | none                     | start or continue          |

- **Map.** Each band is washed and outlined in its colour and named with
  its levels; the legend lists the bands with the same swatches, and
  the markers. The player is a white arrow in a cyan ring. Drag pans and
  a pinch or the wheel zooms; the buttons zoom and centre. The tracked
  quest is a chip that opens the log.
- **The map's layout** is one pass a frame (`mapPanel.ts`, `gather`,
  `place`), so nothing is drawn over anything else:
  1. Markers that would touch at this zoom gather into one, foremost
     first (objective, posts, great places, places, gates, adventurers).
     It wears its foremost member's face and a count; a tap zooms in on
     it, a closer zoom opens it, and at the closest zoom a tap names
     what is there. A post is never opened by a tap: a tap travels. An
     adventurer behind a place is hidden, not counted.
  2. Names go down in order of weight, each trying a few places (under
     its marker, over it, beside it) and left out when none is clear of
     the fixed chips and buttons, the markers, the player, and the
     names already down. Zooming in brings the rest.
  3. A band's name is placed first, in the part of the band that
     shows, clear of the chips and of the next band's name, where it
     covers the fewest markers; it is drawn last, over the markers, in
     a dark halo. The town's name runs along its north wall.
  4. Nothing is named under the place chip, the quest chip, the
     buttons, the compass, or an open legend or travel list (measured
     from the DOM; an open card also puts the two chips away).
  Robots are dots under the markers. An adventurer's dot is the blue of
  their nameplate. An area objective (a guide `Target` with `r`) is a
  washed, dashed ring on the map and the minimap, and to someone inside
  it the ring is the marker; one that walks (an escort) is a dot with a beat
  that eases after it.
- **Fast travel** lives on the map. Every signal post is a marker: a lit
  one a disc in its colour with a beat, tapped to travel; a dark one a
  dashed question mark with no name. `Travel` opens the same posts as a
  list (a post's own terminal opens the map with the list up): lit rows
  name the post and its band, dark rows say `Unknown post` and which
  band to look in. Choosing a lit post asks first (`Travel` / `Stay`).
  A refusal is said in words, at the head of the list and on a tap:
  in a fight, indoors, during a timed run or an escort, or too soon
  (`hooks.travelBlocked`). Settings keeps the return to the square.
- **Settings.** Seven groups, each a screen or less. The first is named
  for the hand in use, Touch or Keys (left-handed, vibration, the
  ranged layout, Orbit or Classic, with a line on what each is, and how
  to play with that hand, not both). Camera (view, look speed, invert,
  follow; first-person field of view upright and sideways, the tilt
  toward a close target (off until asked for) and the wider view beside
  big robots). Aiming (aim button stays or holds, stays by default on
  a phone and with the right mouse button; speed when aimed, aim assist
  and its two strengths, gyro). Display (quality, frame-rate
  counter, damage numbers). Sound (everything, music, effects,
  ambience: `master`, `music`, `sfx`, `ambience`). Comfort (reduce
  motion, screen shake, head bob and its amount, flashes). Game (return
  to town, save, start over). `panels.open('menu', { tab })` lands on
  one.
- **Reduce motion** (`reduceMotion`, or the device's own preference,
  which cannot be switched off from here) marks the page
  (`data-motion=reduced`): sheets, the conversation, the title, loading
  and headlines cut in (1 ms), a line of speech is shown whole, and the
  camera does not shake. `flash` caps how bright a blast may light the
  screen. First-person head bob and the particle system read the
  device's preference themselves, not yet the setting.
- **Trophy wall.** A plaque not yet earned is not a row of question
  marks: it names the quarry and where it lives, and shows how far the
  hunt has come (`37 / 120 broken`), or for an elite that it is not yet
  broken. Its picture is the quarry's own outline
  (`public/ui/robot-<kind>.webp`), dim for a kind and red for a wanted
  elite, which wears its family's shape; the two hunts with no one kind
  (rare, night shift) keep the trophy.
- **An outpost's stall** is the shop under its own name (`Tallyline
  Supplies`), with Supplies and Sell and no weapons rack
  (`open('shop', { from: 'vend_b1' })`).
- **The Tally Book** (`panels/tally.ts`, `panels/tally.css`) is the
  sixth menu screen. Its language:
  - *How full*: a ring with the percentage, the count beside it, and one
    line naming the set nearest to done.
  - *Kinds of find*: twelve tiles, four across on a phone and six in a
    window, each a glyph, one word and a count, with a line on its foot
    for progress and a tick in the corner when the kind is complete.
    The twelfth tile counts by place.
  - *Entries*: struck (a solid disc with a tick, the name in bold) or
    open (an empty dashed ring, the hint in lighter type). The two read
    apart by shape and weight, not by colour. A hint never names a
    coordinate.
  - *Sets*: nearest to done first, paid ones last. Each shows what it
    pays as chips (scrip, an item with its art, a title, a perk point, a
    tuning) and is one tap from its entries.
  - *Shifts* (after hours): a record card for each run: best, a medal
    row with the par figures, the next run's rule as a named chip with
    its one line, and what the first clear pays (ticked once paid). The
    Long Shift's card adds a bar toward its 20-wave reward. Nothing on
    the tab counts down or says when anything resets: nothing does.
    Course medals are a table.
  - *Trade*: Old Bram's exchange is a shop row for row, priced in cogs.
    Away from his bench the prices are dimmed and one line says why.
- **Medals** (`common.ts`, `medal`, `medalRow`) are a ribbon and a disc
  with the podium place in it: 1 gold, 2 silver, 3 bronze. Earned is
  struck solid; not yet earned is an empty dashed outline. Under 24 px
  the figure is left out and the medal's name stands beside it.
- **A choice** (`panels.choose`) is a heading, one line, and a stacked
  button for each answer. One answer may be the accent; what it means
  sits above the buttons (a rule chip with its one line, a medal row,
  the best so far). Putting it off is a bare word, never a slab. The
  portal's Overtime card is one of these.
- **A sheet that commits to nothing** (a notice, a board to read) has no
  accent: `confirm(text, yes, no, 'quiet')` draws a plain hairline and a
  quiet button. `notice()` is always quiet.
- **The fall** is not a panel (`hud.downed`, raised by the `DOWN`
  banner): the word, a bar that runs out at the respawn, a line saying
  nothing is lost; the controls dim, menus close, tips wait.
- **A level** is the notice lane's headline, shown on the kill that
  earned it, with what it opened under the number.
- **Loading** (`ui/loading.ts`) is built from the same tokens: one
  column on a phone upright, two on its side, and the same two at desk
  size from 1000 px wide. It leaves in the sheet's 180 ms.

## Conversations

Talking to someone is a scene, not a sheet (`ui/panels/dialog.ts`). The
NPC system starts it (`systems/npcs.ts`): it puts the camera on the
speaker through the rig's cinematic hook (`cameraRig.startCine`), which
also drops the letterbox, hides the HUD and, in first person, steps out
of the hero's eyes. The panel then draws, with no frame:

- **The words.** The speaker's name, ruled in the colour of their
  trade, their role under it, and one beat of large text (19 pt on a
  phone, 26 px on a desktop) over a soft dark gradient. A long line is
  said a beat at a time (about two lines), never as a paragraph.
- **The reveal.** 36 letters a second, a reading pace, with a breath at
  a comma and a longer one at a full stop. A tap anywhere finishes the
  line; the next tap moves on. The words to come hold their place
  unseen, so nothing re-wraps.
- **The line being said** is published in `ui/speech.ts`: `speech.text`,
  `speech.shown`, `speech.speaking`, and `speech.on(fn)` for the start
  and end of each line. The speaker's mouth and hands follow it
  (`systems/npcs.ts`), so the mouth shuts when the words are all there,
  or when a tap finishes them. Nothing reads the sheet's DOM.
- **The choices.** A short stack of 52 pt rows that appears on the last
  beat: under the words on a phone upright, up the right edge on its
  side and beside the words on a desktop. A job carries its marker and
  its state (`!` new job and level, `?` ready to hand in, `...` in
  progress, grey when the level is short); a vendor's counters are
  rows too; `Leave` is always the last row and an X is always top
  right.
- **A job's terms and its reward** are a card in the headline's type
  (gold, tracked, ruled) with the reward chips, above `Accept` or
  `Collect`, the scene's one orange row. Handing in raises the lane's
  headline with what it paid, the one a level gets.
- **Counters** (armoury, workshop, selling) open over the scene from a
  choice and Back returns to it, the camera still on the speaker and
  the line already said.
- **Keys:** `1`-`9` choose a row, `Space`, `Enter` or `E` finish the
  line and move on (and take the orange row at the end), `Esc` leaves.
- There is no painted portrait: the camera always shows the speaker.

## Layouts

Offsets are points at scale 1 from the safe-area edge; the tables are in
`src/ui/layout.ts`. "Thumb side" is the right for a right-handed player.

**Phone, landscape (874×402).** Thumb cluster in the bottom thumb-side
corner: primary 72 pt at 105 in, 95 up; dodge and jump on the edge below
and above it; three skills on an arc 50 pt each; the context seat above
jump (52 in, 176 up: 44 pt for the chip and mount, 50 for
Overdrive). Stick rests at 104, 92 on the other side and floats to wherever the
thumb lands in the left 42%. Health is a 200 pt bar at the bottom centre
with the level beside it. Minimap 72 pt top corner on the stick side,
frame rate beside it, quest line under it. Menu glyph top corner on the
thumb side. Target frame top centre. Chat glyph in the stick-side bottom
corner. The interact prompt sits inward of the cluster at mid height.

**Phone, portrait (402×874).** The same cluster, rebuilt for one thumb:
primary 76 pt at 98 in, 100 up; nothing a fight needs is more than 210 pt
from the bottom corner. The context seat above jump at 46 in, 196 up.
Stick at 92, 124. The top of the
screen, out of thumb reach, holds what is only read: health top left
under the island, quest line under it, minimap top right, the menu glyph
beside it. Target frame under those. The interact prompt is on the thumb
side above the cluster (230 pt up), beside Recenter. Both follow the
skills down on small phones and keep a minimum 44 pt touch target.

**Desktop.** An MMO layout in its own right: a hotbar of 50 px square
slots at the bottom centre in groups (attack and skills, then dodge, kit,
swap, holster, mount, board, grapple), each with its key; the unit frame (level, name, health with
numbers, energy, buffs) on top of it; a cast bar above that for a held
heavy, a draw or a reload; an experience hairline under it. Target frame
and boss bar top centre. Minimap top right with zone and clock, quest
tracker (three quests) under it. Chat window bottom left. Micro menu
bottom right with keys, scrip above it.

**Shooter stance, orbit** (`PORTRAIT_ORBIT`, `LAND_ORBIT`,
`DESKTOP_ORBIT`; the default on a phone). Portrait: fire 84 pt at 110
in, 110 up; skill 1 at 195, 79; skill 2 at 192, 148; skill 3 at 141,
195; the context seat at 72, 192; aim (48 pt) at 26, 141, the seat jump
takes in the saddle; dodge at 28, 72. Landscape: fire 84 pt at 112, 100;
skill 1 at 188, 52; skill 2 at 174, 165; skill 3 at 116, 194; the
context seat at 56, 172; aim at 26, 118; dodge at 34, 54. The skills
are 50 pt. The left fire is where the classic layout has it. Jump and
reload are `wheel` in the table: no button on foot, the head of the
quick wheel instead. Desktop: one hotbar row of skill 1 and 2 (Q, 2),
fire in the middle at 68 px (LMB), skill 3 and Overdrive (T, G), then
the utilities at 42 px (RMB aim, R, C, H, F, U, X, Z, Y). The taller
bar lifts the unit frame, cast bar, caption and prompt by 18 px. Mouse
and keys are as in the classic layout.

**Shooter stance, classic** (`PORTRAIT_SHOOT`, `LAND_SHOOT`,
`DESKTOP_SHOOT`). Phone: fire takes attack's seat, aim the inner arc
seat, reload beside fire, the one skill seat where the third skill sits
in melee (`fan` in the table), the left fire above the stick while
aiming. Skill 2 also has aim's seat, used only by the board's second
trick when aim is gone. Desktop: the hotbar gains a first group of
fire, aim and reload (LMB, RMB, R; skill 2 moves to key 2).

**Left-handed.** Every slot's side is swapped and the cluster and stick
trade corners. Safe-area insets are read per edge, so a notch on one side
only is honoured.

## Control counts

The tables in this section preserve the historical measurements before
the fixed repair button. For the current budget, count the kit separately
when present. `tools/v4/hud-controls.mjs` exercises the same location in
both hands, checks centre and edge hits and verifies that healing keeps
the stick active and never opens a wheel.

Things a finger can press, counted on the matrix shots at 874×402 and
402×874 with the same staged fights. The frame-rate readout, which opens
its detail on a tap in both, is left out; the quest line counts when it
is showing.

| Moment             | Old cluster | New cluster | Old all | New all |
|--------------------|-------------|-------------|---------|---------|
| Landscape fight    | 9           | 6 + chip    | 17      | 10      |
| Portrait fight     | 9           | 6 + chip    | 17      | 10      |
| Shooter, from hip  | 12          | 7 + chip    | 20      | 11      |
| Shooter, aiming    | 12          | 9 + chip    | 20      | 14      |
| Melee peak         | 9           | 7 + 2 chips | 17      | 13      |
| Level 1, exploring | 9           | 5 + chip    | 19      | 10      |

"Melee peak" is hurt with a kit left and Overdrive full. The old cluster
at level 1 counted two padlocked buttons. The old layouts also printed a
name under every button, a weapon name plate and a framed frame-rate
chip; none of those is drawn now.

**Thumb buttons at level 20** (every weapon kind and skill, both mounts),
counted at 402×874 and 874×402 on the worst case of each context: cluster,
chips and the interaction prompt. Before is the two-chip layout above;
after is the context seat. Shots: `docs/media/alignment/hud-budget-*.jpg`.

| Context                       | Before | After |
|-------------------------------|--------|-------|
| Melee, exploring, OD full     | 9      | 7     |
| Melee fight, hurt, OD full    | 9      | 7     |
| Melee, at an interactable     | 10     | 7     |
| Rifle fight from the hip      | 11     | 7     |
| Rifle fight, aiming           | 12     | 7     |
| Rifle aimed, at a prompt      | 13     | 7     |
| Horse, riding lap, open board | 3      | 2     |
| Trick session in the park     | 6      | 5     |
| Dialogue                      | 0      | 0     |

The rifle rows above are the classic layout. The orbit layout, counted
on the matrix states `shooter-rifle`, `shooter-ads`, `lefty-shooter-ads`
and `shooter-ride` at both sizes: seven for the button thumb from the
hip and aimed (aimed, the left fire is the other thumb's eighth), and
jump and the context seat riding. Proof:
`docs/media/alignment/ranged-hud-orbit.jpg`.

## Where every old control went

| Old control         | Phone                          | Desktop       |
|---------------------|--------------------------------|---------------|
| Attack, dodge, jump | Cluster; orbit: jump in wheel  | Hotbar, keys  |
| Skills 1 to 3       | Cluster; classic: a seat, fan  | Hotbar Q R T  |
| Locked skill, lock  | Not shown                      | Not shown     |
| Overdrive           | Context seat, full, in a fight | Hotbar G      |
| Target              | Tap or hold the target frame   | Tab           |
| Heal kit            | Fixed below attack or fire     | Hotbar H      |
| Recenter camera     | Framed eye above the cluster   | N             |
| Swap                | Context seat (chip); wheel     | Hotbar F      |
| Holster, draw       | Wheel                          | Hotbar U      |
| Mount               | Wheel; context seat            | Hotbar X      |
| Hoverboard          | Wheel (beside Mount)           | Hotbar Z      |
| Grapple             | Context seat while lit; wheel  | Hotbar Y      |
| Weapon chip         | The context seat's default     | Hotbar F slot |
| Fire                | Cluster primary                | Hotbar LMB    |
| Left fire           | While aiming, over the stick   | Not shown     |
| Aim                 | Cluster; orbit: jump's seat    | Hotbar RMB    |
| Reload              | Classic: cluster; orbit: wheel | Hotbar R      |
| Pack, Quests, Map   | Menu tray                      | Micro menu    |
| Character, Settings | Menu tray                      | Micro menu    |
| Tally Book          | Menu tray                      | Micro menu, K |
| View toggle         | Wheel, Settings                | Micro menu    |
| Portrait disc       | Removed (Character: the tray)  | Removed       |
| Name                | Character panel                | Unit frame    |
| Health numbers      | Shown while hurt               | Always        |
| Scrip               | On change; tray                | On change     |
| Frame rate          | Two digits, top edge           | Same          |
| Clock               | Tray, map                      | Under the map |
| Zone name           | On change; tray                | Under the map |
| Quest tracker       | One quest; off in fights       | Right edge    |
| Chat, emote buttons | One glyph; emote in the wheel  | Chat window   |
| Action labels       | Removed; first-use caption     | Hover         |
| Key caps            | None                           | On every slot |

## Contract

**Slots.** `hud.slots[id]` is a wrapper placed by the layout table; other
modules mount their own element with `hud.mount(id, el)` or append to the
wrapper. Ids: `status xp mini tracker menu chat scrip fps target boss
timer banner bar micro cast caption prompt log`. A slot with `under` in
its table entry lives inside another and flows beneath it (the feed under
the quest line). Who mounts what:

| Slot      | Holds                                             |
|-----------|---------------------------------------------------|
| `tracker` | Quest line; the cratefall line under it; the feed |
| `timer`   | Course or wave timer and its ward; channel bars   |
| `banner`  | The notice lane (`ui/notices.ts`)                 |
| `scrip`   | Scrip on change; the XP-boost note under it       |
| `chat`    | The chat glyph (`ui/chat.ts`)                     |
| `log`     | The feed; on a desktop the chat window            |
| `fps`     | The frame-rate digits (`ui/perf.ts`)              |

**Transient feedback.** Systems call, and the HUD places:
`hud.toast(text, kind, sub, icon)`, `hud.banner(title, sub, cls)`,
`hud.tip({ title, text, at })` (false when the lane cannot take it yet),
`hud.caption(text, 'warn')`, `hud.log(text, kind)` for a feed line,
`hud.setTimer(label, figure, sub, ward)` for the timer slot (`ward`, 0 to
1, is the health of what is being kept alive, an escort or a stack: an
ally's green bar under the figure, red under a third),
`hud.setStreak({ n, mul, heat, tier, name, drain } | null)`, and
`hud.freeBand()` for an edge marker. `hud.notices.state` says what is on
the lane; `hud.notices.clear()` empties it for a capture.

A wrapper carries `k-<class>` arrangement classes, `data-h` (l, c, r) and
`data-v` (t, m, b) for the side it ended up on, and `fresh` while its
value is news. `.hud` and `#ui` carry `data-form`, `data-stance`,
`data-layout` and `data-ctx` (explore, fight, ride); `.hud` also carries
`boss-on`, `aiming`, `lefty` and `veiled`.

**Actions.** Combat sends `hud.setActionBar(slots, { stance })` and
`hud.setTargetState(...)` as before (`docs/COMBAT.md`). Combat describes
every action it has; the HUD decides which the moment shows (`gate` in
`hud.ts`): `locked` and `hidden` never, `target` never, and on a phone
one of Overdrive, Grapple, mount and swap on the context seat
(`ctxPick`, `CTX_SEAT` in `layout.ts`), a layout's `fan` items only
through their seat's hold, a layout's `wheel` items only in the quick
wheel on foot (the orbit layout's jump and reload), reload only with
`count < mag`, `fire2` only while `aim` is `active` (and in the classic
layout jump not then). `label` is never printed on
a button. `hud.setAct(id, {...})`
still overlays an icon, `off` or `hidden` for as long as it is called
every frame (mounts use it).

**Quick wheel.** `hud.wheel` is a `QuickWheel` (`ui/quick.ts`);
`hud.openWheel()` opens it at the context seat (or the prompt that has
its turn). It leads with the layout's `wheel` items on foot (Jump, and
Reload while the magazine is short). The classic shooter's skill fan is
the same wheel. Chat registers its items through
`hud.chatApi = { open, emotes }`.
When browser bars leave too little height to open a fan, the actions
wrap round a full ring. Both layouts leave room for the names and
respect safe areas. Drag onto an icon and release, or release and tap
the chosen icon. The fan also accepts a short directional gesture.

**The quest column changes once.** `hud.setTracker(html)` takes the
column's lines from the quest system. A count on a line that stays
changes at once. A line that becomes about something else cross-fades
once, the old words fading out in place under the new, and then holds:
nothing replaces it for 2.5 s, so a line that flips is read rather than
flickered. Which bounty shows, and for how long, is the grind system's
rule; this is only how a change looks.

**Moments.** `hud.moment({ title, sub, chips, tapWord, tap })` is a
headline that shows what was won and takes one tap: a set completed
shows its pay as chips and opens the book at its sets. It waits for calm
like any headline. A brass cog entered in the book is the toast kind
`find`: gold, with the cog turning once.

**Timers.** A wave or course timer is `hud.setTimer`, in the timer
slot, and the notice lane keeps clear of it wherever the column pushes
the lane.

**Testing.** `tools/hud-matrix.sh` stages twenty-eight states at five sizes
and checks overlaps, clipping, safe areas, the clear centre (the notice
lane may reach 28% of the height under a target frame), touch sizes
(44 pt; 40 for chips and glyphs), 8 pt between buttons, the budget
(seven regular actions including the prompt, one dedicated repair kit
and an independent fire button for the stick thumb), a
fight's two feed lines, and that no system draws a toast, card or meter
of its own.
A control cut by a screen edge or lying partly outside the safe area
fails as well (`clipped`, `unsafe`): covered is not the only way to lose
a button.
Both sets also check that every control is the element under its own
centre (`HM.under`, which asks `document.elementFromPoint`, as a finger
does). In the HUD a control is anything granted input; in a panel, every
target of the open surface. An invisible layer over a button passes
every geometric check and eats every tap: the title's START was dead on
a landscape phone under a closed sheet's body, past 87 clean screens.
`tools/hud-matrix.sh --set panels` stages thirty-eight screens
(`tools/hud-matrix/panels.js`) at 402x874, 874x402 and 1920x1080 and
checks each (`HM.checkPanel`): the surface on screen, no control
covered, no sideways overflow, no cut text, no type under 11 px (type
inside a drawing is measured as drawn), no
target under 44 pt (24 px with a mouse), nothing in a notch or the home
indicator band, and at most one orange button in view. Text drawn on the
map's canvas is outside its reach.
`?safe=t,r,b,l` fakes the insets on any build.
