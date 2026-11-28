# LifeAdmin MY — Malaysia life admin guide

A free public website showing Malaysians every government process, document and fee from pregnancy to
death: what to do, at which age, where, with which documents, what it costs, and what happens if you're late.

See [SPEC.md](SPEC.md) for the full product spec.

## How it works

```
content/items/*.yaml     one file per verified process (the only thing the site shows)
content/review/          items not yet verified against an official source — never published
content/i18n/ms|zh/      Bahasa Melayu and Simplified Chinese text for each item (same shape as the English)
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

### Translations

`content/i18n/<lang>/<id>.yaml` holds only the text fields (title, when, agency, where_how, who_can_apply,
documents, fees, notes), with lists in the same order and length as the English item, plus
`translated_from: <the English item's last_verified>`. When you re-verify an English item and change its
`last_verified`, the build drops that item's translations and shows English until you update them and their
`translated_from`. The site's menus and labels are in `docs/i18n.js`.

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
