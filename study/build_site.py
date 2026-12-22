"""Assemble the static site: web/ plus data.json from the checked evidence."""
import json
import shutil
import sys
from pathlib import Path

from evidence import gate, load, validate


def build(root, out):
    events, seasons, sources = load(root)
    problems = validate(events, seasons, sources)
    if problems:
        sys.exit("\n".join(problems))
    shutil.copytree(root / "web", out, dirs_exist_ok=True)
    data = {"events": events, "gate": gate(events, seasons)}
    (out / "data.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    build(Path(__file__).resolve().parent.parent, Path(sys.argv[1] if len(sys.argv) > 1 else "_site"))
