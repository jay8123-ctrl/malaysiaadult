#!/usr/bin/env python3
"""Build docs/data.json from content/ for the static site.

Only items with `status: verified` are published. Run:  python3 build.py
Use `python3 build.py --check` in CI to fail if docs/data.json is out of date.
"""
import datetime
import glob
import json
import os
import sys

import yaml

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "docs", "data.json")

REQUIRED = ["id", "title", "stage", "status", "last_verified", "applies_to",
            "when", "agency", "where_how", "documents", "fees", "sources"]
REGIONS = {"peninsular", "sabah", "sarawak", "overseas"}
RELIGIONS = {"all", "muslim", "non-muslim"}
STATES = {"johor", "kedah", "kelantan", "melaka", "negeri-sembilan", "pahang", "perak", "perlis",
          "pulau-pinang", "sabah", "sarawak", "selangor", "terengganu", "wp"}


def fail(msg):
    sys.exit(f"build.py: {msg}")


def window_days(w):
    """Normalise an age_window to {from, to} in days."""
    if not w:
        return None
    out = {}
    for edge in ("from", "to"):
        if f"{edge}_days" in w:
            out[edge] = w[f"{edge}_days"]
        elif f"{edge}_years" in w:
            out[edge] = round(w[f"{edge}_years"] * 365.25)
        else:
            fail(f"age_window needs {edge}_days or {edge}_years: {w}")
    return out


def build():
    stages = yaml.safe_load(open(os.path.join(ROOT, "content", "stages.yaml")))
    stage_ids = {s["id"] for s in stages}
    items = []
    for path in sorted(glob.glob(os.path.join(ROOT, "content", "items", "*.yaml"))):
        d = yaml.safe_load(open(path))
        name = os.path.basename(path)
        missing = [k for k in REQUIRED if k not in d]
        if missing:
            fail(f"{name}: missing {missing}")
        if d["id"] + ".yaml" != name:
            fail(f"{name}: id must match filename")
        if d["stage"] not in stage_ids:
            fail(f"{name}: unknown stage {d['stage']}")
        if not set(d["applies_to"]["region"]) <= REGIONS:
            fail(f"{name}: bad region {d['applies_to']['region']}")
        if not set(d["applies_to"]["religion"]) <= RELIGIONS:
            fail(f"{name}: bad religion {d['applies_to']['religion']}")
        if not set(d["applies_to"].get("state", [])) <= STATES:
            fail(f"{name}: bad state {d['applies_to']['state']}")
        if not d["sources"]:
            fail(f"{name}: at least one source is required")
        if d["status"] != "verified":
            continue  # unverified items never reach the site
        if "[CHECK" in open(path).read():
            fail(f"{name}: still contains [CHECK] markers — verify every fact before publishing")
        d["last_verified"] = str(d["last_verified"])
        d["age_window"] = window_days(d.get("age_window"))
        d["when_needed"] = bool(d.get("when_needed"))
        d["in_checklist"] = d.get("in_checklist", True)
        pa = d.get("person_age") or {}
        d["person_age"] = {k: round(pa[k + "_years"] * 365.25) for k in ("min", "max") if k + "_years" in pa}
        items.append(d)
    # Drafts are never published, but must stay in valid shape so they can be moved to items/ once verified.
    for path in sorted(glob.glob(os.path.join(ROOT, "content", "review", "drafts", "*.yaml"))):
        d = yaml.safe_load(open(path))
        missing = [k for k in REQUIRED if k not in d and k != "last_verified"]
        if missing:
            fail(f"drafts/{os.path.basename(path)}: missing {missing}")
        if d.get("status") == "verified":
            fail(f"drafts/{os.path.basename(path)}: verified items belong in content/items/")
        if not set(d["applies_to"].get("state", [])) <= STATES:
            fail(f"drafts/{os.path.basename(path)}: bad state")
    last = max((i["last_verified"] for i in items), default="")
    return {"stages": stages, "items": items, "last_verified": last}


def main():
    data = build()
    text = json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    if "--check" in sys.argv:
        current = open(OUT).read() if os.path.exists(OUT) else ""
        if current != text:
            fail("docs/data.json is out of date — run python3 build.py")
        print("docs/data.json is up to date")
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w").write(text)
    print(f"wrote {OUT}: {len(data['items'])} items, built {datetime.date.today()}")


if __name__ == "__main__":
    main()
