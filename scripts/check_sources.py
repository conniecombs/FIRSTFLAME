"""Validate compiled First Flame bundles using only the Python standard library.

Run after scripts/build_site.py --strict. No browser or network required.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "assets" / "data"


def load(name):
    text = (ROOT / f"ds_{name}.js").read_text(encoding="utf-8")
    return json.loads(text.split(f'window.DS_DATA["{name}"]=', 1)[1].strip().removesuffix(";"))


def key(text):
    return "".join(c for c in text.casefold() if c.isalnum())


def verify(card, items, speakers):
    """Confirm that opening the specified record and line range reproduces the quote."""
    record = card["record_id"]
    if card["kind"] == "item":
        item = items[record]
        game = item["game"]
        text = item["caption"] + "\n" + item["info"]
    elif card["kind"] == "dialogue":
        speaker = speakers[record]
        game = speaker["game"]
        lines = [line for section in speaker["sections"] for line in section["lines"]]
        start = card["line_index"]
        if lines[start]["fmg_id"] != card["line_start"]:
            raise ValueError(f"Stale offset in {record}")
        end = next((i for i in range(start, len(lines)) if lines[i]["fmg_id"] == card["line_end"]), None)
        if end is None:
            raise ValueError(f"Missing end in {record}")
        text = "\n".join(line["text"] for line in lines[start:end + 1])
    else:
        raise ValueError(f"Unexpected reference type for {record}")
    if game != card["game"] or not key(card["quote"]) or key(card["quote"]) not in key(text):
        raise ValueError(f"Incorrect game or excerpt in {record}")


def main():
    items = {item["id"]: item for item in load("items")["items"]}
    speakers = {s["speaker_id"]: s for s in load("dialogue")["speakers"]}
    story = load("story")
    chapters = [chapter for era in story["eras"] for chapter in era["chapters"]]
    groups = [
        (chapters, "citations"),
        (story["mysteries_resolved"], "primary_proofs"),
        (load("characters")["characters"], "iconic_quotes"),
        (load("world")["outer_gods_and_divine_forces"], "citations"),
    ]
    count = 0
    for owners, field in groups:
        for owner in owners:
            for number, card in enumerate(owner[field], 1):
                try:
                    verify(card, items, speakers)
                except (KeyError, ValueError, IndexError) as exc:
                    raise ValueError(f"{owner['id']} #{number}: {exc}") from exc
                count += 1
    if count < 1322:
        raise ValueError(f"Expected at least 1,322 references. Found {count}")
    print(f"{count:,} quotations match the specified record, game and dialogue range.")


if __name__ == "__main__":
    main()
