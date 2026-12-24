# Improvement plan — 23/12/26

**Update 24/12/26:** Release 0 is live. Releases 1–5 are built and tested on `feat/releases-1-5`, not deployed.

Status: Release 0 deployed 24/12/26 (`2df1994`); Releases 1-5 built, see the update above. Original baseline: master `6a502c4`. Follows `SITE_AUDIT_2026-09-25.md`, which never checked tool outputs or mobile layouts.

**Do not deploy `6a502c4` as it stands.** It makes `vv-musical-stop` stop the transport, and that event also fires on workspace switches and tempo changes. The live build does not have this bug.

## Decisions (Vish, 23/12/26)

| Question | Answer |
|---|---|
| Wrong safety text in Prepping | Fix first, before Site Tools |
| Offline | Site Tools + Prepping. Not Studio. Private pages never cached |
| Removed Field tools (kit tracker, SOS, calculators, get-home) | Leave removed; correct the copy that advertises them |
| Scope | Fixes + shared UX. No redesigns, no new features |
| Margin or markup in Rate Builder and Charge-Out | Markup. Keep the maths, rename the label, show the equivalent margin beside it |
| Project status | Off hold, 23/12/26 |

## Evidence labels

- **[S]** checked in source by the lead session. **[A]** reported by an audit agent as traced or executed, not re-checked. **[V]** needs an outside source or a reproduction before changing anything.
- Live phone sweep (390x844, 30 pages): no uncaught JS errors, no horizontal overflow. The only console error seen was the Cloudflare beacon blocked by CSP. All 12 pages tried offline showed the placeholder.

## Release 0 — safety text and a deployable master

1. `src/content/pages/prepping.md`, each line checked against its authority first and the source linked in the text:
   - :44 ORS: 1/2 level tsp salt and 6 level tsp sugar per litre, not 1 tsp salt [S; WHO]
   - :51 (and `prepping.ts` ~:253) snake-bite bandaging sequence [S; ANZCOR 9.4.8]
   - :24-25 CPR if not breathing *normally*; point to child/infant guidance [S; ANZCOR]
   - :153-155 iodine and Cryptosporidium, chlorine dioxide contact time, SODIS in cloud [S; WHO]
   - :216 tick removal [V; ASCIA/ANZCOR]
   - :283 carbon monoxide warning for butane stoves, BBQs and generators [S; state health]
   - :34 112 behaviour, :37 1800 641 792 owner, :38 106 is TTY not SMS, :213 NSW fine [V; ACMA, AMSA, RFS]
   - :195 watch method and daylight saving; recovery list: never a tow ball [A]
2. Group slugs in `prepping.ts` ~:484 use one hyphen, Astro IDs use two, so CPR and emergency numbers fall into the closed "More" group [A].
3. Emergency numbers on `/offline/`.
4. `prepping/tools.astro` description and intro: remove the tools that no longer exist [S].
5. Studio: split `vv-musical-stop` into "release held/auditioned notes" and "stop transport". Workspace switch, Notes/Sound view and tempo change use the first; Stop, project load and export use the second [S]. Test: play, switch workspace, change BPM, still playing.

Accept: `npm run release:check` green, safety text read by Vish, live smoke after deploy.

## Release 1 — Site Tools: right answers

Write the failing unit test first for each. None of calc-engine, cpm, programme-model, binpack, binpack2d, carpentry, triangle or lattice-model has unit tests.

- `materials-calc.ts:9` float error orders an extra pack (100 m², 10%, 5.5 m² gives 21, should be 20) [S]
- `charge-rate.astro:68`, `rate.ts` ~:165 "margin" is really markup: rename to "Markup (%)" and show the equivalent margin; saved and shared links keep their numbers [S]
- `charge-rate.astro:55-56` super default 11.5% should be 12%; "take-home" label with no income tax becomes "before tax" [S]
- Programme has no way to set public holidays (`cpm.ts:19` supports them) and Saturdays default to working (`programme-model.ts:41`) [S]. Add a holiday list with AU state presets; keep saved programmes' dates unchanged until the user opts in. Notepad `wd` uses the same list
- `materials.astro:644` mortar 0.6 bags/m² looks far too low [V; manufacturer data sheet]
- `quickref.ts:20` step ramp 1:8; AS 1428.1 is believed to be 1:10 [V]. Timber span table values against AS 1684 [V]
- `lattice-model.ts:260-285` formulas not rewritten on row/column insert or delete [A]
- `triangle.ts` second Solve fails, impossible triangles accepted [A]
- `calc-engine.ts` `-2^2`, `200+10%`, `1,000+1`, impossible dates, float noise [A]
- `cut-list.astro` / `sheet.astro`: stock shortage reported as "too long", unit switch does not convert, emailed link has no list, `?d=` link overwrites edits on refresh [A]
- `geometry.astro:356` stair 2R+G check; `carpentry.ts` silent truncation [A]
- CSV exports: UTF-8 BOM to match Records [V]
- `pdf.ts` rotated-page footers, `sketch.ts` rotation offset [V: reproduce first]

