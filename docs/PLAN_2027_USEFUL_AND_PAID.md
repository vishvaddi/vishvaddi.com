# What next: useful first, then paid — 24/12/26

**Decision, Vish 24/12/26: QuoteTools stays paused, so the quote-levelling test (money item 1) is parked.** Money work is therefore item 2, after the site is being found and tool use is counted.

Status: proposal, nothing here is built. Follows `IMPROVEMENT_PLAN_2026-12-23.md`.

**Short version.** The site needs people, not more features. The quickest route to a first dollar would be levelling subcontractor quotes for someone you already know, but that is parked. The website's job for the next quarter is to be found, be trusted and show which tools get used.

## What the numbers say

| Fact | Evidence |
|---|---|
| Tool views: 121 in October, 188 in November, 284 in December to the 24th | Site counters. Rising, but includes your own visits and some testing |
| Upgrade prompt shown 11, 7 and 1 times in those months; one checkout click, no payment | Site counters |
| No counted export since September, across about 700 tool views | Site counters. Only PDF, Programme, Cut List, Charge-Out and Notepad exports were counted; Materials, Geometry and Records prints, and CSV or project files, were not. This release adds the missing prints |
| Ungated free tools convert about 5.6 payers per 1,000 visitors | ChartMogul, self-reported, B2B software. Generous for this site |
| So December's traffic supports one or two sales a month at the very best, and realistically none | 5.6 per 1,000 applied to 284 views, treating every view as a new visitor, which overstates it |
| A solo builder of 73 construction calculators had 94 of about 140 pages left out of Google after 8 days, and no revenue | One founder's write-up |
| Simple calculators (paint, plasterboard, charge-out) are crowded, and AI answers take clicks | Search review; vendor study |

No evidence was found of anyone paying for this particular set of tools. Treat every price below as a guess until someone pays.

## Money, in order

### 1. Quote levelling as a service (PARKED 24/12/26)
Offer: "Send me the scope and the quotes. You get back a one-page comparison showing gaps, exclusions and extras." Suggested test price A$150 a package.
- **Helps:** small builders and estimators comparing trades late at night.
- **Why this first:** it needs five messages, not traffic. The levelling logic exists in QuoteTools.
- **May fail because:** free levelling tools exist (Plexa, Presuo), and quotes are confidential.
- **Check before offering it:** your employment terms on outside work and on tools used at work. Use only invented sample data.
- **Cheapest test (3 h):** one anonymised sample report, five people you know, one payment link. Two paid packages means continue. None after five clear asks means stop.
- QuoteTools has been paused since 30/08 and stays paused (Vish, 24/12/26). Do not reopen without a fresh decision.

### 2. Pro, repositioned (second)
"No footer" is a weak reason to pay A$100 a year. People pay for looking professional to a client and for not retyping.
- Bring back **your business name and logo on exports**, which was built and then removed on 16/09. It is in git history.
- Add **one job across tools**: rate, quantities, cut list and programme saved under a job name, printed as a single pack.
- Leave prices alone until ten strangers a month are exporting. The counters will show it.

### Not worth doing now
Ads (already ruled out), affiliates (tiny at this traffic), SWMS or "compliant" template packs (they must be site-specific, and carry liability), a Play Store release (needs 12 testers for 14 days, no evidence it brings users), paid Studio or Prepping (no revenue evidence either way).

## Useful, in order

| # | Build | Who it helps | Why it could win | Time | Stop if |
|---|---|---|---|---|---|
| A | **Be found:** Search Console on the ten best pages, titles, internal links, two directory listings | Everyone | Nothing else matters without it; drafts exist in `LISTINGS.md` | 3 h | — |
| B | **Working days and extension-of-time counter** by state, with holidays, RDOs and shutdowns, linking into Programme | Site managers, estimators | Holiday data now exists; the gap is an accurate RDO calendar tied to a real programme | 4 h | Under 30 visits in 8 weeks |
| C | **Payment claim dates** by state, workings shown, "law as at" date | Subbies chasing money | Victoria's rules changed on 15/04/26, and SA, TAS, ACT and NT are poorly covered. A wrong date can cost someone a claim, so each state is checked against its Act first | 4 h per state | You can't get it checked |
| D | **Shopfitting cut list to workshop**: labels, edge banding, grain, printable sheet | Joiners | Your trade knowledge is the edge; paid tools are generic | 4 h | Two joiners wouldn't use it |
| E | **Prepping offline pack**: bleeding, choking, burns, heat, anaphylaxis, linked to healthdirect and ANZCOR | Anyone out bush | Works without signal after this release | 3 h | — |

Studio gets fixes only. It is good, but nothing suggests it earns or gets found.

## The next twelve weeks, inside 4 h a week

| Weeks | Do | Decide |
|---|---|---|
| 1–2 | Deploy this work, then A. Ask two tradies to use one tool while you watch | Which tool do they reach for? |
| 3–4 | Split tool counts, then finish A. The quote-levelling test that sat here is parked | Which tools do strangers open? |
| 5–6 | B, New South Wales first | |
| 7–8 | C for one state, checked against the Act | |
| 9–10 | Business name and logo on exports, if exports are being used | |
| 11–12 | Read the counters, drop what nobody used | Keep, change or stop |

Health and debt stay ahead of all of this, as set on 30/08.

## Measure

Split `tool_view` by tool and leave out your own signed-in visits. Without that, none of the "stop if" lines can be judged. About an hour, and it should go in before anything else here. It stays an anonymous daily count, so the privacy page needs only a small wording change.

## Sources

ChartMogul SaaS conversion report; dev.to "I built 73 free construction calculators in 11 days"; Ahrefs, AI Overviews click study; Plexa tender comparison and working-days tools; DLA Piper on Victoria's security of payment changes (April 2026); SafeWork NSW on SWMS; Google Play testing requirements. The Ahrefs study and Presuo's free tier were seen only as search excerpts.
