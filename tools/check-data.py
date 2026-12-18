#!/usr/bin/env python3
"""Validate the Datapad data files.

Checks: every file parses, record ids and recordIds are unique, every
`links` entry and every {{id}} reference points at a real record, and
required fields are present, and audio files exist. Run from the repo root:

    python3 tools/check-data.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REF = re.compile(r"\{\{([a-z0-9-]+)(?:\|[^}]+)?\}\}")
FLAGS = {"NEW", "UPDATED", "COMPROMISED"}
KNOWLEDGE = {"KNOWN", "PARTIAL", "UNVERIFIED", "CLASSIFIED"}
AUDIO_EXTENSIONS = {".mp3", ".m4a", ".ogg", ".opus", ".wav"}


def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for v in value:
            yield from strings(v)
    elif isinstance(value, dict):
        for v in value.values():
            yield from strings(v)


def main():
    errors = []
    meta = json.loads((ROOT / "data/meta.json").read_text())
    regions = {r["id"] for r in meta.get("regions", [])}
    records = {}
    record_ids = {}
    for cat in meta["categories"]:
        path = ROOT / cat["file"]
        try:
            data = json.loads(path.read_text())
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{cat['file']}: does not parse ({exc})")
            continue
        for rec in data:
            rid = rec.get("id", "?")
            where = f"{cat['file']}:{rid}"
            for field in ("id", "name", "recordId"):
                if not rec.get(field):
                    errors.append(f"{where}: missing {field}")
            if rid in records:
                errors.append(f"{where}: duplicate id (also in {records[rid][0]})")
            records[rid] = (cat["file"], rec, cat)
            if rec.get("recordId") in record_ids:
                errors.append(f"{where}: duplicate recordId {rec['recordId']}")
            record_ids[rec.get("recordId")] = rid
            if rec.get("flag") and rec["flag"] not in FLAGS:
                errors.append(f"{where}: unknown flag {rec['flag']}")
            if rec.get("flag") and rec.get("flagSession") is None:
                errors.append(f"{where}: flag without flagSession")
            if cat.get("layout") != "reference" and rec.get("knowledge") not in KNOWLEDGE:
                errors.append(f"{where}: knowledge must be one of {sorted(KNOWLEDGE)}")
            if rec.get("region") and rec["region"] not in regions:
                errors.append(f"{where}: unknown region {rec['region']}")
            if cat.get("layout") == "rumor" and not rec.get("quote"):
                errors.append(f"{where}: rumor without quote")
            audio = rec.get("audio")
            for track in (audio if isinstance(audio, list) else [audio] if audio else []):
                src = track if isinstance(track, str) else (track or {}).get("src") if isinstance(track, dict) else None
                if not src:
                    errors.append(f"{where}: audio entry without src")
                elif not (ROOT / src).is_file():
                    errors.append(f"{where}: audio file {src} not found")
                elif Path(src).suffix.lower() not in AUDIO_EXTENSIONS:
                    errors.append(f"{where}: audio {src} should be one of {sorted(AUDIO_EXTENSIONS)}")

    for rid, (file, rec, _) in records.items():
        for link in rec.get("links", []):
            if link not in records:
                errors.append(f"{file}:{rid}: link to unknown record '{link}'")
        for text in strings(rec):
            for ref in REF.findall(text):
                if ref not in records:
                    errors.append(f"{file}:{rid}: {{{{{ref}}}}} points at no record")

    if errors:
        print("\n".join(errors))
        print(f"\n{len(errors)} problem(s).")
        sys.exit(1)
    print(f"OK: {len(records)} records in {len(meta['categories'])} categories (session {meta.get('session')}).")


if __name__ == "__main__":
    main()