Add `site-tools-responsive-e2e` and `programme-responsive-e2e` to `release-check.mjs`. Review the eight known dependency advisories (six high).

## Release 2 — Site Tools: shared UX

Build each piece once, in this order, then roll out tool by tool:

1. **Autosave** on `store.ts`: voice transcript, sketch, rate build-up, materials, geometry, charge-out, calculator history. Visible failure message when a save fails (Records, Programme, Rate swallow it today). Saved rates reopen with their lines.
2. **Undo** for destructive actions, reusing Programme's undo chip: Records delete, cut-list rows, PDF page delete, calculator Clear, saved rates.
3. **Action bar**: Copy result, Copy link, Print, Reset.
4. **Field pattern**: tied label, `inputmode`, inline error, status announcements. Live sweep counted unlabelled inputs: Sheet 24, Rate 8, Cut List 6, Records 5, Calc, Notepad, Voice and Reference 1 each.
5. Naming and hub: FAQ category names, duplicate icons, list Notepad and linear Cut List, `resume.js` names. Hard-coded colours to tokens.
6. Check on a real Android phone whether calculator keys raise the keyboard (`calculator.ts:75-81`) [V].

## Release 3 — offline for Site Tools + Prepping

- Build-time manifest of public `/site/*` and `/prepping/*` pages plus their hashed assets (`workbox-build` is already a devDependency).
- Network first, saved copy when the network fails.
- Fetch saved copies with `credentials: 'omit'` so an owner session can never put private links or pages in the cache. Explicit allowlist, never "everything except".
- Versioned cache, old versions deleted on activate. Knot videos saved on request, not up front.
- A small "saved for offline" state; tools needing the network (FX, prices, weather, map) say so and show the age of cached data.

Accept: new offline e2e covering every allowlisted route, a private-route leak test, an upgrade test from the current worker, and an aeroplane-mode check on Vish's phone.

## Release 4 — Studio

1. Samples, layers and audio clips move to IndexedDB. Today autosave writes an empty sample pool, so imported and recorded sounds vanish on refresh while the UI says SAVED (`persistence.ts:42, 151-157, 322`) [S]. Existing projects and project files must still open.
2. Keyboard: Tab is hijacked (`session.ts:582`), Space overrides focused buttons (`keymap.ts:35`), pad keys fire while typing in a text field (`keymap.ts:74`) [S].
3. Long-press for velocity deletes the hit on phones (`drumgrid.ts:107-125`) [S].
4. Undo covers drum params, sends, voices, layers and song loop (`persistence.ts:59-117`) [A].
5. Master volume automation never restores; exports step or miss fades; swing not saved [A].
6. First-run hint points at a hidden button; tutorial steps that target missing views [A].
7. Tap targets under 40 px and hidden scope animation: measure first [V].

Accept: import a sample, refresh, sample still plays; full Studio suites green; real-device MIDI acceptance from the 01/11 audit.

## Release 5 — Prepping

- Hospital search: include areas, and distinguish "none found" from "lookup failed" (`prepping.ts:203-209`) [S]
- Weather: show fetch time, never leave the previous location's data after a failure; correct the location-privacy sentence; star chart mirrored east/west and asks for location on load [A]
- Pack: 51 unlabelled inputs and 115 small targets in the live sweep; shared packs lost if not edited; bad links crash [A]
- Health: "5:60 /km", inputs not saved [A]
- One section nav from `field-sections.ts` instead of nine hand copies, with `aria-current`; anchor links open their section; print opens all sections
- Tests for weather, sun/moon, map, pack, planting, health (none today)
- Missing first-aid topics (severe bleeding, choking, anaphylaxis, burns, heat stroke) are new content, so out of scope until Vish says otherwise. Link to authoritative pages in Release 0.

## Out of scope

Studio first-run redesign, splitting the Prepping guide, passing data between tools, site-wide search, moving Investment Frequency, the standalone Lattice app.

## How to run it

| Work | Model |
|---|---|
| Labels, copy, tokens, BOM, icons, nav de-duplication | Haiku |
| Calculator fixes with tests, UX rollout per tool, Prepping fixes | Sonnet |
| Service worker, Studio storage and event split, safety text, final diff review | Opus |

- One release per branch, one item per commit, one agent editing at a time.
- Browser suites one at a time in the foreground: this laptop kills background jobs when RAM is low.
- Give each session one release section of this file, not the whole audit history.
- Deploy only when Vish says so in that turn, from a clean pushed commit, then smoke test live.
