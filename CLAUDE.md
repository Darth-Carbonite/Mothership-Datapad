# WARDEN Datapad

Player-facing campaign site for a Mothership 1e campaign (Gradient Descent and A Pound of Flesh, with house lore). Static HTML/CSS/JS on GitHub Pages, deployed from `main`. No build step.

- **Everything in this repo is public to the players.** Never write Warden-only secrets into `data/`. Visual redaction (`[[REDACTED]]`) is presentation only, so a redacted secret must not be in the data at all.
- After a session, use the `/datapad-update` skill (`.claude/skills/datapad-update/SKILL.md`). It has the secrets list and the update procedure.
- Data format is documented in `README.md`. Validate with `python3 tools/check-data.py` after any data edit.
- Keep the look: dark terminal palette in `style.css`, D-DIN Condensed for interface text, D-DIN for reading text.
- Use American spelling.
