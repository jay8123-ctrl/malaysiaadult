# MalaysiaAdult — Life Admin Guide

A free public website showing Malaysians every government process, document and fee from pregnancy to
death: what to do, at which age, where, with which documents, what it costs, and what happens if you're late.

See [SPEC.md](SPEC.md) for the full product spec.

## How it works

```
content/items/*.yaml     one file per verified process (the only thing the site shows)
content/review/          items not yet verified against an official source — never published
content/stages.yaml      life stages, in display order
build.py                 validates content and writes docs/data.json (verified items only)
docs/                    the static website (GitHub Pages serves this folder)
```

## Editing content

1. Edit or add a file in `content/items/` (copy an existing one for the format).
2. Every item needs an official source URL and a `last_verified` date. Only `status: verified` items are published.
3. Rebuild the data file:

```bash
pip install pyyaml
```

```bash
python3 build.py
```

4. Commit both the YAML file and `docs/data.json`. CI fails if you forget step 3.

## Preview locally

```bash
python3 -m http.server 8000 --directory docs
```

Then open http://localhost:8000.

## Publishing on GitHub Pages

In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
then pick the branch and the `/docs` folder.

## Privacy

No ads, no analytics, no cookies, no third-party scripts or fonts. The personal checklist is stored
only in the visitor's browser (localStorage).
