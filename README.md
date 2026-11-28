# WARDEN Datapad v1.0

Player-facing field database for our Mothership campaign, served by GitHub Pages from `main`.

**Everything here is public.** Redaction bars are visual only. Secrets must never be in the data.

## Updating after a session

Open this repo in Claude Code and run `/datapad-update`, then paste your session notes. The skill (`.claude/skills/datapad-update/SKILL.md`):
- checks names and details against the Mothership skill,
- leaves out Warden secrets (and asks when unsure),
- edits the records, flags changes as NEW or UPDATED for the new session, and validates the data.

Then review the pull request and merge. GitHub Pages redeploys automatically.

## Adding images

Drop an image into `images/<category>/` named after the record's id:

```
images/contacts/arkady.webp
images/locations/the-bell.jpg
images/crew/squint.png
```

- The category is the folder name in the URL: `#/contacts/arkady` → `images/contacts/`, id `arkady`.
- `.webp`, `.jpg`, `.jpeg` and `.png` all work. Nothing else needs editing.
- Images are shown grayscale with a scanline effect. Portrait or square crops around 600 px wide look best.
- To use a different file name, set `"image": "images/whatever.webp"` on the record.
- With no image, the record shows a NO VISUAL RECORD frame.

## Files

| Path | What it is |
|---|---|
| `data/meta.json` | Session number, last sync date, flag window, boot lines, and the category list (label, ID prefix, file, layout). |
| `data/<category>.json` | One array of records per category. Categories with no records are hidden. |
| `tools/check-data.py` | Validates the data: parsing, unique IDs, and that every link resolves. |
| `fonts/` | D-DIN and D-DIN Condensed (SIL Open Font License, `fonts/OFL.txt`). |
| `images/<category>/` | Record images (see above). |

## Record format

```json
{
  "id": "arkady",                   // URL id, lowercase-with-dashes, unique across all categories
  "name": "Arkady",
  "subtitle": "The First Diver",
  "status": "ACTIVE",               // free text shown above the name
  "region": "the-deep",             // optional: an id from meta.regions; adds region filters to category lists
  "knowledge": "PARTIAL",           // KNOWN | PARTIAL | UNVERIFIED | CLASSIFIED
  "recordId": "CON-ARK-001",
  "flag": "UPDATED",                // optional: NEW | UPDATED | COMPROMISED
  "flagSession": 14,                // the session the flag belongs to
  "facts": { "role": "Retired Diver", "location": "THE BELL" },
  "desc": ["Paragraph one.", "Paragraph two."],
  "voice": "...", "manner": "...", "wants": "...", "offers": ["..."],
  "deal": "...", "canTalkAbout": ["..."], "tip": "...", "notes": ["..."],
  "sections": [{ "title": "Anything Else", "items": ["..."] }],
  "redactions": ["A line shown as a redaction strip, with [[REDACTED]] bars."],
  "rooms": [{ "code": "18B", "name": "Lost & Found", "status": "EXPLORED", "text": "..." }],
  "log": [{ "session": 14, "text": "What changed." }],
  "links": ["the-bell", "monarch"]
}
```

All fields except `id`, `name`, `knowledge` and `recordId` are optional. (The `//` comments are explanation only and aren't valid JSON.)

Text formatting inside any string:
- `{{record-id}}` or `{{record-id|custom label}}` links to another record.
- `[[REDACTED]]` draws a redaction bar.
- `**bold**` for emphasis.

Special fields:
- `body`: blocks (as described for Field Manual entries below) can also be used on any record, e.g. a price list on a location.
- `image: false`: no image frame (used on catalog records).
- `deceased: true`: the record's card is crossed out in its index (for dead crew or contacts). Also set `status` to DECEASED.
- `pinnedFlag`: a flag that never ages out (Monarch's COMPROMISED).
- `special: "monarch"`: Monarch's flicker and AUTHORITY OVERRIDE treatment.
- Rumors (`layout: "rumor"`) use `quote`. Field Manual entries (`layout: "reference"`) use `body` blocks: `{"h"}`, `{"p"}`, `{"list"}`, `{"table": {"head", "rows"}}`, `{"house", "title"}`.

## Recent Intelligence

A record shows its NEW or UPDATED flag while `meta.session - flagSession < meta.flagWindow`. With `flagWindow: 1`, only the latest session's changes are flagged; raise it to keep flags up longer.

## Links

Every record has its own link, e.g. `https://<site>/#/locations/floor-1`, so you can paste records into chat.

## Running locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk won't load the data.
