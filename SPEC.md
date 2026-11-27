# Malaysia Life Admin Guide — Product Spec

Agreed with the owner through an interview on 2026-11-27. Any change to scope needs the owner's approval.

## 1. Goal
A free public website that shows a Malaysian citizen every government process, document and benefit
from **pregnancy to death and after**: what to do, at which age, where, with which documents, how much it costs,
and what happens if it's late.

URL: `https://jay8123-ctrl.github.io/malaysiaadult` (GitHub Pages, this repo).

## 2. Audience
- Malaysian citizens.
- Children born overseas to Malaysian parents (registration at a Malaysian mission, and so on).
- Out of scope: Permanent Residents, foreign spouses, foreigners.

## 3. Branching (when the law differs)
| Dimension | Values |
|---|---|
| Religion | Muslim / Non-Muslim (marriage, divorce, inheritance, burial) |
| Region | Peninsular / Sabah / Sarawak (+ state where state rules apply) |
| Income group | B40 / M40 / T20 or household income (benefit eligibility) |
| Special status | OKU, single parent, orphan |

## 4. Content model — every process item MUST have
1. **When**: age or trigger event, legal deadline, penalty if late.
2. **Documents**: exact list to bring.
3. **Fee**: official amount in RM, with exemptions.
4. **Where / how**: agency, online portal or counter, whether an appointment is needed.
5. **Applies to**: religion / region / status filters.
6. **Source**: official government URL(s).
7. **Last verified**: date checked against the source.
8. **Status**: `verified` (published) or `unverified` (hidden, kept in the review queue).

**Hard rule:** only items backed by an official source are published. No content is written from memory.
If the source is unclear or sources conflict → `unverified`, so it stays hidden until the owner reviews it.

## 5. Life stages
| Stage | Example topics (to research) |
|---|---|
| Pregnancy | Antenatal booking, maternity leave, pregnancy benefits |
| Birth (0–60 days) | Birth registration/certificate, overseas birth registration, newborn screening, first vaccines |
| 0–6 | MyKid, child passport, immunisation, nursery/preschool, SSPN |
| 6–12 | Year 1 registration, school aid, MyKad at 12 |
| 13–17 | Secondary school, SPM, driving licence path |
| 18 | MyKad update, voter registration, adult bank account |
| 18–25 | Higher education / PTPTN, first job (EPF, SOCSO, income tax) |
| Life events (any age) | Marriage & divorce, work & business, house & car |
| 55–60 | EPF age-based withdrawals, retirement |
| 60+ | Senior aid, senior health |
| Death & after | Death registration, burial, will/wasiat, faraid/probate, EPF nominee, closing accounts |

## 6. Benefits scope
Federal cash aid · statutory schemes (EPF, SOCSO, PTPTN, tax reliefs) · state-level benefits · health & vaccines.

## 7. Features
- Age timeline browse (birth → death).
- Personal checklist: enter birth date, religion, region/state, income group, OKU, single parent/orphan
  → see what is due now and next, and tick items off. **All data stays in the browser (localStorage); no server, no login.**
- Search across all items.
- Print / save as PDF for each stage or checklist.

## 8. Non-negotiables
- Disclaimer on every page: not official advice; confirm with the agency.
- No ads, no analytics, no tracking cookies.
- Mobile-first design.

## 9. Languages
English → Bahasa Melayu → 简体中文. Translate only after the English content is verified.

## 10. Phases
| Phase | Scope |
|---|---|
| **P1** | Core documents pregnancy → death + federal & statutory benefits, English. Data files + working site for owner review. |
| P2 | Bahasa Melayu + 简体中文 |
| P3 | State-level benefits (13 states + FT) + detailed health/vaccine content |

## 11. Maintenance
- A scheduled AI re-check runs **monthly**, plus an extra run after the national Budget (Oct/Nov).
- It re-verifies sources and **opens a pull request**; nothing publishes without the owner's approval.
- Every item shows its last-verified date.
