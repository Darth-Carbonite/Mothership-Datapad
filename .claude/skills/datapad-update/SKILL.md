---
name: datapad-update
description: Update the player-facing WARDEN Datapad after a Mothership session. Use when the Warden gives session notes, a recap, or a list of what the crew learned, found, met or agreed to, and wants the Datapad records changed to match. Also use for adding a single record (NPC, location, artifact, rumor) or correcting one.
---

# Datapad Update

The Datapad is a **public, player-facing** GitHub Pages site. Everything in `data/` can be read by every player. The Warden's notes are not. Your job is to turn the Warden's notes into record edits **without leaking anything the crew has not learned at the table**.

## Inputs

The Warden's session notes, in any form. If the notes are missing, ask for them. If something in the notes is ambiguous (did the crew *learn* this, or is it Warden background?), ask before writing it. Never guess in favor of revealing.

## Sources

- The Warden's notes: the only source for **what the crew knows**.
- The Mothership skill (`anthropic-skills:mothership-rpg`), when available: use it for **names, spelling, room codes and descriptive detail** of things the crew has encountered, so the records match the books. The book is never a reason to add something the crew hasn't encountered.
- `data/*.json`: what is already public. Read the relevant files before editing.

## What counts as public

Write only:
1. What the crew saw, heard, found, was told or agreed to in play.
2. General knowledge any Diver at THE BELL would have, as already established in the Datapad (the Bell, the Blockade, the floor directory, Divers, Security Androids).
3. Player-facing rules (Field Manual).
4. Campaign lore the Warden gives you explicitly for the Datapad (e.g. the house lore that Tianming Tactical runs the Blockade, the Troubleshooters and Kilroy).

Where something exists but the crew doesn't know what it is, say UNKNOWN, or use `[[REDACTED]]` as a deliberate tease. Don't describe what it actually is.

### Gradient Descent secrets: never write these unless the notes say the crew learned them
- Infiltrator Androids, and that anyone (an NPC, a corpse, a crewmember) is or might be one. The Reception corpse.
- Brainscans, the Brainscan Databank, what the DIY retina scanner or the escape pods' cryopods do.
- How the Bends works in numbers: the score, its starting value, gains and losses, the Trinket rule, and the Bends Check table. The Datapad says only that it may make you question yourself and your reality, that the Warden tracks it and may call for Bends Checks, and that the Sacrament can reduce it but can raise Stress. Never say it makes people believe they are androids.
- Monarch's plans and defenses: the disabled nuclear warhead and failsafe, what she is building, her stress and panic mechanics, her 80% foresight. (Public now: she took control slowly, CLOUDBANK failed to retake THE DEEP, the deal that she supplies science while CLOUDBANK doesn't interfere, and CLOUDBANK hiring Tianming Tactical for the Blockade.)
- Kilroy's secret goal (destroying Monarch) and her quest chain. The Troubleshooters' real mission (stays `[[REDACTED]]`).
- Arkady's journal, his locked room and the Go match, and his wish to kill Monarch.
- Noriko's wish to free the Minotaur. The Chosen and the Fallen (stay `[[REDACTED]]`). The Minotaur's nature.
- Chapel prayer and Garden of Utnapishtim mechanics. The tracker in the Meeting Room A flashlight.
- Ghost Eater's and Arkady's knowledge of hidden entrances, unless they shared it.
- Artifact functions, values and drawbacks until the crew identifies them (e.g. via the Floor 4 labs).
- What Ghosts in the Machine are made from.
- Anything on Floors 3-6 beyond their names, until the crew goes there. Public exceptions: THE LABYRINTH is hidden on Floor 2: EDEN, and Floor 4 has an Artifact research facility.

