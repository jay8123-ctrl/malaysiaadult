# Review queue (hidden from the website)

Items here are **not published**. Each one is missing a direct read of an official source.
Facts below were seen only in search results or secondary sources, so they are leads to check, not confirmed content.

To publish an item: confirm every fact against the official page, fill in the item YAML in the same
format as `content/items/`, set `status: verified`, and move it to `content/items/`.

## Not started yet (no research done)
- Muslim marriage and divorce for the other 12 states (leads for FT and Selangor are in muslim-family-queue.yaml).
- Muslim estate (faraid) and non-Muslim estate (probate / small estates via JKPTG / Amanah Raya).
- Voter registration at 18 (automatic since Undi18 — to verify with SPR).
- SOCSO (PERKESO), PTPTN, STR/SARA. (EPF, income tax, PDL and CDL: published. Learner licence (LDL): in work-tax-driving-queue.yaml.)

## Drafts (`drafts/`)
Full item files built from leads, in the same format as `content/items/`. Parts still unconfirmed are marked
`[CHECK]`. To publish one: confirm every fact on the official page, remove all `[CHECK]` markers, set
`status: verified` and `last_verified`, move it to `content/items/`, then run `python3 build.py`.
The build refuses to publish any verified item that still contains `[CHECK]`.

Current drafts — Muslim family law, Federal Territories (JAWI) and Selangor (JAIS) first; other states later.