### A Pound of Flesh secrets: never write these unless the notes say the crew learned them
The crew knows Prospero's Dream **by reputation only** until the notes say otherwise. Station records describe the Dream as it normally is.
- Yandee is an android. Brunhildh's quarters (android charging unit, terminal, password).
- Cutter's distrust of Yandee and his plot to overthrow them. Tempest's secret jobs (e.g. killing Novo Droogs).
- Ukko/Ukka's Hunglung sympathy and meetings with Imogene Kane.
- The three storylines and their Phases (Teamster strike and the Stratemeyer Syndicate, unrest in the Choke and the Hunglungs, the ACMD outbreak), until the crew hears of them. Add them as rumors or events only when they do.
- Dr. Emil Bancali, Ariel, Caliban, Chokespawn, Husks, the Wire Man, the Rage of Caliban (Cell 4A), Specimen 869, ACMD and Infection Checks.
- How Sycorax is made: the Aarnivalkea's secret cybermods, the fruit from The Burrows, Farm Two, the formula. Sycorax's game effects and mutation risk.
- The Babushka's debt to Yandee, the photograph and Zhenya's past. Room 7. The Reaper Barn tunnel.
- Secret tunnels and routes (CANYONHEAVY to The Stacks, The Veins, the Choke's hidden areas: The Sink's contents, Life Support 01, The Burrows, Caliban's Heart).
- Loshe's experimental Jump-8 drive plans. Tempest Sublevels B and C contents. Yandee's spy in the Church.
- Rumor-table entries and job lists, until the crew actually hears or takes them.
- Inside The Ice Box: what happens on The Runway, the NeMo Machine, the Cryovats and The Stacks, until the crew goes there or is invited.

### Regions
Every record except crew files has a `region` from `meta.regions`: `the-deep` (THE DEEP and THE BELL), `prosperos-dream`, or `the-system` (the Blockade, Tianming Tactical, ships and people working the spacelanes). Set it on every new record.

## How to update

1. **Session number.** Set `data/meta.json` `session` to the session being recorded, and `lastSync` to today's date (YYYY-MM-DD).
2. **Find or create records.** One record per person, place, object, event or rumor. Keep a single record per thing: update it rather than duplicating.
3. **Flag changes.** On every record you add or meaningfully change, set `"flag": "NEW"` (new record) or `"flag": "UPDATED"`, and `"flagSession"` to the session number. Flags show for `meta.flagWindow` sessions (default 1), then age out automatically. Don't touch `pinnedFlag` (Monarch's COMPROMISED) unless the Warden asks.
4. **Log it.** For notable changes, append to the record's `log`: `{"session": 14, "text": "..."}`. Keep earlier entries.
5. **Knowledge state.** `KNOWN` (confirmed), `PARTIAL` (some known), `UNVERIFIED` (hearsay), `CLASSIFIED` (exists, unknowable for now).
6. **Cross-link.** Use `{{record-id}}` or `{{record-id|label}}` in text, and list related ids in `links`. Make sure links go both ways when it makes sense.
7. **Record IDs.** New `recordId` = the category's `prefix` from `meta.json`, a 3-letter code from the name, and the next unused number in that file, e.g. `CON-SIL-007`. Never reuse or renumber IDs.
8. **Locations.** Explored rooms go in the location's `rooms` array (`code`, `name`, `status`: EXPLORED / UNEXPLORED / PRIVATE, `text`). Describe what the crew saw, never hidden contents.
9. **Rumors.** Only rumors the crew actually heard. `data/rumors.json`: `name` (short title), `subtitle` (source, e.g. "Heard from Ghost Eater"), `quote`, `knowledge: "UNVERIFIED"`, `links`.
10. **Gear.** Weapons, armor, equipment and hacking gear go in `data/gear.json` (WEAPONS & EQUIPMENT): catalog tables for standard gear, and one record per custom named weapon.
10. **Augmentations.** Cybermods (cyberware and hardware) and slickware go in `data/augmentations.json` (AUGMENTATIONS): the `cybermod-catalog` and `slickware-catalog` records. Clinics and vendors (The Chop Shop, The Ice Box) link to these catalogs instead of listing mods themselves.
10. **Items vs Artifacts.** `data/artifacts.json` is only for true Artifacts. Other objects, fixtures and devices go in `data/items.json` (ITEMS & ODDITIES).
10. **Vessels.** Ships and shuttles go in `data/vessels.json`. Corporations, and the forces and fleets they run, go in `data/corporations.json`.
11. **Crew.** Update the crew's `status` and `location` facts when they change. When a crewmember or contact dies, set `status` to DECEASED, add `"deceased": true` (which crosses out their card), and log the session.
12. **Validate.** Run `python3 tools/check-data.py` and fix every problem it reports.
13. **Preview.** Serve the repo (`python3 -m http.server`) and open the changed records if a browser is available.
14. **Report.** Give the Warden a short list: records added, records updated, and anything you left out or redacted, with the reason. Then commit on a branch and open a pull request, unless the Warden asked for something else.

## Style

- Terse, in-world field-intelligence voice. Plain past tense for events.
- Use American spelling.
- Refer to crewmembers by name and avoid pronouns for them. Use the pronouns the Warden uses for NPCs. Monarch is "she".
- Keep names, room codes and capitalization consistent with existing records (THE DEEP, THE BELL, FLOOR 1).

## Images

Images aren't part of this skill. The Warden adds them by hand: `images/<category>/<record-id>.webp` (or .jpg/.png). See README.md.

## Audio

The Warden uploads audio files by hand into `audio/<category>/`. When asked to attach one, set the record's `audio` field to its path (or a list of `{"src", "title", "note"}`), and only for files already in the repo. See README.md.
