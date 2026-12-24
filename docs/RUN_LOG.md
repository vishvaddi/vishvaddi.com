# Run Log

## 2026-10-27 — Combinator deployment

- On explicit instruction, fast-forwarded origin/master to tested `5ec3e21`, rebuilt in the clean isolated worktree and deployed Cloudflare version `e6ef2447-b5d8-412b-886f-ec1595fc0d8a`.
- Wrangler and Chrome needed execution outside the sandbox for filesystem/network access. No permission settings were changed.
- Live Combinator checks passed, including Studio handoff/insertion/undo/persistence, only Use Your Heart factory template, macros, stop, phone layouts, practice and calculator scenarios. Homepage, tools hub and sitemap return 200. vvDeck and the main checkout's unrelated file were untouched.

## 2026-10-27 — Studio Combinator, music practice and investment schedules

- Worked in isolated `feat/musical-combinator` worktree from `dfdce72`; left the main checkout's untracked Lattice brief and Claude's vvDeck work untouched.
- Added shared musical controls, playable pads, arpeggiation, fretboard, fifths, Studio note insertion/dragging, persisted macros, practice sessions and an AUD investment-frequency comparison. Removed other factory templates; retained user songs and blank-project creation.
- Reference audio was analysed only in temporary local files. The shipped Use Your Heart study is a synthesised approximation, not an exact transcription or bundled recording.
- Full release suite passed. Updated obsolete Studio test expectations for the new template's tempo, populated lanes and section names; checked clip undo/redo, state reload, mobile overflow and calculator identities.
- Pre-existing sitemap tuple typing prevented check and was corrected. Existing npm audit advisories remain outside this change. No deployment performed: explicit current-turn deployment authorisation is required.

## 2026-09-06 — Demo songs re-cut to reference styles; MIDNIGHT ACID removed

- WESTSIDE replaces BLOCK PARTY as the first-boot project: G-funk at 92 BPM in G minor — long 808-style kick, clap doubling every snare, straight 8th hats with an open-hat lift, sub bass on the chord roots with octave bounces, off-beat Keys stabs, and a sine whistle lead with slow portamento and delayed vibrato. Seven scenes, 32 cycles (64 real bars).
- HAZARD LINES re-cut for the 1995 Metalheadz sound at 160 BPM in F minor — rolling chopped break with ghost snares and ratcheted snare rolls into each drop, a near-sine sub holding the roots, Fm9 / Dbmaj7 pad atmosphere, sparse echoed plucks, a half-time switch and a breakdown. No hoover, no glitch lane. Eight scenes, 48 cycles (96 real bars).
- MIDNIGHT ACID and the legacy generator's demo branches removed; the generator now only backs QUICK BEAT. Library shows exactly the two demos.
- Position counter fix: a song "bar" is one pattern cycle, so a 32-step scene spans two real bars; the app bar counter now shows real bars. The timeline ruler still numbers cycles.
- Harness: the autosave check re-selects the scene it edited before reading the step back (a clip launch in between moves the edited scene). Gates: functional 86/86, responsive 375/375, density 48/48; both demos probed through the engine.

## 2026-09-07 — Stem separation spike (Claude, branch `audio-hub`)

- Researched in-browser Demucs: free-music-demixer (Emscripten `demucs.cpp`, Web Workers) needs 53–81 MB of float16 weights and takes ~9 minutes for a 7-minute track with 8 desktop workers (≈40 minutes single-threaded). No phone benchmarks exist; the desktop single-thread figure is already the optimistic bound for a phone. **Verdict: no-go for the phone gate.** The crude centre remover in Sample Prep remains the phone answer; a desktop-only ONNX Runtime Web separator with a smaller MDX-Net / Open-Unmix model is the viable later path. Full notes, sources and confidence tags in `docs/STEMS_SPIKE.md`. Nothing shipped on the site for this item.
- With this, all nine items of the /audio programme are closed on branch `audio-hub` (eight built, one spiked). Merge to master and the single deploy are pending Vish's go.

## 2026-09-07 — Ear Training (Claude, branch `audio-hub`)

- `/audio/ear` — one exercise engine, six drills: **Note ID**, **Interval ID** and **Chord ID** (each on a staff, a two-octave piano keyboard or a six-string fretboard in standard tuning, frets 0–12 with a tight-span placement search), **Interval ear** (rising, falling, either, or harmonic), **EQ ear** (pink noise flat then with a +N dB bell on one of up to nine bands) and **Rhythm dictation** (count-in, one bar at 100 BPM, pick the pattern from four; eighth or sixteenth grid). Settings: clef, accidentals, inversions, interval set, chord set (11 qualities), EQ band set and boost, rhythm grid, auto-play. Keys 1–9 answer, Enter next, R replay. Per-exercise stats (accuracy, streak, best) in localStorage; the URL hash carries exercise, view and settings so a link is a customiser; `seed=` replays a deterministic session.
- Pure generators in `src/scripts/site/audio/ear-core.ts` (question logic, staff spelling, fretboard placement, seeded PRNG); rendering and audio in `ear.ts`. Own SVG staff (treble/bass, ledger lines, sharp spelling), no notation library.
- Gates: `astro check` 0 · `scripts/audio-ear-check.mjs` node unit run green (300 questions per exercise per view: answer in choices, no duplicates, interval/note/chord consistency, fretboard placeable, staff in range) · audio-tools-e2e green (tabs, staff/keyboard/fretboard rendering, grading and stats, ear exercises play without errors, settings and share link, persistence) · responsive green.

## 2026-09-07 — Lo-fi Processor (Claude, branch `audio-hub`)

- `/audio/lofi` — sixteen Audiomatic-style one-knob transforms rendered offline on a dropped file with Amount, Dry/wet and Output gain: VHS, Tape, Cassette, Vinyl, FM radio, AM radio, Telephone, Walkie-talkie, Megaphone, Underwater, 8-bit, Sample crush, Old film, Lo-fi hip hop, Detune drift, Backwards swell. Built from small primitives in `src/scripts/site/audio/lofi.ts` (cascaded biquads, tanh shaper with asymmetry, seeded white/pink/hum noise, seeded crackle, modulated-delay wow/flutter, bit and sample-rate reduction, gate, comb reverb). Noise is seeded so renders are reproducible; peaks over full scale are pulled to −0.2 dBFS. A/B audition, WAV or MP3 download.
- Gates: `astro check` 0 · audio-tools-e2e green (16 cards; telephone keeps 1 kHz and removes 8 kHz by > 23 dB; underwater drops 1 kHz > 17 dB; dry/wet 0 returns the input within 0.2 dB; 8-bit alters the waveform; output ≤ 0 dBFS) · responsive green.

## 2026-09-07 — BPM Maths + Tuner & Metronome (Claude, branch `audio-hub`)

- `/audio/bpm` — tempo (typed, tapped, ½× / 2×) and time signature → every note value straight / dotted / triplet in ms with the matching LFO rate in Hz, reverb pre-delay and decay starting points in bars, bars ↔ seconds ↔ samples at 44.1 / 48 / 96 kHz, and a pitch converter that accepts Hz, note names or MIDI numbers (note, cents, MIDI, period, wavelength). Tempo is remembered and shared with the metronome.
- `/audio/metronome` — audio-clock-scheduled metronome with accented downbeat, 2–12 beats, subdivisions (8ths / triplets / 16ths) and a polyrhythm voice (2, 3, 5 or 7 per bar); chromatic tuner on the microphone (McLeod-style normalised autocorrelation with parabolic refinement, `src/scripts/site/audio/pitch.ts`) with cents needle, one-second hold, adjustable A4 and a reference tone. Nothing is recorded.
- Gates: `astro check` 0 · audio-tools-e2e green (500 / 750 / 333.3 ms table, bar and signature maths, A1 → 55 Hz, 446 Hz → A4 +23 ¢, tap tempo, shared tempo, dots and running state, fake-device mic path) · `scripts/audio-pitch-check.mjs` node unit run green (55 Hz–1 kHz within 0.3 %, silence and noise rejected) · responsive green.

## 2026-09-07 — Studio FX parity: Echo, Scream, RV7000, Maximizer ideas + song sections (Claude, branch `audio-hub`)

- **TAPE ECHO**: tempo SYNC (1/16 … 1/4 dotted, re-applied when the BPM changes), PING-PONG (a second delay hangs off the first and the feedback closes through it, so repeats alternate L/R), DUCK (live-only envelope follower on the pre-echo bus pulls the wet down under the track), momentary ROLL (feedback pushed past unity while held).
- **DRIVE**: five Scream-style damage shapes (tube, tape, fuzz, warp/fold, digital) and a BODY knob (resonant peak after the shaper).
- **SPACE**: impulse library (hall, plate, room with early reflections, spring chirps) plus **Load IR** for a user WAV (persisted in the project as a data URL, reused by the offline render), and a TONE low-pass on the return.
- **LIMITER**: SOFT CLIP (tanh knee at the ceiling, 4× oversampled), a live gain-reduction meter, and **Master to target** — renders the song offline, measures BS.1770 integrated loudness, moves the master fader to −14/−16/−9/−7 LUFS with the ceiling at −1 and soft clip on, and says when the fader ran out.
- **Song sections** (Reason Blocks / DAW markers): "＋ Section" names the bar under the playhead; flags sit on the arrangement ruler (click to jump, double-click to rename or clear), persist with the project, and export as SMF marker meta events in song-mode MIDI.
- All new fields are optional on `FxState`; pre-v22 projects sound identical. Chain order is unchanged apart from the body filter inside DRIVE and the soft clip after the limiter.
- Gates: `astro check` 0 · studio e2e green with seven new checks (rack controls per device, master-to-target moves the fader after an offline measurement, section flag on the ruler, survives reload, exports as a MIDI marker) · studio density and responsive gates re-run.

## 2026-09-07 — Sample Prep + chopper slice quantise (Claude, branch `audio-hub`)

- `/audio/prep` — batch sample preparation with one recipe applied to every dropped file: trim silence (threshold), DC removal, **centre-channel vocal remover** (L−R with the mid kept below a chosen Hz), fold to mono, WSOLA time-stretch by percent or *to a target BPM from each file's detected tempo*, pitch shift (length kept, or varispeed), reverse, fades, gain, normalise to peak or to LUFS (peak-clamped), sample-rate conversion (Catmull-Rom), WAV 16/24/32f or MP3 192 kbps out, per-file A/B audition, download one or all. Pure DSP in `src/scripts/site/audio/process.ts`, encoders in `wav.ts`.
- Studio chopper (Reason slice + quantize parity): "Assign + pattern" now places each slice on the step nearest its real position in the break (bars from the detected tempo, wrapping past the pattern) instead of even spacing by index, and assigned pads get `warp` on when the break's tempo differs from the project so slices stretch into time.
- **Studio MP3 export was broken in production** ("MP3 failed — try WAV", found while wiring prep's MP3 output): lamejs 1.2.1 cannot be bundled as ES modules — its Lame/BitStream sources reference an `MPEGMode` global that only exists in the concatenated classic-script build. Fix: `public/scripts/lame.min.js` is loaded on demand as a same-origin `<script>` (CSP `'self'`) by `src/scripts/site/audio/mp3.ts`; both the studio and Sample Prep encode through it. Verified by a headless MP3 export from the studio (download > 10 KB).
- Gates: `astro check` 0 · audio-tools-e2e green (decode/level readout, trim to 4.00 s, −1 dBFS peak, fade, centre tone attenuated > 20 dB against the side tone, 150 % stretch with pitch kept, MP3 stream) · studio e2e green · responsive green.

## 2026-09-07 — Chord & Scale Lab + studio scale lock (Claude, branch `audio-hub`)

- `/audio/chords` — root × 14 scales → scale notes, two-octave keyboard with the scale lit, Camelot + relative key, a diatonic chord table (Roman numerals with quality marks, triads or sevenths, play / add), a progression builder (ten presets from pop to Andalusian, per-chord inversion and bars, close / open / drop-2 / spread voicing), looped playback on a small three-oscillator poly synth with a root bass, MIDI download (Chords + Bass tracks) and copy-as-text. State persists in localStorage. Theory lives in `src/scripts/site/audio/theory.ts` (scales, quantise-to-scale, diatonic stacking, chord naming from any inversion, numerals, voicings, Camelot).
- Studio (Reason Scales & Chords parity): the LEADR PLAY grid gains Scale lock, Scale root, "Chord follows" (fixed shape vs scale degree) and Inversion. Played keys quantise to the scale before chord expansion; with diatonic on, one key plays the chord that lives on that degree. New optional `PerformancePatch` fields (v21) default to off for old patches. QWERTY typing now goes through the same performance path as the on-screen keys and MIDI in, so chord/scale lock applies to it too (it previously bypassed chord lock).
- Gates: `astro check` 0 · audio-tools-e2e green (A minor triads and sevenths named, numerals, Camelot 8A/8B, 14 lit keys, Andalusian preset, playback, MIDI 12+4 notes @120, reload persistence) · studio e2e green · site responsive green · `scripts/audio-theory-check.mjs` node unit run green.

## 2026-09-07 — Studio MIDI export (Claude, branch `audio-hub`)

- "Export MIDI" joins WAV / MP3 / stems in the Project & export modal and follows the same Launched clips / Full arrangement selector. Type-1 SMF at 480 PPQ with tempo and 4/4 meta: Drum Rack on channel 10 with a GM map (36 38 42 46 39 45 37 49), Pads on a second channel-10 track (36 + pad), one track per synth lane (channels skip 10), accent = ×1.22 velocity, slide = legato overlap, block automation as CC (cutoff 74, volume 7, reverb 91; master ramps on channel 16 in a "Master automation" track). Bars follow the render.ts timeline (longest scene per bar, minimum four beats). Swing is applied; probability, groove random, glitch and mute are ignored so the file is reproducible.
- Writer split out as `src/scripts/site/audio/smf.ts` for reuse by the /audio chord lab; the studio walker is `src/scripts/site/studio/midiexport.ts`.
- Gates: `astro check` 0 · studio functional all green including eight new checks that parse the downloaded file (format, tempo, channel 10, per-lane tracks, on/off pairing, song > clip note count, automation track, status line).

## 2026-09-07 — /audio hub + Track Analyser (Claude, branch `audio-hub`)

- New `/audio` hub for producer and DJ tools, built on the `/site` shell: `src/data/audio-tools.ts` catalogue, `src/pages/audio/index.astro`, rail + phone picker now render either catalogue (`Base.astro` gained an `audioNav` prop; `/site` output unchanged, responsive gate 119/119 across both hubs). "Audio" added to the More menu. `chrome.js`/`site-hub.js` keep separate recents per hub.
- `/audio/analyser` — Track Analyser: drop a file, get BPM (spectral-flux onset autocorrelation with a log-normal prior and half/double alternatives), key + Camelot (interpolated-peak chroma → Krumhansl–Kessler correlation, top-3 with confidence and compatible codes), integrated / short-term / momentary LUFS and LRA (BS.1770-4 K-weighting at any sample rate, R128 gating, EBU 3342 range), true peak (4× polyphase, only near-peak regions interpolated), clipped runs, stereo correlation / width / balance / DC, average spectrum and six-band tonal balance with tilt and centroid, and a targets table (Spotify, Apple, YouTube, Amazon, Tidal, club) with gain-to-target and limiter warnings. Copy-as-Markdown and JSON download. Pure maths in `src/scripts/site/audio/dsp.ts`, UI in `analyser.ts`.
- Known limit: browsers resample on decode, so the page reports the analysis rate ("decoded at 48000 Hz"), not the file's.
- Gates: `astro check` 0 errors · new `scripts/audio-tools-e2e.mjs` 25/25 (synthetic 132 BPM D-minor WAV through the real decoder: tempo ±1, key, Camelot, true peak ±0.6 dB, Spotify gain arithmetic; built-in 128 BPM A-minor tone; JSON download; phone layout) · site-tools responsive 119/119 · studio functional all green (shared layout blast radius).
- Not deployed by decision: the whole /audio programme ships as one deploy at the end.

## 2026-09-06 — Studio demo songs: MIDNIGHT ACID gone, jungle → 2562-style dubstep, Burial-style third song

- `DEMO_TITLES` is now WESTSIDE · FLIGHT PATH · SODIUM LIGHT. MIDNIGHT ACID is deleted (the legacy generator in `session.ts` no longer special-cases it). HAZARD LINES (jungle) is replaced.
- FLIGHT PATH — halfstep dub techno after 2562's *Aerial*: 140 BPM, G minor, kick on the one and snare on the three with swung syncopated rims and hats, an 18-step triplet rim lane, dub chord stabs into a dotted-eighth echo, a sliding sine sub, metallic bandpass pings, one four-to-the-floor stepper scene. Eight scenes, 48 bars.
- SODIUM LIGHT — after Burial's *Untrue*: 136 BPM, E minor, swung two-step with `grooveRandom 7` for off-grid timing, shell-click rim and woodblock tom, papery snare in a long room, vinyl-crackle texture bound to the drowned pads, rain hiss under a pitched-up sliding "vocal" lead, sine sub, heavy echo wow. Seven scenes, 48 bars.
- Gates: `astro check` 0 errors; functional harness all green on the built site; each song loaded through the real engine in headless Chrome (title, tempo, blocks, Song-mode playhead advance, master meter lit, console clean). Not deployed.

## 2026-09-06 — Studio demo songs: BLOCK PARTY and HAZARD LINES

- Replaced the three near-identical factory songs with two written demos in `src/scripts/site/studio/demos.ts`: BLOCK PARTY (boom-bap hip hop, 90 BPM, A minor, 7 scenes, 28 bars) and HAZARD LINES (jungle, 172 BPM, D minor, 8 scenes, 40 bars). MIDNIGHT ACID stays in the library; BLOCK PARTY is the first-boot project.
- Each uses the full project format: 32-step scenes with accent/ghost velocities and fills, per-lane polymeter (triplet rim, 1/32T hats), pad events with ratchets and probability, three synth lanes with their own patches, slides and accents, drum-synth voicing per kit, lane sends, master chain settings, and arrangements with cutoff, reverb and master-volume automation.
- Verified by loading both through the real engine in headless Chrome (title, tempo, block and automation counts, song-mode bar advance, velocity spread) and by all three studio harnesses: functional 86/86, responsive 375/375, density 48/48. The timeline drag check now scrolls home first and tracks the topmost stacked clip.

## 2026-09-03 — Studio v5: one skin, six modes rebuilt (deployed `1996fcb9`)

- Replaced three stacked studio stylesheets (`studio.css` 5,658 lines, `studio-workflow.css`, Codex's uncommitted `studio-redesign.css`; 417 `!important`, 89 media queries) with one token layer plus nine partials under `src/styles/studio/` (1,809 lines, 24 media queries, two `!important` guards). Legacy files parked under `src/styles/_legacy/`, not imported.
- Shell: single 48 px app bar with a bar.beat.step position counter, Record and Metronome in the core transport, Save demoted to a secondary key, timing extras behind a ⋯ sheet; two-level desktop rail (MAKE with its four instruments indented, ARRANGE, DJ); one bottom dock on phones; 48 px rail in touch landscape. First-run demo hint is a banner strip, not a floating toast.
- Drums: colour-chipped lanes, steps lit in lane colour with velocity as opacity, 4-step group shading, synth-drum sliders replaced with the shared knob, Random/Clear moved into the toolbar.
- Pads: FL Studio Mobile deck — tinted pads that light on hit, icon toggle row above the deck, 4-column sample editor, layers section.
- Synth: real black/white keyboard column, notes in track colour, Draw / Select / Erase palette, velocity lane fixed at 72 px; Sound page is two levels (bank tabs → bank content) with the wavetable display filling the aperture; every knob label visible.
- Arrange: Cubasis project window — colour tag · number · name · type headers, clips in track colour with a scene stripe and name-only labels, timeline to song end + 8 bars, Automation and Songs as an open left inspector on desktop. Clip launcher kept, restyled.
- Mix: MixConsole strips with colour headers, pan, M/S, fader + meter; master `NaN` fixed; Lysergic sphere moved to a Scope tab.
- DJ: compact view by default (vinyl view opt-in), vertical pitch fader, performance mixer strips matching Mix, CROSSFADER/FX overlap and phone crossfader-over-hot-cues fixed.
- Harness checks rewritten only where behaviour deliberately changed (sphere on Scope tab, folds open on desktop, automation inspector beside lanes, vinyl checks run only in vinyl view). Gates: responsive 375/375, functional 86/86, density 48/48, `astro check` 0 errors. Added `scripts/studio-shots.mjs` for before/after mode screenshots.
- Process note: Pads, Synth and Mix were rewritten by three parallel agents in worktrees; all three hit a session rate limit before committing, their diffs were salvaged and applied by hand, then verified.

## 2026-09-02 — Site tools: Construction Master Pro parity

- Audited the Calculated Industries Construction Master Pro 4065 feature list against `/site/geometry` and `/site/materials`; 13 functions were already covered, 11 were not.
- Added `src/scripts/site/carpentry.ts` (pure, node-testable): common/hip/valley/jack rafters for regular and irregular pitches with plumb, level and cheek angles; stair layout with stringer, incline and headroom-driven stairwell opening; crown/splayed compound mitre; D:M:S conversion; straight and arched rake-wall studs; regular-polygon angles; arc from radius and angle.
- Added `src/scripts/site/dims.ts`: feet-inch-fraction ↔ metric dimensional maths with + − × ÷, parentheses, area/volume by multiplying lengths, selectable fraction precision to 1/64 and a 20-line tape.
- Geometry page grew from 8 to 10 sections (Dimensions, Angles & cuts) and 13 new calculators; Materials gained strip footing, weight from volume, timber volume/board feet, sheet flooring/sheathing and roof area/tiles/sheathing/squares.
- Verified with 91 node unit checks on the maths, 66 Playwright functional checks (desktop and phone) and the existing site-tools responsive harness; `astro check` 0 errors. Build clean; not yet deployed.

## 2026-09-02 — Studio Vital/LEADR and interaction pass

- Rebuilt Synth Sound around a large wavetable display and denser four-module surface; expanded Advanced to three oscillators, wavetable warping, phase, dual filters, drawable LFOs and broader modulation.
- Added LEADR-style chord lock, WATERFALL/up/down/up-down/random phrases, voicing spread, texture layers and two pitch-tracked sampler layers using the existing pad bank.
- Replaced the DJ's tiny effective native sliders with full-surface pointer faders, live values, keyboard-compatible inputs and double-click reset; pitch controls now have 156–170 px vertical travel and the crossfader is usable across desktop and Android.
- Added drag-painting to the drum sequencer, compact/all scene modes to Clips, and clip-density previews plus Fit zoom to Arrangement.
- Updated responsive coverage for the eighth synth bank. Passed Astro check/build, Studio functional E2E, Studio density and desktop/Android responsive suites with clean browser consoles.

## 2026-08-30 — Studio visual and scrolling rebuild

- Replaced the mixed faux-hardware styling with one graphite workstation system: three surface levels, restrained orange interaction state, quieter borders, consistent knobs and controls, and visible thin scrollbars.
- Assigned explicit scroll ownership to Pads, Drums, Synth, Arrange, Clips, Mix and DJ instead of hiding variable content inside fixed-height panels. Laptop and Android layouts now keep the final controls reachable.
- Enlarged and simplified the Pads performance surface, made drum rows and the property rail independently usable, widened mixer channels, turned the modulation matrix into readable rows and reduced the DJ platter's visual dominance.
- Repacked tablet Synth into a 2×2 module grid and compact-screen Advanced Synth into focused bank views; fixed the portrait modulation matrix so source, destination and amount controls remain on-screen.
- Replaced fixed-frame assertions with structural reachability checks that exercise each active scroll region and report hidden variable content.
- Passed Astro check/build, Studio functional, responsive and density suites across desktop, laptop, tablet, Android portrait and short landscape with clean browser consoles.

## 2026-08-30 — Studio creation workflow refinement

- Removed the Start destination and first-run modal so `/studio/` opens directly on the usable Pads workspace; primary navigation is now Make, Arrange and DJ.
- Rebuilt Arrange as Arrangement and Clip launcher: stable track columns, vertical scene rows, clip activity, track stop controls, fixed timeline identities and grouped editing, loop and zoom tools.
- Expanded Mix's four performance macros into sixteen visible mapped controls and unified Studio knobs around a dark, colour-coded hardware treatment.
- Rebuilt Synth Sound as a linear OSC → FILTER → AMP → FX surface with four aligned modules, then compacted Advanced banks for laptop, tablet and Android portrait while retaining reachable scroll in short landscape.
- Repacked mixer macros into one fully visible control row, changed portrait Sound to a contained 2×2 module grid and kept all seven essential knobs usable beside the short-landscape keyboard.
- Extended functional and responsive browser coverage for direct boot, three intents, clip-column geometry, mapped macro controls and the redesigned synth surfaces.

## 2026-08-30 — Studio intent workflow and DJ quick-start

- Replaced six equal destinations with Start, Make, Arrange and DJ. Make now exposes Pads, Drums, Synth and Mix contextually; first-run users get four outcome-led starting paths while returning projects resume directly.
- Kept Pattern/Song and Save/Export in the permanent transport. Rebuilt DJ around a choose → load A/B → mix → record workflow with search, sort, queue, compact/vinyl views and review-before-download recording.
- Added intent, first-run and DJ workflow coverage. Functional and responsive gates cover desktop, laptop, tablet, Android portrait and short landscape, including simultaneous landscape decks and all seven phone synth banks.

## 2026-08-24 — Studio fixed synth banks and all-pad sequencing

- Replaced the Advanced synth's clipped long surface with seven persisted hardware-style banks: OSC 1, OSC 2, Noise, Filter, Envelopes, LFO and Matrix. The Advanced/Essentials switch now lives directly on Sound instead of low in the properties drawer.
- Added a persisted Pads/All steps switch. Pads retains the performance deck and selected-pad strip; All steps replaces it with the complete 16-lane pad sequencer in the fixed workspace.
- Added internal-control containment checks for every synth bank and all 16 pad lanes across desktop, laptop, Android portrait and short landscape. Landscape repacks controls horizontally rather than scrolling.

## 2026-08-24 — Studio fixed-surface rework

- Replaced Mix's desktop tabs with a permanent two-level console: ten fitted channel strips above complete selected-device controls and the always-visible Lysergic sphere. Android retains full-surface Channels, Devices and Scope pages.
- Made Synth Notes and Sound genuinely exclusive, expanded Sound into a 2×2 instrument panel, reduced display scanlines to 6% and disabled the texture on touch layouts.
- Reduced Beat's lower sequencer from sixteen clipped rows to the selected pad, repacked selected-pad controls into four columns and removed all remaining desktop/laptop Studio overflow. Short Android landscape now uses a single-row app bar and a contained five-lane arranger.
- Strengthened responsive and density diagnostics for clipped controls, the visible sphere and the exact deepest overflowing element. Astro check/build, Studio functional, responsive and density suites pass with clean consoles across desktop, laptop, tablet, Android portrait and Android landscape.

## 2026-08-24 — Studio standalone-DAW density pass

- Rebuilt Studio around a single 46 px application/transport bar, a 55 px vertical mode rail and conventional File, Edit, View and Help menus. Browser, Inspector and Device dock panes now collapse independently with persisted state.
- Repacked Beat into performance controls, 4×4 pads, a selected-pad inspector and a current-bank event dock; added an actionable empty chopper. Bounded Synth's macro rack below the piano roll, made its keyboard opt-in, and converted Mix to full-height channels with explicit Devices/Scope pages and a contained horizontal rack.
- Corrected short-landscape grid placement, LCD/transport overlap, Mixer control clipping and Song timeline clips being covered by widened track labels. Extended responsive coverage for shell dimensions, menus, pane persistence, keyboard disclosure and sample empty state.
- Passed Astro check/build, the full Studio functional suite, responsive coverage at desktop, laptop, tablet, Android portrait and Android landscape, and density coverage for all six destinations with clean consoles.

## 2026-08-23 — Last Cast production refresh

- Ran the standalone Godot project's Tier 1 headless smoke suite successfully and exported its current release build to `/games/last-cast/`.
- Recompressed the WebAssembly runtime for Cloudflare's per-asset limit; the existing Worker route continues to serve it at the filename expected by Godot.
- Kept Godot's generated boot code in an external script because the site's content security policy blocks the newer exporter's inline form.
- Added a live browser smoke check for canvas startup, page errors and gzip delivery of the WebAssembly runtime.

## 2026-08-22 — Studio multitrack Clips and Song workflow

- Separated Drum Rack sequencing from Pads sampling/chopping. Clips now gives Drum Rack, Pads and every MIDI instrument an independent Ableton-style row and launch state instead of collapsing all synth parts into one clip.
- Added user-created MIDI tracks with their own notes, patch, clips, arrangement lane, playback, persistence and stem export. Added local audio tracks and timeline clips with import, move, split, duplicate, delete, playback and offline render support.
- Added piano-roll marquee and multi-note selection, select all, copy/paste, keyboard deletion and chord drops into the active MIDI clip. Renamed the global Session/Arrange control to Clips/Song and advanced persistence to schema v18 with legacy migration.
- Added a self-contained production-build server to the Studio browser gates. Astro check/build, the full core suite, responsive coverage across five viewports and desktop/laptop density coverage pass with clean consoles.

## 2026-08-22 — Studio fixed-frame workflow

- Reworked Beat around one fixed aperture: Play remains immediate, performance controls become an Android drawer, and One-shot/Chop are mutually exclusive local sample pages instead of a scrolling stack.
- Added explicit 16-step desktop and eight-step Android drum paging. Split the drum rail into Sound, Step, Sends and Kit pages; split Synth properties into Preset, Chords and Perform; made its keyboard view-specific and optional.
- Repacked Mix into channels/scope above a contained desktop device drawer and Channels/Devices/Scope replacement pages on Android. The four production workspaces now hold the outer frame at zero scroll while active inner surfaces retain controlled scrolling.
- Extended core and responsive coverage for all samples, sample-page replacement, drum paging and drawers, synth keyboard/property state and Mix page replacement. Core, responsive and density suites pass across five viewports with clean consoles.

## 2026-08-22 — Studio dedicated producer workspaces

- Restored six direct destinations: Beat, Drums, Synth, Song, DJ and Mix. Beat remains the first screen for immediate finger-drumming and sample/break work; the FL-style sequencer now has a dedicated, roomier Drums workspace and property rail.
- Split Synth into a central Notes/Sound instrument and a separate preset/performance property rail. Removed the legacy masonry constraint from the simple patch surface and balanced its seven essential macros across the available desktop area; touch properties open as dismissible drawers.
- Made Mix the single vertical scroll owner and verified real wheel scrolling through its final device controls. Added short-landscape drawer handling and retained DJ as a primary desktop and Android destination.
- Expanded browser coverage across all 64 pads, sample layers and playback modes, corrupt-file rejection, equal/transient/manual chopping, pattern creation, four resampling qualities and layer persistence. Core, responsive and density suites pass across desktop, laptop, tablet, Android portrait and Android landscape with clean consoles.

## 2026-08-22 — Studio sound-first simplification

- Replaced six competing primary modes with Beat, Synth, Song and Mix. Beat opens first; DJ, project/export and help moved to the top-right menu, and the permanent transport now concentrates on playback, tempo and history.
- Merged finger-drumming, the FL-style drum grid and sampling into Play, Steps and Sample views. Added direct selected-pad one-shot loading, retained drag-and-drop, and made break load/record, transient/equal/manual slicing, bank assignment and pattern creation one focused workflow.
- Reduced Synth from Roll/Patch/Tools to Notes and Sound. Sound defaults to seven essential controls; Advanced preserves the complete patch engine, while chords and performance visualisation use optional disclosures.
- Added Beat/Synth Add to song actions, updated shortcuts and the guided help, and extended browser coverage for primary navigation, one-shot loading, break-to-pattern creation, menu routing and responsive containment.

## 2026-08-22 — Studio timeline-first arrangement

- Replaced the scene-chain composer with a bar ruler, moving playhead, loop region and five independent Drums, Pads, Bass, Lead and Harmony lanes. Clips now keep stable IDs and free positions, including gaps, with drag, edge-trim, split, duplicate, delete and keyboard operations.
- Added integrated Session/Arrange views, one-action Session capture, Quick beat/New song/Starter song entry paths and adaptive startup: new users land on PADS while saved projects resume their last workspace. Selecting a clip opens a desktop floating inspector or Android bottom sheet and routes directly to its editor.
- Migrated Studio persistence to schema v16 and updated live playback, automation and offline render/export for independent arrangement lanes, deterministic overlaps and per-clip loop state.
- Passed Astro checks and production build plus Studio core, responsive and density browser suites locally. Coverage includes legacy migration, free timeline placement and five desktop/Android viewport sizes with clean consoles.

## 2026-08-16 — Deep Swarm foreign-body hunt and salvage loop

- Cut the opening grace to three seconds, guaranteed an immediate shoal and tightened the hunt/crisis cadence. Hunt state now makes every mobile organism recognise the submarine as a foreign body while calm phases retain feeding, predation, scavenging and migration.
- Added an Android-safe Armament and Sensor Proof screen with weapon trigger, target, noise, stats and activation evidence. Upgrade cards now explain their numeric effect; Density Discrimination marks wrecks, deposits and salvage; dash cooldown upgrades now work.
- Made the built-in Core Sampler available from a new career and repositioned the Mining Laser as a faster rare-seam upgrade. Mined canisters now occupy shaped cargo, remain at risk until surfacing and can fund emergency Field Bay actions.
- Unified workshop output with the component inventory, migrated old workshop saves and connected every processed recipe to a current module. Sector persistence now tracks prey biomass, scavenger pressure and apex pressure alongside disturbance and extraction.
- Extended core/mining browser coverage for urgency, foreign-body targeting, cargo retention, weapon documentation, Density Discrimination and recipe reachability. Core and mining suites pass with clean desktop and Android consoles.

## 2026-08-16 — Studio containment and density pass

- Made Arrange the sole vertical scroll owner at short laptop, portrait and landscape heights. Track lanes now clear automation, every song control remains reachable, and the workspace no longer hides compressed content.
- Tightened the constrained header and Edit context navigation, shortened arranger and synth labels while retaining full accessible names/help, and contained drum inspector sends and controls within their grids.
- Removed the phone Mix dead band and spread the desktop device controls through the lower panel. Extended responsive and density regression coverage for label containment, header clearance, workspace scroll ownership, lane separation and dead-space limits.
- Passed Studio core, responsive and density browser suites locally with clean consoles across desktop, laptop, tablet, Android portrait and Android landscape.

## 2026-08-16 — Deep Swarm contained message lane and sonar terrain

- Moved contextual help from the clipped top banner into a measured lower message lane. Help wraps to three lines, NEREID wraps beneath it in a separate slot, and both remain inside desktop and Android-landscape viewports while clearing touch controls.
- Removed the always-on orthogonal world grid. Obstacle contours now appear only during sonar reveal, as two partial traces rather than persistent concentric cages.
- Renamed the ghost sonar response from the bug-like `FALSE RETURN` to `PHANTOM ECHO` and added deterministic coverage for the contact wording, message containment and non-overlap.
- Passed core E2E, desktop/ultrawide/Android responsive checks and a four-depth 6-second soak: 51–59 fps average, worst p95 12.8 ms, no runtime or console errors.

## 2026-08-16 — Studio arranger-led responsive workspace

- Replaced the six equal full-screen mode keys with four task destinations: Arrange, Edit, Mix and Play. Edit and Play expose contextual Drums, Pads, Synth/Keys and DJ tools while preserving the existing engine, persistence and keyboard routing.
- Made Arrange the default project home with persistent track selection, three coloured arrangement lanes and a contextual project inspector. Mix remains full-screen; touch DJ decks now swipe horizontally instead of stacking into a multi-screen column.
- Rebuilt the responsive shell around one desktop rail, a four-item Android bottom dock and a compact touch-landscape rail. Mobile transport keeps play/stop/BPM visible and discloses timing, history, export and help on demand; pad/drum inspectors use dismissible dense sheets.
- Added compact, standard and large-touch UI scales and a mobile Tools tab for synth performance controls. Extended browser gates for arranger-first boot, workspace routing, transport containment/disclosure, touch targets and DJ swiping; core and density suites pass.

## 2026-08-16 — Deep Swarm consistent creatures and contained text

- Removed the critical-mode circle substitution that made distant creatures visibly pop between generic and authored anatomy. Performance pressure now lowers only the offscreen ordinary-contact quota; an isolated 4,200 m forced swarm holds 46 fps average with consistent creature rendering.
- Fixed New Career writing a sparse fresh meta object into the live render frame before reload, which could open the flight-computer fault screen. The reset now writes the new envelope without mutating live state; E2E double-presses New Career and verifies a clean title reload.
- Added measured-width wrapping and ellipsis across NEREID captions, PDA rows, upgrade/shop cards, event titles, title controls and death controls. Diagnostic FPS text no longer draws over modal headings, and onboarding hints clear the desktop XP bar.
- Cavitation Wake now says how it works: it auto-arms, then SPACE/DASH spends the charge to cut a damaging trail. Desktop and touch dash controls visibly change to `WAKE` while armed.

## 2026-08-16 — Deep Swarm fast start, XP loop and durable careers

- Reframed the viewport around XP and levels. Reserve now powers equipment and triggers a recoverable brownout rather than masquerading as oxygen or directly draining hull; actual hypoxia follows life-support condition.
- Shortened opening protection to ten seconds for a first career and four thereafter. Added same-loadout retry on death, explicit fresh expeditions and a double-confirmed New Career reset.
- Added versioned local pilot profiles, rotating save backups, JSON export and twenty-second/visibility checkpoints with resume-or-new-dive title and Android controls.
- Added optional recovery-code cloud saves on Cloudflare D1 with hashed secrets, optimistic revision conflicts, disconnect and account deletion. Added a throwaway-account smoke harness covering the full API lifecycle and updated the privacy page.
- Cached large gradients, converted the title plate to WebP and added reduced/critical effect tiers with simplified distant normal contacts. The isolated forced 4,200 m late-wave soak rose from 31 to 43 fps average; core E2E covers boot readiness, XP HUD, opening grace, checkpoint round trips, brownout recovery and Android layouts.

## 2026-08-12 — Deep Swarm pressure cockpit and pursuit loop

- Centred compact desktop rails in the side bays, removed the duplicate desktop score/objective overlays and put detailed instruments behind `[I]`.
- Reduced NEREID routine cadence to one latest-useful queued line, suppressed it during close threats and moved short captions inside the viewport.
- Replaced loose ore-fall pursuit with denser sonar-surveyed mineral formations fixed to the trench; removed random P9 ladders, chains and hatches in favour of organic terrain.
- Replaced Acoustic Decoy with Cavitation Wake while retaining its internal save id. The weapon arms the next dash and lays a damage/knockback corridor.
- Added approach, hunt, crisis and relief encounter phases; relief gates narrative events and an untouched crisis awards escape score.
- Added D–ABYSSAL score ranks plus peak multiplier, longest chain and best-hit summaries. Hull damage clears the active chain.
- Made sonar an explicit reserve/exposure trade and added deterministic phase, substrate and ghost return feedback.
- Updated core, mining, dread and junction harnesses. The junction proof now replans around the arc's growing dead path rather than asserting a stale static route.
- Verified core E2E including Android portrait/landscape, mining, dread, events, junction and rig suites; responsive layouts at 1280×800, 1920×1080, 2560×1080, 1366×768 and 844×390; performance soak at 300/1200/2500/4200 m (59–60 fps average, worst p95 5.9 ms); `astro check` (154 files, zero errors) and production build.

## 2026-08-12 — Deep Swarm: compact dark cockpit and pilot options

- Reworked the side consoles into centred 250 × 460 px instrument pods so the porthole remains dominant at desktop, full-HD, ultrawide and short-desktop sizes.
- Removed the bright brass/orange framing in favour of worn gunmetal, oxidised steel and dim teal indicators.
- Renamed the shared survival reserve on the rim to O₂ / POWER: it drives life support but also feeds lights, weapons, mining and electrical systems, so calling it oxygen alone would be false.
- AUTO-PING now defaults off and persists as a pause option; manual F/click/tap sonar remains available. Added a persisted camera-motion option alongside the existing audio, zoom, text and contrast controls.

## 2026-08-10 — Deep Swarm: full-resolution render restored, and the junction becomes three faults

- Reverted the half-resolution post-processing upload. The justification for it — that the shader is low-frequency and resolves no detail the downscale would carry — was wrong about what the texture is: it is the entire scene, not an effect buffer, so halving it softened every sprite, glyph and HUD edge in the game.
- The cost it had been avoiding was never the pixel count. `texImage2D` reallocates GPU storage on every call; allocating once and uploading through `texSubImage2D` reuses it. Full resolution now runs *faster* than the half-res build did — 60 fps average across all four soak bands, minimum 54 at 4,200 m, against the half-res build's 55 average and 44 minimum. The blur had been paying for a problem it did not fix.
- Replaced the Power Junction. The Lights Out grid was abstract, cascading and mostly trial-and-error, with a hint key that simply solved it — it had no relationship to the fiction beyond its label. It is now three faults, and which one opens is decided by what actually failed, so the screen tells you something about the boat before you touch it.
- **ARC WALK** (a dead bay bus): the fault chases you across the terminal grid, one step for every step you take, and everything it leaves behind is dead and impassable. Flooded terminals cost you a beat, which is a free step for the arc — so the route matters more than the distance, and walking the boundary blindly loses. One shunt-to-ground per junction buys two steps back.
- **FAULT TRACE** (a broken system): an open circuit somewhere in a sixteen-segment run. Each probe reads continuity and tells you which side the break is on; binary search finds it in four, random poking runs out of the five-probe reserve. Then you have to commit and cut.
- **LOAD BALANCE** (a brownout): three buses and four loads whose draw cycles live — weapons ramping while the lamp and scrubbers sit under it. Keep every bus under its rating for the cycle without cooking one or dropping a critical. This is literally what the fault text already described.
- Failure costs battery and attention but never hull. Being cornered inside a junction box should not hole the boat, and a wall there would only make the player reload.
- Added `scripts/deep-swarm-junction.mjs` — 32 checks driving all three to both outcomes, including a solver that proves an ARC WALK board is actually winnable rather than assuming it.
- The new suite asserts an expected check count rather than an absence of failures, and that guard immediately caught its own miscount. The ARC WALK win test caught a real design property first: the naive boundary walk loses, because water on that route hands the arc enough free steps to catch you. That is the intended skill, so the harness now routes around it.

## 2026-08-10 — Deep Swarm: the archive assembles and NEREID declines an order

- Gave the forty-five codex fragments something to add up to. Five dossiers now assemble permanently once their fragment set is held: DSV-01's final forty seconds, LANTERN-3's photograph eleven, Meridian's internal report on the vent chain, the nine souls of MV Kestrel, and a review of what NEREID's unattributed code is actually shaped like.
- Reworked how fragments are handed out so one advancing a thread already in progress jumps the layer queue. Threads now complete across the run of collection rather than all in the final handful, and chasing one feels like chasing something.
- The field PDA lists assembled documents above the raw fragments and shows which threads are still open and how far along they are, since what is missing is as informative as what is held.
- Gave NEREID an arc with four stages rather than a corruption number. She reports; then she starts asking questions; then she starts asking for things; and at the end, once per save and never again, she declines an order. Giving it a second time is obeyed, with thanks for asking twice.
- Wrecks are now readable close aboard: register, the attitude she is lying in, and the cause the file attributes — which is rarely what the attitude says.
- Finished the opening sequence with a placed teaching rock twenty-six seconds in, sound seam and a single strike, so the first ore fall a pilot meets is the one that teaches the verb. The first situation now lands around ninety seconds, after the cold open and the first level-up.
- Added `scripts/deep-swarm-lore.mjs`. It caught a real defect: the first wreck-legibility hash mapped a uniform seed almost linearly onto five buckets, so attitude and cause moved together and distant wrecks read identically. Replaced with an independently salted hash, and the check now measures distribution across sixty wrecks instead of comparing two.

## 2026-08-10 — Deep Swarm: the event catalogue doubles and starts escalating

- Took the catalogue from twenty-three situations to forty, keeping the original rule that every option costs something and adding one of its own: each new situation reaches into a system that already exists rather than inventing a stat for itself.
- New ground includes a voice on the hydrophone using NEREID's own cadence and asking for a position fix, a clutch of eggs laid in the intake in a spiral that follows the impeller housing, a Meridian drone auditing the hold, a body still perfectly buoyant in an intact suit, a mooring chain under load where nothing was ever moored, a pressure hatch kept clean from the outside, a wreck with her running lights still lit after thirty-five years, a sounder that has stopped finding a floor, and a sweep that comes back in the boat's own format.
- Recovering the body silences NEREID for two minutes. Alarms still get through; nothing else does.
- Carrying the clutch instead of purging it costs speed for the rest of the dive and then hatches at twenty-two hundred metres, which is what she told you would happen.
- Taking the clean ascent window banks the dive early; refusing it closes that window permanently.
- Rewrote the picker. Situations can now gate on depth, hunt state and NEREID's condition, unseen ones are offered first, and weighting scales with how far past its gate the dive already is — so a deep, loud, unravelling run escalates instead of reshuffling the same deck.
- Added `scripts/deep-swarm-events.mjs`, which runs all eighty-two choices and all forty no-choice branches to catch options referencing helpers that do not exist, and checks gating and picker bias.
- The same script found three older situations carrying only a single line of text; DSV-01's shade, the drowned archive and the LANTERN-3 echo now carry the detail the rest of the catalogue does.

## 2026-08-10 — Deep Swarm: hands-on jobs and maintenance debt

- Added four jobs the existing maintenance minigame could not express, since it already owns keyed sequences: holding a drifting bubble inside a band that keeps narrowing, training an array onto a hidden null with nothing to steer by but return strength, holding two controls at once to purge a flooded lock, and swapping scrubber cartridges against a timer that is the air remaining.
- None of them offer an exit. Walking away is the failure, and each failure is paid in its own currency — a boat that rides bow-down and crabs until it is sorted, an array misalignment that broadcasts position, an open hull, or a third of the reserve gone.
- Added maintenance debt: every system left below par accrues on its own clock, and when it comes due it chooses the job and hands it over unasked. A pilot who only ever shoots gets handed a trim at the worst possible moment, and attending to the boat between fights is the only counterplay.
- Put a single cooldown across every entry point after finding that a close implosion could hand over a job while the previous one was still settling, which reads as the game taking the controls away rather than as pressure.
- Added `scripts/deep-swarm-rig.mjs` covering each grammar to both outcomes, plus debt firing, resolving and re-arming.
- Deliberately did not build a reactor scram: it is the same keyed sequence the maintenance minigame already runs, and would have been a second copy of an existing screen.

## 2026-08-10 — Deep Swarm: mining rework and the first in-dive material sinks

- Ore falls no longer surrender to a single dash. Rock now takes one to three strikes depending on size, wears visible fracture lines as it goes, and pays more the longer it holds out — a reason to work one rock instead of grazing three.
- The seam's shape is now the tell. A single clean vein is sound rock. A vein that forks is already broken through: it comes apart on the first strike, pays half, and lets out whatever had made a home in the fracture.
- Shattering sound rock throws a shock front that damages and scatters anything standing near it, so lining a boulder up with a pack is a legitimate way to fight.
- Below three kilometres some rock is holding back more pressure than it can carry. Cracking one collapses it inward instead of outward, dragging the submarine and nearby creatures toward the failure and opening the hull if it happens close.
- The mining laser now also cuts ore falls — slower, drawing power, broadcasting noise, and paying a third more than a dash. Two honest ways to take the same rock, reusing the existing module rather than inventing a second verb.
- Added the Field Bay: hull patch, thirty-second weapon overcharge, and a ballast dump that buys back silence, spent from mined material during the dive. Until now every material was banked for the Mooring, which made ore a collection rather than a decision.
- Added `scripts/deep-swarm-mining.mjs`, which places and strikes each rock type directly, because ore falls spawn on a random timer and need a dash landed on them.

## 2026-08-10 — Deep Swarm: the dread layer

- Added THE OPEN — once a dive, below 1,500 m, the trench walls recede, the sounder stops returning a floor, spawning stops and the music drops out. After twelve seconds of genuinely empty water one shape passes at the limit of the light, far too large, going the other way. The keel readout shows dashes throughout.
- Added a keel-clearance readout so the void is legible as a number, and a pressure peak that only ever climbs and stays on the glass for the rest of the dive.
- Added silence windows that cut everything to hull noise for twenty to forty seconds; about one in five is the prelude to a contact from every bearing at once, and the rest are nothing at all.
- Added the thing that follows: a single presence per dive that never attacks, matches depth, holds at the edge of the lamp, closes when the boat is loud, and is deliberately kept out of the enemy list so it cannot be shot, hit, or removed.
- Added a sweep that gets answered below 2,000 m in the boat's own pulse format, marked on a bearing at the radar rim because range never resolves.
- Added instruments that lie past MIND sixty: the radar invents contacts drawn exactly like real ones, and sometimes quietly stops drawing one that exists.
- Added a hypoxia layer on failing life support or a failing MIND — the view closes to a tube that breathes, with the pilot's own breathing in the mix.
- Added machinery that predates the expedition and still works: mooring chain under load running out of the dark above and into the dark below, ladders bolted to walls that are no longer there, and pressure hatches whose wheel is on the outside. Roughly one deep wreck in four now has its lights on.
- Bodies persist longer with depth, so the trench keeps a record of the route taken.
- Added `scripts/deep-swarm-dread.mjs`, which forces each beat and asserts its consequence, because every one of them fires on a long random timer and would otherwise go unverified for weeks of playtests.

## 2026-08-10 — Deep Swarm: depth-lag root cause, render perf and opening pacing

- Found the cause of the reported lag past 2,000 m: nothing bounded `g.enemies`, while the spawn interval floors at 0.4 s, fires up to four at a time, and ATTENTION shortens it further — so a loud deep run accumulated contacts faster than the pilot could clear them, and projectile-versus-enemy collision was a full O(projectiles × enemies) scan over every one of them.
- Added a shared spatial hash and routed collision, area-of-effect, arc, chain, overkill, pack-count, aggro and sonar-ring queries through it; the ecology sim had built one of these inline and combat had never used it.
- Added a depth-scaled standing contact quota with an off-screen cull that never removes bosses, aberrants, carriers, hooked, scanned or visible contacts, so an overloaded field drains back to quota without anything winking out on screen.
- Cached the darkness mask's drawing context and its four per-frame radial gradients, cached seeded obstacle geometry into per-obstacle sprites behind a context-parameter refactor of `drawObstacle`, and halved the resolution of the per-frame canvas upload feeding the post-processing shader.
- Measured with a new repeatable soak harness rather than by impression: a forced full field at 4,200 m went from 13 frames per second to a locked 60, with no console errors and no visual difference against the pre-change build.
- Made AUTO-PING standard fit from the first second instead of a level-three card or level-five grant, and rebuilt the freed upgrade slot into a three-card sonar line: wider aperture, longer-persisting returns, and density discrimination that flags wrecks and salvage on the sweep.
- Shortened the first four waves to 32 seconds and added an 18-second cold open — empty water, a pre-flight exchange with NEREID, and one large silhouette that passes and does not care — so the trench has a silence to break.

## 2026-08-10 — DJ audio engine, mixer and psychedelic performance pass

- Replaced coarse `timeupdate` loop seeking with beat-snapped `AudioBufferSourceNode` loops driven by the audio clock, including fractional beat lengths and genuine slip position recovery.
- Added a DJ-specific signed-playhead AudioWorklet so platter gestures reproduce decoded local audio forwards and backwards; guarded asynchronous play/stop intent against browser races.
- Rebuilt the wide composition as deck–mixer–deck, moving trim, HI, MID, LOW, filter and channel levels into readable central strips; stacked the rig before tablet and mobile controls can collide.
- Added eight audible master effects with wet/dry control, a connected pivot–tube–headshell–stylus assembly that lands on the record while playing, shorter hot-cue labels and a touch-accessible clear-cues action.
- Added psychedelic multicolour waveforms, reactive record-label glow, effect-state rings, illuminated meters, target light, quartz state and reduced-motion fallbacks.
- Expanded functional coverage for engine-clock loop wraps, forward and reverse scratch audio, connected tonearm structure, effects and mobile cue clearing; expanded responsive coverage to 1,024 px and verified the production build.

## 2026-08-10 — Direct-drive DJ deck rebuild

- Replaced the generic controller face with a physically grounded, branding-free SL-1200-inspired layout: brushed aluminium plinths, oversized grooved vinyl platters, strobe-dot rims, tonearms, stylus lamps, quartz indicators, 33/45 markers, start/stop keys and vertical pitch faders.
- Connected the visual states to the instrument rather than looping decoration: records spin only during playback, tonearms follow track progress, loaded tracks light the target/quartz lamps, hot cues and transport states illuminate, and dual 12-segment VU ladders read the actual Web Audio deck signals.
- Removed the visible embed warning and its help topic, while retaining the local-file privacy label and complete DJ control tutorial.
- Added reduced-motion fallbacks and browser assertions for loaded/playing/stopped light states, responsive platter size, vertical pitch geometry and live audio meter response.

## 2026-08-10 — Local-first DJ Studio

- Added DJ as Studio's sixth mode with two local-file Web Audio decks, decoded waveforms and BPM analysis, jog/needle seeking, main and eight hot cues, automatic/manual loops, slip, ±16% tempo, pitch preservation and deck sync.
- Routed trim, three-band isolator EQ, bipolar filters, channel levels and an equal-power crossfader into the existing Studio master chain; added local-bus recording and session-only browser library controls.
- Extended only the shared CSP `media-src` directive with `blob:` so browser-created local audio can play in production without relaxing script, connection, frame or upload policy.
- Kept YouTube, YouTube Music and SoundCloud embeds outside the audio bus and explained the licensed-provider boundary in the UI and searchable help instead of presenting a non-compliant fake mixer.
- Added DJ keyboard shortcuts, guided-tour coverage and five detailed help topics covering file privacy, deck workflow, tempo/loops, mixing/recording and streaming limits.
- Built separate desktop and stacked Android compositions, then fixed a landscape deck-squash and mobile library-overlap found by responsive browser testing.
- Extended Studio functional and four-viewport responsive suites to cover all six modes, local WAV decode/BPM/hot-cue/library behaviour, deck width, crossfader width, stacking and library clearance.

## 2026-08-09 — Unified tool navigation and deep Lattice nesting

- Made the edge-anchored desktop workspace automatic for every actual site tool rather than a Programme-only opt-in; all 19 tested routes place the rail at x=24 and content at x=248.
- Kept one identical 342×46 px compact tool picker across all tested phone routes and removed the duplicated Quick start group from the tool hub.
- Changed new Lattice subgrids from 2×2 to TreeSheets-style 1×1 cells and fixed zoom paths for cells nested below the current display root.
- Added `Ctrl+Enter` child creation, repeated arbitrary-depth nesting, `Alt+Enter` sibling creation, matching touch controls and updated help text.
- Expanded browser coverage for shared desktop/mobile navigation geometry, removal of Quick start, three-level keyboard nesting and sibling editing; verified type checks, the production build, all site tools and Programme responsiveness.

## 2026-08-09 — Programme desktop workspace

- Replaced the centred Programme breakout calculation with an explicit wide-workspace layout mode while preserving readable-width site chrome and prose.
- Anchored the searchable tools navigation 24 px from the left viewport edge and expanded the editor to fill the remaining desktop width; at 1,440 px it now spans 1,168 px instead of 1,024 px.
- Kept the compact mobile picker and full-width Android landscape editor unchanged.
- Strengthened the responsive regression to assert the rail's viewport position and complete use of the available workspace; verified Programme, all site-tool routes, type checks and the production build.

## 2026-08-09 — Studio Lysergic workflow overhaul

- Replaced the restrained flat-DAW finish with a graphite, acid, violet and pink performance identity: reactive pads and sequencer states, spectral Signal Garden, audio-reactive signal organism and animated clip activity.
- Rebuilt phone and short-landscape mode composition around usable instrument dimensions: horizontally scrolling drum steps, separated 4×4 pads, readable mixer strips and a visible CLIPS scene range.
- Made first use immediately playable with the `MIDNIGHT ACID` demo and a non-blocking hint; retained the full tutorial as an explicit action and corrected its stacking and small-screen fit.
- Added in-place blank/demo/project/song replacement, preserved navigation context and made project replacement undoable instead of reloading the application.
- Persisted mixer levels, master level, power, mute and solo with the project; synchronised the header master control and mixer control through one state model.
- Added visible and accessible accent/slide controls, named piano keys and drum cells, project shortcuts, delayed tooltips and improved CLIPS position feedback.
- Expanded Studio browser regression coverage for first-run content, mixer persistence, undoable project replacement, mobile control dimensions, scene visibility and tutorial stacking across desktop, laptop, Android portrait and Android landscape.

## 2026-07-26 — Deep Swarm colour and Electric Field hotfix

- Prevented dynamic effects with missing colour metadata from crashing the renderer while converting a hex colour to alpha.
- Fixed Electric Field damage being multiplied by a single frame interval despite firing only once per half-second cooldown; it now applies the intended three damage per pulse at level one.
- Added production-browser regressions for malformed dynamic colours and measurable Electric Field damage, plus Android portrait/landscape canvas, overflow, repair-blueprint and console coverage.

## 2026-07-26 — Deep Swarm bathysphere and dive pacing

- Fixed the reported flight-computer fault by initialising deployable-weapon state in every run and defensively recovering old or malformed sessions before a weapon fires.
- Rebuilt the repair artwork around a large spherical pressure vessel with a viewport, ballast, batteries, life support, propulsion, sonar and manipulator mechanisms; aligned interactive damage nodes with those assemblies.
- Added a distinct animated scientific plate and anatomical callouts for each of the six keystone species in the xenobiology PDA.
- Reduced ordinary sealed-wreck frequency, limited Power Junction scrambles to two or three moves and reserved guaranteed junctions for selected authored story sites.
- Queued routine NEREID dialogue at eight-second intervals while preserving urgent warnings.
- Added a depth-driven lo-fi, trip-hop, hip-hop, electronic, dubstep, techno, drum-and-bass and jungle arc using genre-specific generated rhythm layers over the existing licensed tonal tracks; documented the reviewed Pixabay shortlist without importing unverified audio.
- Extended production-browser coverage for deployable-state recovery, junction difficulty, NEREID pacing and the hadal music stage; verified the system and PDA artwork at 1,280 × 800.
- Bumped the scoped offline cache so installed copies receive the stabilised build.

## 2026-07-26 — Deep Swarm expedition campaign

- Added a five-act, five-sector expedition spine built around authored physical discovery sites, persistent survey evidence and a biosphere that changes under repeated extraction and disturbance.
- Replaced the old Codex route with a unified field PDA covering expedition progress, four-tier scientific records for six keystone species, surveyed geology, fabrication, playable archive transcripts and the NEREID-II’s installed configuration.
- Added three fabricated components, a research- and geology-gated mining laser, sonar-surveyed deposits and held-interaction extraction with battery, noise, resource and ecological consequences.
- Made installed upgrades visible on the playable submarine and in its blueprint from one canonical assembly manifest.
- Added a Blender socket/action contract plus a validator-export script for future animated GLB assemblies.
- Extended the production-browser suite through PDA state, component fabrication and mining extraction; retained passing coverage for all depth boundaries, random system incidents, render-fault recovery, cargo and Module Bay behaviour.
- Bumped the scoped offline cache so installed copies receive the campaign build.

## 2026-07-26 — Deep Swarm render-fault recovery

- Reset the Canvas 2D drawing state after an animation-loop fault so a leaked porthole clip or transform cannot hide the diagnostic screen behind a black frozen viewport.
- Made the fault screen fit Android landscape and changed its primary action from discarding the run to clearing transient event state and resuming the dive.
- Added a browser regression that deliberately throws while a viewport clip is active, verifies the full canvas recovers, then resumes the same dive.
- Bumped the scoped offline cache so installed copies receive the recovery immediately.

## 2026-07-26 — Deep Swarm Systems control hotfix

- Removed the conflicting `S` Systems binding; holding `S` now remains normal downward movement and cannot interrupt a dive.
- Restricted the Systems blueprint to explicit hull, reactor, ballast and life-support fault events; hard impacts can damage systems but no longer open repair UI.
- Replaced the flat diagnostic list with an interactive pseudo-3D NEREID-II blueprint: layered wireframe hull, cutaway rings, system leaders, condition cards and a pulsing fault hotspot.
- Extended browser coverage to hold `S` during live play and trigger a controlled random incident; the complete local suite and production build pass with a clean console.

## 2026-07-26 — Deep Swarm systems-and-horror overhaul

- Added deterministic run diagnostics, a recoverable flight-computer fault screen, rolling local traces and explicit impact, power, crush-depth and creature loss causes.
- Verified every depth boundary from 0–6,000 m, including the reported 1,999→2,000 m transition, in headless Chrome with a clean console.
- Rebuilt the Module Bay feedback, responsive Mooring spacing and Power Junction teaching; made ordinary rubble depth-lock while pursued and shatter under dash.
- Added six degradable submersible systems, HUD status, inspection and circuit, breach, valve and signal repair interactions.
- Replaced the flat 50-item inventory with an 8×6 shaped cargo hold supporting selection, movement, rotation and exact jettisoning; all loot paths now enforce physical capacity.
- Routed ordinary incidents through five event-specific interaction grammars while preserving existing bespoke breach and junction minigames.
- Added six authored biome pockets, instrument-driven false-contact and blackout horror beats, five functional utility weapons and four system-focused upgrades.
- Added `npm run test:deep-swarm`, bumped the scoped offline cache and verified the production build.

## 2026-07-23 — Credential containment, Astro 7 security and Programme rail clearance

- Revoked the historical GitHub personal access token and confirmed the historical ElevenLabs key was already inactive; both now return HTTP 401.
- Scanned 19,960 profile files for credential patterns with no findings. The vault privacy audit passed its `_private/`, Git ignore, tracked-file, hook, repository-visibility and filesystem checks; the canonical credential file remains restricted to the user, Administrators and SYSTEM.
- Upgraded Astro 6 to Astro 7 and `astro-og-canvas` to its compatible release, restored the global type gate and reduced `npm audit` from nine findings to zero.
- Excluded independently built static game snapshots from the Astro source scan, added Playwright as an explicit development dependency and resolved migration and latent type/runtime faults exposed by the stricter check.
- Kept the Programme Builder clear of the desktop tools rail: at 1,440 px the rail ends at 384 px and the 1,024 px editor begins at 400 px. Android landscape still uses 812 px of an 844 px viewport without document overflow.
- Verified the production build, Programme responsive suite, Studio responsive suite and Studio functional suite with clean browser consoles.

## 2026-07-21 — Programme landscape and Studio density

- Broke the Programme Builder editor out of the 38 rem prose column while preserving fullscreen and print layouts; Android landscape now uses 812 px of an 844 px viewport without document overflow.
- Expanded Studio's 4×4 performance pads to use the available desktop/laptop height.
- Repacked MIX into one unwrapped ten-channel bank with compact export and device panels alongside it.
- Added Programme landscape coverage and strengthened Studio responsive checks for workspace use, compact panels and channel wrapping.
- Verified Programme landscape, Studio responsive and Studio functional browser suites with clean consoles. `astro check` remains blocked by pre-existing `astro.config.mjs` typing errors and then exhausts the default Node heap while scanning the generated Carromancy bundle.

## 2026-07-19 — Studio visual redesign

- Replaced the retained retro VishAmp chassis with a materially different modern DAW workspace inspired by Ableton and Bitwig rather than merely reskinning the existing controls.
- Added a vertical desktop mode rail, unified flat transport, high-density grid canvas, clearer active/inactive hierarchy and track-coloured clip/arrangement surfaces.
- Rebuilt the phone frame around a compact project/status header, horizontally scrollable transport and persistent bottom mode navigation; retained a vertical rail in short landscape view.
- Rebranded the application shell as `VISHVADDI / STUDIO` and moved the primary palette to graphite with a high-contrast lime action colour.
- Verified the production build and responsive browser suite at desktop, laptop, phone and landscape sizes with clean consoles and no document overflow.

## 2026-07-18 — Studio workstation parity rebuild

- Reworked `/studio/` into an immersive full-viewport application with compact and comfortable densities, sticky workstation controls and responsive phone/landscape navigation.
- Expanded sequencing to 4–32 steps with straight/triplet divisions, three independent synth lanes, note accent/slide and multi-lane playback/export.
- Added Web MIDI input, searchable factory/user synth patches, factory/user drum kits and factory/user songs, with JSON import/export for each library.
- Added pattern-chain arrangement editing, block repeats/reordering and automation ramps for synth cutoff/volume and master volume/reverb.
- Added Morph/Terrain performance modes, scale-aware touch/WASD Terrain play, glitch effects, random/clear tools and separate drum/pad/synth stem export.
- Updated project persistence/migration, tutorial/help content and immersive site layout integration.
- Verified the production Astro build, core Studio browser E2E and responsive browser E2E at 1440×900, 1280×720, 390×844 and 844×390 with clean consoles and touch targets at least 44 px.

## 2026-07-16 — Carromancy presentation and balance upgrade

- Replaced score-only wins with dual Power-and-clearance goals: 5 coins for rivals, 7 for champions and all 9 plus a settled Queen for Guardians.
- Replaced finite total shots with a miss-life economy. Own-colour pots retain the table; misses, fouls and opponent-only pots consume a life.
- Added opponent-coin respotting, foul debt respotting and Queen exposure/cover/respotted states.
- Reduced Single Arrow, Kohinoor and permanent Bank/Combo scaling; removed the unused-shot reward and recalibrated targets around longer physical matches.
- Rebuilt the left rail around a large centred rival portrait, name, title, intent and quote; moved scoring forecast and Last Shot information into the right rail.
- Added cached, reduced-motion-safe venue shadows including canopy, palm, reed, cloth, cloud, temple, rooftop and stepwell silhouettes.
- Expanded telemetry and browser tests for clearance quotas, Guardian Queen gates, match duration, shadow caches and all responsive viewports.
- Rebuilt scoring around one visible Power × Mult equation and removed Boost/Resonance vocabulary from the active game.
- Focused the build system on 24 active Charms and five core Ragas, with left-to-right Charm order determining multiplicative resolution.
- Replaced continuous spin with readable left/centre/right choices that physically curve the first cushion rebound and reward deliberate bank shots.
- Added two-map route choices, three optional one-shot Shrine trials and Legacy unlock progression without permanent power inflation.
- Removed the obsolete Powder Board and boss-vow waits so progression moves directly through Bazaar, route and Shrine decisions.
- Increased target pressure, reduced the default shot allowance and tightened rewards, interest and unused-shot bonuses.
- Expanded local telemetry with spin use and shot-type frequency for evidence-based balance work.
- Updated the embedded `/games/carromancy/` production snapshot from the standalone game repository.
- Added the one-screen desktop layout, readable venue and Charm information, scalable UI text and a rustic courtyard presentation.
- Shipped upgraded board, coin and shadow rendering plus stronger default difficulty and local encounter telemetry.
- Changed aiming to a deliberate two-step interaction: drag/release locks the line, while Strike or Space fires it.
- Restored the venue name to the board, moved the venue rule into the match HUD, added surface wear and fixed rival quote clipping.
- Returned the venue label to printed timber ink, split the placement guide around the striker and cached the wood texture to reduce strike-time rendering work.
- Removed hidden continuous Charm forces and the unclear Resonance multiplier; centred the venue name as translucent printed ink.
- Verified the standalone production build and its 12-encounter desktop/mobile/landscape browser campaign before site integration.

## 2026-07-15 — Carromancy site integration

- Added Carromancy to the public Games index.
- Embedded its path-portable production build at `/games/carromancy/`.
- Excluded the large game bundle from the global service-worker precache so it loads on demand.

## 2026-07-11 — Big 2 mode split and roguelike foundation

- Added Standard, Roguelike and Daily mode selection to Big 2.
- Restored Standard as the default simple single-deal experience.
- Kept Roguelike as an opt-in development surface with targets, wagers, Charms, Mastery, Markets and boss rules.
- Added Daily run seeding for repeatable roguelike deals.
- Added a feedback packet panel with current game state, hand, pile, mode, seed, run state and browser details.
- Added the minimum viable project memory spine: `PROJECT_STATE.md`, `RUN_LOG.md`, `DECISIONS/` protocol and `AGENTS.md` pointer.
## 2026-09-06 — Radio, PDF and preparedness feature package

- Added filter-aware radio shuffle, local favourites and a favourites directory filter.
- Added PDF overlay/difference comparison, flattened comparison export, construction stamp presets and export preflight.
- Reframed all Site Tools cards around problem, outcome and device-local privacy.
- Added five task-based readiness loadouts and a new eight-knot guide using original animated SVG paths.
- Added focused browser coverage for the new radio, gear, knots, site-hub and PDF workflows.
- Verified `npm run check` (0 errors), `npm run build` and `node scripts/feature-upgrades-e2e.mjs` with a clean browser console.

## 2026-09-07 — Deployed: /audio programme (`caba62c`, version `7de0770c`) and Round 2 (`bca9e2b`, version `ce933bbe`)

- `audio-hub` fast-forwarded onto master; Codex's Round 2 committed as `bca9e2b` and deployed second. Both commits pushed before deploy.
- Live verification: feature harness 15/15, audio-tools 72/72, studio 102/102 against https://vishvaddi.com; every /audio route, the studio, reader, feeds, radio mini player, knots and voice pages return 200.
- Harness fix: `scripts/serve-built-site.mjs` now serves `.mjs` as JavaScript (plus `.wasm`, `.webmanifest`, `.mp3`), so the PDF comparison check in `feature-upgrades-e2e` passes in `dist` mode instead of waiting on a module worker the static server had served as an octet stream. It always passed live.

## 2026-09-07 — Round 2 local-first tools

- Added Reader read-aloud with sentence follow text, rate and saved on-device progress.
- Added feed subscription JSON import/export, source enablement, local read history, unread filtering, daily-summary speech and sequential headline speech.
- Added a persistent radio mini player with Media Session controls so audio can continue while the main site navigates.
- Replaced the knot SVG presentation with 24 slow step animations rendered from eight editable Blender source files; added due-review recall practice stored locally.
- Added guided local photo capture, coverage prompts, photo notes and manifest export to Voice Notes without claiming photogrammetric accuracy.
- Kept TV/audio synchronisation parked because lawful synchronisation sources have not been established.
- Verified `npm run check` (0 errors), `npm run build`, the 228-test QuoteTools suite and the expanded feature browser harness with a clean console.

## 2026-09-07 — Knot clips rebuilt in Blender; release gate script

- Replaced the three-second looping WebP knot animations with per-step MP4 clips (720×480, 24 fps, 8 s: 1 s pause, 5 s eased reveal, 2 s hold) rendered by `scripts/generate-knot-videos.py` from `scripts/knot-models.py`, where each knot is one continuous rope path with explicit depth at every crossing. The script audits rope/rope, rope/second-rope and rope/anchor clearance and refuses to render an intersecting model; all eight pass.
- The knot stage is now a `<video>` with poster, play/pause, a scrub slider, three speeds (extra slow, slow, practice) and a status line; clips start paused, pause when the tab hides, and the poster shows the completed stage for reduced-motion viewers. Corrected the Adjustable Grip Hitch step 3 to wrap both ropes (Animated Knots reference) and softened the Bowline job/caution copy.
- `scripts/encode-knot-animations.py` rewritten for the new pipeline (frames → h264 MP4 + WebP poster per step, `--knot`, `--keep-frames`); the 24 clips total about 0.8 MB, posters 0.13 MB. MP4/WebP are not precached by the service worker.
- Added `npm run release:check` (`scripts/release-check.mjs` + unit test): runs the gate test, `astro check`, build, then the feature, audio and studio harnesses in `dist` mode, stopping at the first non-zero exit — no pipes masking exit codes. `feature-upgrades-e2e.mjs dist` now serves the built site itself.
- Verified: check 0 errors; build; feature harness 15/15 (knot checks green); audio 72/72 and studio 102/102 on a standalone re-run after the gate's first pass tripped on the timing-sensitive tap-tempo check under load.
- Hand-over note: Codex built most of this and lost its session twice to `os error 10053` while uploading screenshot-heavy tool results; Claude finished the encoder, render, gate run and docs. Cause is the laptop's upload path (~10 KB/s at the time), not Codex — tracked in the vault.
- Bowline geometry reworked after visual review: the collar now passes behind the standing part once and the working end returns down through the small loop beside its up-pass, instead of a full wrap that re-entered from the right. Audit clear; bowline re-rendered and re-encoded.

## 2026-09-08 — Grouped "More" menu; Music trio cross-linked

- `Base.astro`'s More dropdown is now four groups with small uppercase labels: Music (Studio, Audio tools, Radio), Read (Notes, Reader, Feeds), Logs (Listening, TV, Movies, Books), then Games and About. Two columns from 600px, one column on phones; same `<details>` element and `chrome.js` close behaviour. The `/music` link is labelled "Listening" so the group heading and the listening log do not both read "Music".
- `/audio` and `/radio` carry an "Also in Music" strip so the three sound pages are one tap apart; `/studio` is immersive (no header) and was left alone.
- Homepage: Studio, Audio tools and Radio cards sit together in the same order as the menu; TV added to the More links; Music relabelled Listening.
- Not done, by decision: Work, Now and Blog stay out of the header menu (reachable from the homepage and About).

## 2026-09-08 — Knots: technique references, SVG cleanup, scrub fixes (Codex, gated by Claude)

- Each knot card links its Animated Knots tying demonstration; the unused inline SVG path strings are gone so `steps` are plain strings on both sides of the JSON hand-off; page description no longer claims offline capability (clips are not precached).
- `prepping-knots.js`: scrubbing before metadata loads now queues the seek and applies it on `loadedmetadata`; play() `AbortError` is ignored; pause shows a resume prompt; the "Test me" scroll honours reduced motion.
- Codex paused before testing; Claude ran `npm run release:check` (189/189, 0 type errors) and committed. Not deployed.

## 2026-09-10 — ElevenLabs narration for Reader and Feeds via a Worker proxy

- New `GET /api/tts?text=…` in `worker/index.ts`: key held as the `ELEVENLABS_API_KEY` Worker secret; voice resolved by name (`TTS_VOICE_NAME`, default Charlie) against the premade set and cached a day; model `eleven_flash_v2_5`, 64 kbps MP3; 600-char cap per request; Referer must be same-origin; sits behind the existing per-IP limiter.
- Audio cached at the edge by hash of model+voice+text for 30 days, so public-domain pages and the daily summary are paid for once. Monthly character budget (`TTS_MONTHLY_CHARS`, 150k) accounted in D1 `tts_usage` (migration `0002`); the route fails closed to 503 when the key, the table or the budget is missing.
- `public/scripts/site-voice.js` is the shared narrator: tries the route, and on any non-audio response falls back to `speechSynthesis` for the rest of the session. Reader Listen and Feeds speech now call it; the rate slider changes playback rate live on the audio path. Attribution + disclosure line beside both sets of controls.
- Gate 191/191 incl. two new harness checks; Worker type-checks; local `wrangler dev` without a key returns `{"error":"voice unavailable"}` 503 and the pages fall back.
- To go live: `npx wrangler secret put ELEVENLABS_API_KEY` (Vish), `npx wrangler d1 migrations apply deep-swarm-saves --remote`, then the usual build + deploy.

## 2026-09-10 — Reader: Kindle-style phone layout

- Phones (≤900 px wide or ≤520 px tall) open a book straight into the immersive layout: the page owns the whole viewport (`100svh`, safe-area padding) and the controls overlay it instead of stacking above and below, so showing or hiding them never repaginates. Controls are hidden by default once a book opens; a one-time pill says "Tap the middle for controls · edges to turn".
- Touch: left third = previous page, right third = next, centre = toggle controls, horizontal swipe = page turn; any page turn hides the controls. Mouse clicks are ignored so desktop text selection for notes still works. Keyboard gains PageUp/PageDown/Space.
- Landscape phones keep the measure at ~42rem instead of one long line; Download and the header font picker are hidden on phones (both live in settings). A 3 px progress bar sits at the bottom edge while the controls are hidden.
- Pagination now measures with the panel's real computed padding, so the tighter phone margins are used rather than wasted.
- `scripts/reader-phone-shots.mjs` opens a stubbed book at 390×844 and 844×390 (touch, 2×) and logs immersive state, page counts and overflow before saving screenshots — run against `serve-built-site` (default) or `SHOT_BASE=` a `wrangler dev`. Measured: portrait panel 844/844, overflow 0; landscape 390/390, overflow 0, repaginated 128 → 191 pages.


## 2026-09-14 ? Six-digit private-site PIN gate (not deployed)

- User chose a six-digit PIN instead of Cloudflare Access email login. `worker/auth.ts` gates the full Worker, including APIs, static assets and alternate hostnames; `assets.run_worker_first` prevents static-file bypass. Missing secrets or unavailable limiter returns 503.
- `SITE_PIN` must be exactly six ASCII digits; `SESSION_SECRET` must be a randomly generated secret of at least 32 characters. Both are Cloudflare Worker secrets, never Wrangler vars or tracked values. Neither has been configured for production. Configure securely via the dashboard or interactive `npx.cmd wrangler secret put SITE_PIN` and `npx.cmd wrangler secret put SESSION_SECRET` during the authorised release; never paste real values into chat or command arguments. Any local credential copy belongs only in the canonical secondbrain config.
- HMAC-verified `__Host-site-session` cookie: HttpOnly, Secure, SameSite=Strict, seven days. Changing either secret invalidates existing sessions. Same-origin form POST for login/logout; bounded request body. Lock site is in More and the footer; immersive pages can reach `/logout`.
- New `PinAttempts` SQLite Durable Object migration v2 uses a single transactional rolling bucket: 5 attempts per IP per 15 minutes, 20 total per hour, including successful logins. It survives restarts and limits distributed guesses; a deliberate flood can temporarily prevent login. IPs are HMAC-pseudonymised.
- All outgoing content is private/no-store and noindex. `public/sw.js` is the only public asset exception, needed to retire old Workbox/book/catalog caches. Removed precache generation and new registrations; existing registrations update and unregister. Saved tool data is untouched. Already downloaded copies cannot be retracted, and old clients must reconnect for cache retirement.
- Validation: 10 auth tests (forgery, expiry, secret rotation, direct routes, fail-closed errors, concurrent/persisted/global limits, logout, cache retirement); full `npm run release:check` passed; explicit Worker tsc passed. Local Wrangler HTTPS smoke with dummy credentials passed actual Durable Object throttling, anonymous page/API/asset blocking, authenticated assets, cache headers, logout and the retirement script.
- `npm audit --omit=dev`: 5 pre-existing advisories (Astro critical; js-yaml, sharp, smol-toml, svgo high); no dependencies changed. Browser visual verification unavailable in this session.
- Production unchanged. Release still requires explicit deploy authorisation, secret setup, a build/deploy from the clean pushed commit and live anonymous plus owner-login checks. The original untracked Lattice brief and Python cache were preserved.


## 2026-09-14 - PIN gate deployed

- User explicitly requested deployment. Built and reran all 10 auth tests in a clean detached worktree of pushed commit `db2ed45`; deployed Cloudflare version `27e4126b-5a73-409d-a2ae-2273c5043f62`. Deployment checkout remains clean.
- Owner chose the PIN in a local masked-entry window. The local PIN and generated random session key live only in the canonical credential store; both were sent through stdin to Worker secrets, without appearing in chat or tracked files.
- Live verification passed anonymous page/API/asset denial, browser redirect to `/login`, public cache-retirement script, owner login, authenticated homepage/site/studio/script access, private no-store headers and logout. Anonymous `www` and `workers.dev` access also returned 401. Cloudflare rejected Python's default user agent with 403; the smoke passed using a browser-style user agent.
- Existing main-checkout untracked Lattice brief and Python cache preserved. Five existing dependency advisories remain separate work. This entry records the release without changing the deployed application code.


## 2026-09-14 - Fix native PIN form Origin rejection

The auth page used `Referrer-Policy: no-referrer`, which makes Chromium send `Origin: null` for native form POSTs. The initial HTTP smoke supplied Origin manually and missed the failure. Changed the auth page policy to `same-origin`; the strict login/logout origin checks remain unchanged. A real headless Chrome regression reproduces the original 403 and now passes desktop/mobile native login and logout; null, missing and cross-site origins remain rejected. All 11 authentication tests and Worker TypeScript pass. PIN and session secrets unchanged.


## 2026-09-14 - Life tools batch (Kitchen, Money, Training, albums, narration) — built, not deployed

- Source: two Reddit threads Vish shared (r/ClaudeAI "Unique ideas for Claude"; r/vibecoding "using your vibecoded project long-term") plus his ask for a recipe database, meal planner and finance/investment tracker. Built in one session: foundation by Claude in the main checkout, Kitchen and Money by two parallel agents in git worktrees (node_modules junctioned), Training/albums/narration by Claude; merged with `--no-ff`.
- Foundation: `store.ts` + `/api/store/<key>` (D1 `site_store`, migration `0003_site_store.sql`, 2 MB cap, same-origin, 409 on stale revision, 404 for bad keys, 503 without D1) with `scripts/store-api.test.mjs`. "Life" group (Kitchen, Money, Training) in `Base.astro`; homepage cards.
- Decision: sync is opt-in per tool, default off, so finance data stays on-device unless chosen. Alternative (D1 by default) rejected on privacy grounds.
- Kitchen and Money are documented in their agents' commits (`ecb3276`, `3e288ad`). Money uses `prompt()` to name a CSV preset — swap for an inline field if unwanted. Kitchen's plan and shopping ticks share the recipe document (one sync toggle); split if ticks should stay per-device.
- Narration: `site-voice.js` gained `segment()`, `normalise()` and timed gaps (rate-scaled); Reader speaks paragraph-structured page text; Feeds items get paragraph gaps. Normalising changes the `/api/tts` cache key, so previously cached audio re-generates once.
- Gate: `astro check` 0/0; Worker tsc 0; unit 46 + 3; e2e feature 18, life 21, money 21, kitchen 28, audio 72, studio 102 — all exit 0, run one at a time (full `release:check` in one go risks the OOM seen 10/09). `__pycache__/` now gitignored.
- Pre-existing failure: `auth.test.mjs` browser-origin test fails here identically on `04d36f3` (before any change) — real example.com served after the fulfilled 303. Left for follow-up; not caused by this batch.
- To go live: apply the D1 migration remotely, `npm run build && npx wrangler deploy` from the pushed commit, then check `/kitchen/`, `/kitchen/plan/`, `/money/`, `/training/`, `/music/`, `/reader/`, `/api/store/kitchen` (expect 404 JSON when empty) and a sync round-trip from two devices.


## 2026-09-14 - Auth browser test fixed; Money CSV preset is an inline field

- Root cause of the failing `auth.test.mjs` browser-origin test: Playwright 1.61 + Chrome 152 follow a *fulfilled* 3xx on the real network, so the redirected `GET /` never reached `context.route` and the page showed the real example.com. Reproduced with a 10-line probe independent of the Worker. The test now replays Worker redirects as a scripted `location.replace()` navigation (Set-Cookie still applies) and asserts the Worker's own 303 status. 11/11 auth tests pass; Worker unchanged.
- `/money/` CSV import names its layout preset in a "Remember this layout as" field instead of a `prompt()` dialog. Money e2e 21/21.



## 2026-09-14 - Life tools batch DEPLOYED (version 4cde9f87-a88c-4e2e-9adc-ff92c7661c1d)

- Vish authorised deployment. `0003_site_store.sql` applied to the remote D1 (`wrangler d1 migrations apply deep-swarm-saves --remote`, 2 commands). Built in a clean detached worktree of pushed commit `91a1690` (`tmp/vishvaddi-deploy-91a1690`, 66 pages) and deployed from there; worktree clean.
- Anonymous live checks: `/`, `/kitchen/`, `/kitchen/plan/`, `/money/`, `/training/`, `/music/`, `/reader/`, `/api/store/kitchen` all 401; document requests redirect to `/login`; `/sw.js` 200. Owner-session checks (pages render, `/api/store/<key>` 404 JSON when empty, two-device sync round-trip) are owed — the Chrome extension was not connected and sessions do not read the PIN.
- Paywall decisions recorded with Vish: hybrid public/private gate = yes; gate at export, not "3 free uses"; an experiment under the 4 h/week cap with no date; deploy first. Plan lives in the vault project note.


## 2026-09-14 - Pro (paywall experiment) built, merged, gated — NOT deployed

- Contract in `docs/PRO_PLAN.md` (hybrid gate, export-gated Pro, licence keys, Stripe Checkout + webhook). Worker side (`worker/pro.ts`, allowlist in `auth.ts`, Pro namespace for `/api/store/`, `migrations/0004_pro.sql`) and page side (`src/scripts/site/pro.ts`, `/pro`, `/terms`, privacy paragraph, `[data-private]` nav, gating in PDF / Programme / Cut List / Sheet / Lattice / Records / Rate / Charge-out / Studio MP3+stems / Audio prep batch / Lo-fi MP3) built by two Sonnet agents in worktrees and merged `--no-ff`.
- Deviations accepted: Checkout carries `metadata[plan]`; `lattice-view.ts` (shared with vvDeck) gets an optional `adapter.requirePro` hook instead of an import; `calc.ts` `wireActions` gained an optional `gatePrint` used only by charge-rate; `auth.test.mjs` split into private-vs-public tests and its header shim now forwards repeated `Set-Cookie` headers.
- Gate: unit 67/67 (auth 12, pro-api 9, store 4, kitchen 9, JSON-LD 7, money 14, training 6, albums 3, voice 3); `astro check` 0/0; Worker tsc 0; e2e pro 9, feature 18, life 21, money 21, kitchen 28, audio 72, studio 102 — all exit 0, run one at a time. `release:check` includes pro-api and pro-e2e.
- Stripe sandbox state (checked via the browser): product `vishvaddi.com Pro` exists but its two prices are A$39 **per month** and A$5 **per week** — wrong intervals, must be archived and recreated as yearly/monthly; no webhook endpoint yet. Test secret key was pasted into a chat by Vish — to be rolled before use.
- To go live: `wrangler d1 migrations apply deep-swarm-saves --remote` (0004), price ids into `wrangler.jsonc` vars, secrets `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`, build + deploy from the pushed commit, then: anonymous `/site/` 200 and `/kitchen/` 401; `/pro` shows both plans; a test-card checkout issues a key and `/api/pro/status` reports `pro:true`; webhook deliveries 200 in the Stripe dashboard.


## 2026-09-14 - Pro DEPLOYED (versions 55298736 → c695b680), Stripe sandbox wired

- Stripe sandbox set up through Vish's Chrome: the two mis-configured prices (A$39/month, A$5/week) deleted; new A$39/**year** `price_1UFVis1069bHoZmxzK1fLzGN` and A$5/**month** `price_1UFVlC1069bHoZmxr8aUEwl2` (in `wrangler.jsonc`); webhook destination `vishvaddi-pro` → `/api/pro/webhook` with the four events. Vish rolled the leaked test key and set `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` himself (`wrangler secret list` confirms both). Migration `0004_pro.sql` applied remotely.
- Fixes on the way out: `privateResponse` (noindex + no-store) now applies only to gate responses and private routes — anonymous public routes keep the asset's own headers (`publicResponse`); sitemap filtered to `/site`, `/audio`, `/studio`, `/pro`, `/terms`, `/privacy`; `/terms`, `/privacy` and `/sitemap*` added to the allowlist after the first live check found them 401.
- Built in clean detached worktrees of `94ba631` then `cff54ac`; deployed `c695b680-6baa-40d8-8fdf-a1d568200504`. Live: `/site/`, `/site/pdf/`, `/audio/`, `/studio/`, `/pro/`, `/terms/`, `/privacy/`, sitemap 200 without noindex; `/`, `/kitchen/`, `/money/`, `/reader/`, `/api/store/*`, `/api/tts` 401 with noindex/no-store; `/api/pro/status` → `configured:true`; `POST /api/pro/checkout {plan:"year"}` returns a real `checkout.stripe.com` URL; bad restore key 401; bad webhook signature 400.
- Owed: a test-card purchase by Vish (4242…) to prove key issue → `pro:true` → webhook deliveries 200; Stripe live-mode activation when the experiment earns it.


## 2026-09-14 - PIN wall removed; site public again (version e2bd4a05)

- Vish: "remove pin to enter the site". `SITE_LOCKED` env var (unset = public) decides whether `pinGate` denies; unlocked, every route is served publicly and indexably, the sitemap lists every page again, nav/homepage lose their private markers (only "Lock site" stays owner-only). The PIN remains the **owner login**: `/login` issues the session that unlocks owner sync under `/api/store/` and keeps owner responses `no-store`. Missing PIN secrets no longer 503 the site — only `/login`/`/logout`.
- Tests: auth/pro suites pin `SITE_LOCKED: '1'` so the wall's guarantees are still asserted; a new test covers the unlocked mode. 26 Worker tests, `astro check` 0, pro 9/9 (owner-marker check now targets the footer Lock-site link), feature 18/18, life 21/21.
- Deployed `f2c0841` → `e2bd4a05-8cf6-4931-950e-6e3fdfd880be`. Live: `/`, `/kitchen/`, `/money/`, `/reader/`, `/notes/` 200 with no `X-Robots-Tag`; `/api/store/x` 401; `/login` 200; `/api/tts` 503 (no ElevenLabs key set — browser voice fallback).
- Observation: clicking "Lock site" and the yearly checkout button through the Chrome extension did not fire their handlers, while a fetch POST to `/logout` and to `/api/pro/checkout` worked — likely extension click timing, but worth a real-browser check of the `/pro` buttons.


## 2026-09-15 - Free tier = 1 export/30 days, session nudge, funnel counters; analytics already on

- Vish: keep A$39/A$5 for now; tighten free to 1 export + nudge; analytics yes; Money wave 2 parked. `FREE_USES=1`; `/api/pro/use` and status return `freeLimit` so copy derives from it. `chrome.js` shows a dismissible bar on the 3rd distinct tool page for non-owner/non-Pro sessions. `metrics` table (`0007`), `POST /api/metric` (whitelisted events, same-origin, 204, swallow errors), owner-only `GET /api/metric?days=30`; `pay_success`/`restore_ok` counted server-side; `upsell_shown`, `checkout_click`, `waitlist_signup`, `nudge_*`, `tool_view` from the client.
- Cloudflare Web Analytics for vishvaddi.com already existed (created ~April 2026, automatic edge setup) and is collecting — no beacon or CSP change needed; the "site stays quiet" ruling had been overtaken months ago without anyone noticing.
- Gate: unit 59 (auth/pro/store/money/market) + earlier suites unchanged; check 0; Worker tsc 0; e2e pro 22, seo 146, money 31, feature 18, life 21, kitchen 28. Migration `0007` applied.


## 2026-09-15 - Success page lost the race with the webhook; fixed

- Vish's sandbox purchase (A$39/yr, test card) hit "Already issued" with no key: Stripe's `checkout.session.completed` webhook created the licence 231 ms before the browser reached `/pay/success`, and the page's "existing row" branch showed a message promising an email that is never sent. The Pro cookie was set, so the browser was unlocked; `pay_success` was not counted by either path.
- Fix: `pro_licences.key_shown_at` (migration `0008`, applied). On an existing row with no `key_shown_at`, the success page reads `metadata.licence_key` from the Stripe customer (the webhook writes it there), verifies its hash matches, shows it once and stamps the row; later visits say the key was shown once and point to Restore or email recovery. The webhook path now counts `pay_success`; the success page counts it only when it minted the key itself. Test: webhook-first race (key shown once, counted once, second visit no key). Worker tests 32/32, pro e2e green.


## 2026-09-15 - /pro: Money Pro paragraph removed

- Vish: "remove the paragraph about money pro in the pro section". The paragraph also claimed Money Pro hadn't landed (it had). Section is now "Updates" with the same email form ("Keep me posted", waitlist source `updates`). pro 22/22, seo 146/146.


## 2026-09-16 - Pre-live hygiene: dependency advisories, legal copy, harness stubs

- Vish: "fix what needs to be fixed and lets go live". `npm audit fix` (no `--force`, lockfile only) cleared all 5 production advisories (astro critical RCE/auth-bypass, sharp, svgo, smol-toml, js-yaml — all build-time) → 0 vulnerabilities.
- `/privacy` now matches what ships: Pro sync stores synced tool data on Cloudflare against the licence hash (off by default); free-export allowance (signed anon cookie + one-way IP hash, 30-day reset); updates-form email storage; aggregate funnel counts; the stale AdSense paragraph replaced with "no ads". `/terms` says free users get one Pro export per 30 days instead of "free and unlimited".
- `docs/MARKETING_DRAFTS.md` r/AusFinance draft: removed the HECS claim (not built) and CGT from the paid list (wave 2 parked); super projections kept (built).
- Harness fix: `audio-tools-e2e` and `studio-e2e` failed their console check on 404s from `POST /api/metric` (the 15/09 funnel counter) against the static dist server — gap since 15/09, not a product bug. Both now stub the route with 204, same as `pro-e2e`.
- Gate: release-gate 3/3, auth 13/13, unit 75/75, `astro check` 0 errors, build, feature/life/money/kitchen/pro/seo green in the release run; audio 72/72 and studio 102/102 re-run after the stub.


## 2026-09-16 - Pricing A$100/yr · A$20/mo · A$5/wk; every feature free, exports metered (NOT deployed)

- Vish: "5 dollars a week and 20 a month and 100 a year, with all features free and 1 free export". Contract: `docs/PRO_PLAN.md` Addendum 2026-09-16.
- Worker: `Plan` gains `week`, `STRIPE_PRICE_WEEK` added, `configured()` needs all three prices, `planForPrice()` replaces the year/month ternaries (success page, subscription update). `/api/market` is public, behind the existing per-IP `/api` limiter.
- Client: `PLAN_BUTTONS` holds the three labels in one place. Money's FIRE tab, property add and live-price refresh are no longer gated. Sync stays Pro (it's keyed to the licence) via the new `showProOnly()`, which no longer spends the free export — before this, ticking sync used it up and did nothing.
- Copy: `/pro`, `/money`, `/terms`, the chrome.js nudge (A$100 a year) and the r/AusFinance draft.
- `wrangler.jsonc` price ids are **blank** until the A$100/yr, A$20/mo and A$5/wk Stripe prices exist, so a deploy shows "Not open yet" rather than charging the retired A$39/A$5 prices.
- Gate: release-gate 3, auth 13, unit 74 (market 7, pro-api 16 incl. the weekly tests), `astro check` 0, Worker tsc 0, feature/life/money/kitchen green, pro 22/22, seo 146/146, audio 72/72, studio 102/102.


## 2026-09-16 - Adoption-first Pro model + 7-day pass + materials answer pages (NOT deployed)

- Vish: "i actually want people to use it first not get scared away" → "lets do all that, except google ads". Contract: `docs/PRO_PLAN.md` last addendum.
- Three worktree agents, merged `--no-ff`:
  - `49967a4` page side: `export-brand.ts`; free client-facing exports carry "Made free at vishvaddi.com", Pro gets the brand from `/pro`'s editor; data exports ungated; `requirePro` is panel-only.
  - `0de709a` Worker: one-off A$5 pass (`mode=payment`, row `pass_<session>`, expiry enforced in one `licenceActive`, cookies capped); `/api/pro/use` and the quota code removed; `pro_events` written after handling so Stripe retries aren't lost.
  - `7786f3a` 122 materials answer pages + 4 indexes under `/site/materials/<family>/`, with the formulas extracted to `src/data/materials-calc.ts`, `?calc=` presets, and a new `materials-answers-e2e` in the release gate.
- Coordinator fixes (`40ec243` + this commit):
  - PDF extract/split/page-PNG were unstamped (a free loophole) → now branded.
  - Pass checkout card-only (a delayed method would leave a paid pass unissued).
  - HEAD `/pay/success` has no side effects (prefetchers could spend the key view).
  - Ctrl+P / browser-menu prints now stamp via `beforeprint`.
  - Stale pass/live-price copy fixed.
- Gate: full `release:check` exit 0 on the merged tree (release-gate 3, auth 13, unit 77, check 0), then after the print fix: pro 48, feature 18, money 32, materials 92, seo 146; Worker tsc 0; pro-api 19.
- Distribution docs (Vish acts): `docs/PLAY_STORE.md` (12 testers × 14 days; needs an offline-fallback SW; hide checkout in the app), `docs/LISTINGS.md`, `docs/OUTREACH_TAFE.md`.
- Deploy blocked on: new Stripe prices (A$100/yr, A$20/mo subscriptions; A$5 one-off pass) → `STRIPE_PRICE_YEAR/MONTH/PASS` in `wrangler.jsonc`, then Vish's go.


## 2026-09-16 - Payment review fixes + sandbox prices wired (NOT deployed)

- Independent read-only review of the Pro payment code (fresh agent). Fixed before any real money:
  - **Cancelled can't be revived.** Every subscription UPDATE is guarded `status NOT IN ('cancelled','canceled')`; the `invoice.payment_failed` → past_due handler is removed (subscription.updated carries it, and a late failure could resurrect a cancelled row).
  - **Only our plans mint licences.** Webhook subscription checkouts need `metadata.plan` year/month; the success page needs a configured price. Another subscription on the Stripe account no longer becomes Pro.
  - **Key write must succeed.** A non-2xx or throw on the customer-metadata write rolls the fresh row back (`DELETE … AND key_shown_at IS NULL`) and throws. The webhook 500s, Stripe retries, a new key is minted; the success page shows "Almost there, refresh".
  - **API version pinned** (`Stripe-Version: 2026-08-26.dahlia`, the webhook endpoint's version); period end read from `items.data[0].current_period_end` with a fallback.
  - **past_due** stays Pro for 14 days after period end, then stops.
  - **Restore limiter** gets its own global cap (500/h via `PinAttempts` `global` param; PIN login unchanged at 20), so junk POSTs can't lock customers out.
  - **Subscription insert race** on the success page recovers like the pass path.
  - **Promo passes:** a 100 % promo pass (`no_payment_required` + `complete`) is issued.
  - **Signatures:** any of several `v1` values accepted during a secret roll.
  - **Copy:** "also on your Stripe receipt" was false and is removed; privacy now says the plaintext key is kept in the Stripe customer record; cancellation copy no longer promises a portal link the code doesn't send.
- Not fixed (noted): refunds/disputes don't revoke access (manual for now); a Worker killed between INSERT and the metadata write leaves an unrecoverable row (rare).
- Sandbox prices created in the `vishvaddi.com sandbox` account (acct …1069bHoZmx): A$100/yr `price_1UGFl41069bHoZmxsrKc9R9X`, A$20/mo `price_1UGFlg1069bHoZmxbvoF0yQN`, A$5 one-off `price_1UGFmV1069bHoZmxcxlhqgo3` ("7-day pass"). Note there is a second, empty sandbox (acct …1kI9jn067R) that is not the one wired.
- Tests: pro-api 24 (+6 regression tests for the above), store/market/auth green (48 total), release-gate 3, check 0, Worker tsc 0, pro-e2e 48, seo 146.


## 2026-09-16 - Offline fallback service worker + no checkout inside the Play app (NOT deployed)

- Play Store (TWA) prerequisite. `public/sw.js` now caches only `/offline/` (self-contained page, noindex, excluded from the sitemap) and serves it when a navigation fails. It still retires the old workbox/books/gutendex caches, keeps user caches, and no longer unregisters itself. `chrome.js` registers it site-wide.
- Blast radius: every page gets a registered SW. It never intercepts non-navigation requests and never caches pages, so no stale or owner content can be served.
- `chrome.js` sets `sessionStorage.vv_twa` when the referrer is `android-app://com.vishvaddi.sitetools`; `pro.ts` `planChoices()` then shows "Pro is available at vishvaddi.com" instead of checkout buttons (Google Play payments policy). Restore stays available.
- Tests: auth SW test rewritten (install caches the offline page only, activate retires old caches + stale offline cache and claims, navigation falls back offline, assets untouched, chrome.js registers /sw.js); pro-e2e checks the Play app state. Full `release:check` exit 0 (unit 82).


## 2026-09-16 - Phone pass: tool intro no longer pushes tools below the fold

- Phone screenshots (360×640 @3x) of /site, a plasterboard answer, the tiles preset, Cut List, Programme and /pro: no horizontal overflow; the answers' numbers check out (4×5 m @ 2.4 m → 17 sheets; 20 m² of 300×600 tiles at 10 % → 123).
- Found: on a phone the 15/09 SEO intro filled the first screen above each tool, working against the adoption-first goal. `ToolIntro.astro` now clamps the intro to two lines under 640 px (full text stays in the DOM for crawlers) and hides it in print, so exported PDFs don't open with marketing copy.
- Play Store screenshots (1080×1920, 9:16) saved outside the repo at `C:\Users\vishv\Projects\vishvaddi-play-assets\`.
- Tests: seo 146, feature 18, site-tools-responsive 149 (run against a served dist).


## 2026-09-16 - DEPLOYED adoption-first Pro (`68196ae` → version `74c8cbdb`)

- Vish: "deploy". No pending D1 migrations; secrets present (SESSION_SECRET, SITE_PIN, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, sandbox). Built from a clean detached worktree of pushed `68196ae`; version `74c8cbdb-98e5-419d-91b2-f68e4e9ae1b5`.
- Live checks:
  - Routes: 17 routes 200 (tools, `/pro`, `/terms`, `/privacy`, `/offline/`, `/sw.js`, materials index/family/answer pages).
  - APIs: `/api/pro/status` `configured:true` with no quota fields; `POST /api/pro/use` 404; HEAD `/pay/success` 200; `/api/store/x` anon 401; `/api/market` anon 200.
  - Checkout: **real Stripe sandbox Checkout sessions created for year, month and pass**, which confirms price ids plus the pass-mode fields against the pinned API version.
  - Sitemap has 126 materials URLs and no `/offline/`.
  - `/pro` shows footer copy with no quota copy; `sw.js`/`chrome.js` registration is live.
  - `pro-e2e` against production: 49/49.
- Owed by Vish: one sandbox test purchase per plan (card 4242…), then Stripe live activation.


## 2026-09-16 - Brand option + updates form removed; Pro sign-out added (NOT deployed)

- Vish: "remove the stuff about your brand for now. remove the updates thing as well. it says im already pro". Contract: `docs/PRO_PLAN.md` last addendum.
- **"Already Pro":** his Chrome holds the licence cookie from the 15/09 sandbox purchase (old A$39/yr test subscription, still active), so the message was correct. `/pro` now offers "Sign out of Pro on this browser".
- **Brand removed:** Pro exports are simply clean. Brand store/editor/logo code, brand CSS and brand copy are deleted (`/pro`, nudge, export hint, terms, privacy, 6 tool FAQ answers).
- **Updates form removed** (0 signups in D1). `/privacy` keeps only the usage-counts paragraph.
- Tests: pro-e2e rewritten for the brand sections (45: Pro print/PDF have no footer, no hint, sign-out calls logout); seo-e2e asserts the updates form is gone (145); release gate + unit 82, check 0; feature/life/money/kitchen green; materials 92, audio 72, studio 102.


## 2026-09-16 - DEPLOYED brand/updates removal + Pro sign-out (`ac09e2a` → version `27c59ce2`)

- Vish: "deploy". Built from a clean detached worktree of pushed `ac09e2a`; version `27c59ce2-67dc-47c3-8af4-03c48d1d79d9`.
- Live checks:
  - 8 routes 200.
  - Brand/updates copy absent on `/pro`, `/terms` and `/privacy`; `/pro` says exports are "without the vishvaddi.com footer".
  - Status configured.
  - Sandbox checkout sessions created for year/month/pass.
  - `pro-e2e` against production 45/45.


## 2026-09-16 - Sandbox purchases verified on all three plans (version `27c59ce2`)

- Vish bought yearly, monthly and the 7-day pass with the test card. D1 `pro_licences` has three new rows, all `active` with `key_shown_at` set:
  - **year:** period end 16/09/2027, read from subscription items under the pinned API version.
  - **month:** period end 16/10/2026.
  - **pass:** `pass_` ref, ends session.created + 7 d (23/09/2026 ~22:05 AEST).
- Three `pro_events` rows, each ~1 s after its licence was created. Webhook signature, secret and pinned version all work in sandbox; the webhook minted the keys and the success page showed them from customer metadata (the 15/09 race design working).
- Funnel counters for the day: `checkout_click` 3, `pay_success` 3 (once each, no double count).
- He didn't copy the yearly key; it's recoverable from the Stripe customer metadata, and it's sandbox anyway.


## 2026-09-16 - Life section (Kitchen, Money, Training) hidden (NOT deployed)

- Vish: "lets also hide the entire life section for the moment until we develop it further".
- **Worker:** `isOwnerOnlyPath()` in `worker/auth.ts`. `/kitchen`, `/money`, `/training` and their APIs `/api/recipe`, `/api/market` return the site 404 page with noindex/no-store for anyone without an owner session. Paths are decoded, slash-collapsed and lowercased first, so `/%6Doney/`, `//money`, `/Money` and `/money.html` are covered. `/money` and `/api/market` left the public allowlists.
- **Site:** the Life nav group and the three homepage cards are `data-private` (owner-only via chrome.js); the sitemap drops the three sections.
- The owner still reaches everything. Tool code, tests and D1 data are untouched.
- Gate: full `release:check` exit 0 (auth 14 incl. a new hidden-sections test; unit 82; check 0; all e2e).
- Owed: the r/AusFinance Money draft in `docs/MARKETING_DRAFTS.md` is moot while Money is hidden (Reddit isn't planned anyway).


## 2026-09-16 - DEPLOYED Life hiding (`abc0c49` → version `1a994181`)

- Vish: "deploy". Built from a clean detached worktree of pushed `abc0c49`; version `1a994181-abb2-4742-b0ce-e1bb271ddf7c`.
- Live checks:
  - Hidden: `/money/`, `/kitchen/`, `/kitchen/plan/`, `/training/`, `/api/market`, `/api/recipe` and the variants `/%6Doney/`, `//money`, `/Money`, `/money.html` all 404 with `X-Robots-Tag: noindex` and the site's "Not found" page.
  - Public: `/`, `/site/`, Cut List, `/pro/`, `/audio/`, `/studio/`, `/music/` and a materials family page all 200.
  - The sitemap has no Life URLs; the three homepage cards are `data-private`; pass checkout still returns a Stripe URL.
- The deploy worktree folder `C:\Users\vishv\tmp\vishvaddi-deploy-abc0c49` was locked on removal (Windows file handle); git's worktree record is pruned and the folder can be deleted later.


## 2026-09-16 - LIVE MODE: Stripe live prices + webhook, deployed (`74110d4` → version `eea42b2f`)

- Vish finished Stripe live onboarding: category Software, descriptor `VISHVADDI.COM PRO`, standard Radar, Stripe Tax and Climate skipped (GST registration isn't required under A$75k; get an accountant's view before overseas sales grow).
- Claude in his Chrome (live account acct …1kI9jn067R):
  - The copied product has 5 prices. **Archived** the retired A$39/yr `price_1UGI0h1kI9jn067RvM0FqzkJ` and A$5/mo `price_1UGI0h1kI9jn067Rh6WytZHV`.
  - **Active live prices:** A$100/yr `price_1UGI0g1kI9jn067RBeTsI9Xq`, A$20/mo `price_1UGI0f1kI9jn067RZva0A7pl`, A$5 pass `price_1UGI0e1kI9jn067R5GkiwilY`.
  - Created webhook `vishvaddi-pro-live` (`we_1UGI9O1kI9jn067RbywVNq2d`): `https://vishvaddi.com/api/pro/webhook`, API `2026-08-26.dahlia`, events `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`. The signing secret wasn't revealed to Claude.
- Vish set both live secrets with `wrangler secret put` (two "Secret Change" deployments 12:43Z/12:45Z). Claude deployed `74110d4` from a clean worktree → `eea42b2f-1da5-40f8-9ef5-5dc9128a6a25`.
- Live checks: `/api/pro/status` configured; checkout returns **`cs_live`** sessions for year/month/pass; unsigned webhook POST 400; `/`, `/site/`, `/pro/` 200.
- **Owed:**
  - (a) Retire the 4 sandbox licences in D1 (all created before 12:33Z): Claude's bulk UPDATE was blocked by the auto-mode classifier, so Vish runs it.
  - (b) One real A$5 pass purchase on his card → key + webhook check → refund from the dashboard.
- Sandbox licences retired 16/09 late night (Vish: "ok do that"): 4 rows (year ×2, month, pass) set to cancelled; restoring an old test key on production now returns 401.

## 2026-09-17 - Site refresh phase 1 (Claude Code)

- Brief: "now that pro is live, improve the website overall — futuristic but minimal, tools are the priority, trim the fat". Planned first (vault note), then Vish: calc + notepad become one switchable tool with a rebuilt notepad; "do what you think is best for the rest".
- Live survey found: tool pages buried the tool ~500 px down (nudge bar + SEO intro + FAQ + second intro); hub cards carried three lines each; ~40 privacy sentences; cache headers are `max-age=0, must-revalidate` + ETag with an offline-only SW, so the requested hard-refresh pop-up is unnecessary and was not built.
- Changes: ToolIntro moved below the tool as one collapsed block (26 pages); hub cards one-line; privacy sentences stripped from copy/meta/intros (FAQ + `/privacy` keep them); nudge bar removed; nav regrouped with Logs nested; games reordered; About GitHub link gone; homepage WIP callout gone.
- Incident during the sweep: a comma-cleanup regex stripped `, "` inside script blocks (geometry row arrays). Caught by the build, files restored from git, sweep redone with explicit sentence strings only.
- Tests updated (`feature-upgrades-e2e`, `pro-e2e`); `npm run release:check` all green. Committed and pushed; **not deployed** (Vish's call).

## 2026-09-17 - Site refresh phase 2 (Claude Code, Sonnet subagents + Fable review)

- Vish: "keep going and use lower models where you can to save tokens then reevaluate in fable at the end for bugs"; "yes to that calc plan"; later added Programme Builder keyboard/resizable UX, Lattice TreeSheets parity, a font question and a site-wide polish ask.
- Five Sonnet agents on disjoint files (calc engine + notepad, palette, resume strip, Programme, Lattice) plus a Haiku read-only localStorage catalogue. Fable review found and fixed: `total` blending unit and money lines (now money-only in mixed sections); notepad Save-as used `window.prompt` (inline name field); textarea `resize` desynced the overlay (locked, Taller toggle added); print clipped the pad (print CSS); generic `.tool textarea` rule out-ranked the pad rules and hid the results overlay (specificity fix); resume strip dropped recently used tools with no saved state (title map + "Recently used" fallback).
- One unreproduced event: the Chrome tab froze once while the extension typed a multi-line string into the notepad. Engine and tokeniser ran every typing prefix in <1 ms in Node and a step-by-step replay in Chrome did not reproduce it. Logged as unconfirmed; watch for it on the live site.
- `npm run release:check` all green; `astro check` 0 errors. Committed and pushed; not deployed.

## 2026-09-17 - Site refresh phase 3 (Claude Code, Sonnet agents + Fable review)

- Two Sonnet agents on disjoint files: polish pass (styles, hubs, icons) and tool merges (Span → Materials, Resources + Quick Reference → Reference, Worker 301s, e2e lists). Both verified green independently; combined tree re-verified.
- Fable review in Chrome (dark + light): fixed staggered inputs on Charge-Out (`.calc-fields` bottom-aligned), `#span` anchor lost to scroll restoration (deferred scroll), notepad saved-pads row stacking, and a `.pad-wrap` class collision between the notepad and the Sketchpad.
- Chased the notepad "freeze" seen twice via the extension: `get_page_text` still worked while `Page.captureScreenshot` timed out, so it is a capture stall, not a JS loop. Playwright headed/headless with real wheel + typing: no hang, screenshots ~45 ms under eight CSS variants. Filed as extension-only.
- `astro check` 0 errors; `npm run release:check` all green. Committed and pushed; not deployed.

## 2026-09-21 - Site refresh phase 4 (Claude Code, Sonnet agents + Fable review)

- Vish: "keep going". Session start: tree clean and in sync; live site found already on phase 3 (Vish deployed between sessions).
- Two Sonnet agents on disjoint files: page-scoped style token sweep (style blocks only) and share links + install chip (scripts/markup + one Base.astro line + global.css append). The first agent saw a studio e2e timeout mid-run caused by the second agent's not-yet-written install.js being referenced; the combined tree passed `release:check` cleanly afterwards.
- Fable review of install.js and rate.ts: no defects found. Not deployed.

## 2026-09-22 - Notepad value adds, Feeds credit (Claude Code, Sonnet agent + Fable review)

- Vish: "do what you think is most useful and adds value for the notepad. remove note about elevenlabs in the feed section. what animations or graphics could we consider adding".
- One Sonnet agent shipped all six notepad items; engine tests (dates, tonnes vs `t`, mixed units, every typing prefix < 5 ms) passed. Fable review: the `D/M/YYYY` rule already requires 1–2 digit day/month so `100/10/2026` stays arithmetic; added the missing day range check on the `1 Oct 2026` form; fixed the template select stretching full width; updated the Feeds e2e for the removed credit. `release:check` all green. Not deployed.

## 2026-09-22 - Motion pass (Claude Code, three Sonnet agents + Fable review)

- Agents on disjoint files: ticks (scripts + global.css), glyph draw-on + reactive grid (hubs, site.css, grid.js, Base.astro), bar entry animations (three page style blocks). Fable wired the Cut List/Sheet tiles the tick agent could not reach and added the focus guard to their segment animations.
- Release check failed on materials-answers: the answer-page prefill dispatches input events and the e2e read the tile mid-tick. Fixed product-side with `instantTicks` around programmatic fills; test scripts untouched. Tick regex now handles negative numbers. Release check all green. Not deployed.

## 2026-09-27 - Site audit filed, Phase 1 fixes (Claude Code, Fable)

- Vish handed over the 25/09 work-PC audit; filed as `docs/SITE_AUDIT_2026-09-25.md`. Tree was clean apart from his untracked `docs/LATTICE_APP_BRIEF.md` (left alone); master = origin.
- Live probe 27/09: `/api/gutenberg-opds?sort_order=downloads` returned 200 but took 8.0 s (four chained OPDS pages at ~2 s each); gutenberg.org direct 1.6 s, Gutendex 1.5 s. The 25/09 504 is therefore intermittent upstream slowness, not only cached errors — fixed by fan-out + fallbacks + `cacheTtlByStatus` regardless.
- Worker changes verified with `wrangler dev --local-protocol https` (the PIN gate refuses plain http): 404 HTML body, 301 on `/site/calc`, zero `kitchen`/`data-private` in the anonymous homepage, single Cache-Control on `/_astro/*.css`, OPDS 100 items in 1.3 s. Radio header screenshotted at 1440/390 to confirm the kicker collision before restyling.
- Grep showed `allorigins`, `thesportsdb`, `nullschool` and `adsbexchange` exist only in the CSP header — removed. Privacy copy was written from the code (getUserMedia/geolocation/SpeechRecognition call sites), not from the audit's list.
- Gate: tsc 0, `astro check` 0/0, build, unit 96, auth 14, pro-e2e (incl. two new checks), seo-e2e, feature-upgrades-e2e all green. The full `release:check` run and the wrangler dev server were killed by Claude Code's low-memory reaper (1.3 GB free of 15 GB with Chrome/Edge open) and per its instruction were not restarted; life/money/kitchen/materials/audio/studio harnesses did not run this session. Not deployed.
- Deferred with reasons in PROJECT_STATE: trailing-slash href sweep (1.4), Lattice sitemap listing (1.5).

## 2026-09-27 (cont.) - Deploy + Phase 2 + security + rebrand (Claude Code, Fable)

- Vish: "deploy and keep going", privacy/security first, then ease of use, then aesthetics. Ran the six harnesses the reaper had skipped (all green), built, deployed `cb576c89`, live-verified every Phase 1 change (404 HTML, 301, no private links, one Cache-Control, OPDS 100 items in 1.8 s, static Pro prices, sitemap).
- Security pass from code reading: proxies were open to cross-site browser use with `ACAO: *`; added a Sec-Fetch-Site guard on `/api/*` + tests; found four CSP hosts (allorigins, thesportsdb, nullschool, adsbexchange) referenced nowhere and removed them; confirmed API rate limit (120/min/IP), Feeds rendering via textContent, Reader escaping, `publicHttpsUrl` allow-list.
- Phase 2 built from the plan; screenshots at 1440/390 both themes drove two fixes (homepage widened to 58rem for three doors, phone nav on two rows). Deployed `48ea7ffa`.
- Rebrand: contrast computed in Python before choosing tokens (light faint bumped to #7A7F86, accent text split from accent). Snapshot script needed `bypassCSP` and a MutationObserver because Chrome runs init scripts before `<html>` exists. Header first rendered at the 38rem column on workspace pages → full-bleed with `--page-w`. Body made transparent so the grain covers the column (Radio showed a lighter band). Deployed `2e9a5c01`; live Playwright pass clean except the Cloudflare-injected analytics beacon now blocked by the CSP (dashboard toggle, noted in PROJECT_STATE).
- Heredocs with apostrophes fail in this shell; long file writes went through the Write tool.

## 2026-10-01 - Work -> Studio door (Claude Code, Fable)

- One commit (`c5aa55a`): page + content removed, nav and doors updated, two inbound links retargeted to /about, snapshot route swapped. Build, seo-e2e, feature-upgrades-e2e green; deployed `adde3aba`; live nav/doors/sitemap/404 checked and a live screenshot reviewed.

## 2026-10-01 (cont.) - Front page rework, Radio, TV (Claude Code, Fable)

- Planned first with five decisions (ND format); Vish answered c / a / "Smoko" / b / b.
- TV sourcing: Prime/Tubi/SBS/ABC forbid embedding, so they are link-out programs. YouTube candidates came from `py -m yt_dlp --flat-playlist` on @Popcornflix and @FilmRiseMovies (duration ≥ 80 min), then a per-video print of playable_in_embed/availability/age_limit; all 16 passed. archive.org ids and licences came from advancedsearch (Blender CC BY, Sita CC0, Star Wreck CC BY-SA, docs CC BY-NC).
- Radio: topvote/400 only yielded 112 usable world stations (http streams dominate); the `search` endpoint with `is_https=true` gave 1101/1200 usable, capped at 800 for payload (~1 MB).
- First heading render at 5.5rem was five lines and loud; reduced to 3.4rem max with a 16ch measure. Instrument readout strip clipped clear of the sweep band.
- Not deployed: Vish did not say so this turn.
- Later: hero reduced to name + "Estimator" at Vish's request; instrument, sub-line and hero.js removed. Not deployed.
- Deployed `da5f63a5` on Vish's word from `cb375d7`; live: h1 "Vish Vaddi.", no instrument, Smoko strip, tv.js 14 channels, radio.js HTTPS directory.
- Round 3 (01/10): batch script hit a missing-.astro bug mid-run; trimmed the already-applied steps and re-ran the rest rather than reverting. Palette change done as a hex/rgba mapping table over the two files (29 radio colours, ~45 TV colours) rather than hand edits.
- Reach round (01/10): directory column headings needed a skin-level rule (the v2 heading rule outranked the page class). site-tools-responsive-e2e takes a live URL, not `dist`; not part of release:check.
- Deployed on Vish's word from `774aed0`; live checks: /sitemap 200, /prepping/fitness → 301 /prepping/health, Everything directory + All + search field on /, groups Estimate/Project/Site on /site, tv.js 13 channels.
- 02/10 deploy: `npx wrangler deploy` uploaded and switched traffic (live nav and hub verified), then npx failed cleaning up its cache (EPERM on wrangler-dist) and re-fetching the package (ECONNRESET), so no Version ID was printed and `wrangler deployments list` now refuses to run without a network fetch. wrangler is not a devDependency; pinning it (`npm i -D wrangler`) would make deploys independent of the npx cache. Not done without Vish's word.
- 03/10: wrangler 4.147 pinned as a devDependency (`npm i -D wrangler@4`) and `npm run deploy` added; `wrangler deployments list` now runs locally and shows the 02/10 deploy did land as version `a53ff450` (2026-10-02T12:08Z), so the npm errors were only npx's cache refresh after the upload.


## 2026-11-04 ? Studio audit completion

- Continued the 01/11 audit on an isolated branch from the deployed Combinator baseline; preserved the unrelated main-checkout brief.
- Added a shared MIDI input router and device lifecycle/recording tests. Fixed transport Record always arming Pads, missing note velocity, stuck/scheduled voices, discarded held-note recordings, hidden autosave errors, metronome in exports and missing audio stems.
- Mobile review reduced MIDI controls to a connection button plus settings disclosure. All five responsive sizes pass. Full release gate exited 0; generated audio was decoded/inspected, not merely downloaded.
- Initial test failures found an actual Record routing defect, a MIDI-status selector collision, and a test requiring the existing owner marker before its first Pro action. Fixed and reran the complete final gate.
- Dependency audit: eight pre-existing advisories (six high); no package changes. Real Android hardware and live post-deploy acceptance remain pending. Deployment requires the user's explicit instruction.

## 2026-12-23 — Audit, improvement plan and Release 0

- Audited Site Tools, Studio and Prepping; plan in `docs/IMPROVEMENT_PLAN_2026-12-23.md`. Vish: safety first, offline for Site Tools + Prepping, removed Field tools stay removed, fixes + shared UX only, markup not margin, project off hold.
- Release 0 built on `fix/release-0-safety`. All release-gate suites pass; the Studio stem check failed once under parallel load because the test stopped listening before the last download, fixed in the test.
- `audio-tools-e2e` and `studio-daw-e2e` share port 4403, `kitchen-e2e` and `combinator-e2e` share 4417: do not run those pairs together.

## 2026-12-24 — Release 0 deployed

- First deploy attempt on 23/12 stopped at an expired Cloudflare login; nothing changed live. Vish signed in again and `2df1994` deployed as version `71087507-3bd1-43b0-ac4c-010453668408`.
- Live: seven routes return 200, corrected rehydration text present and the old line gone, `sw.js` serves `offline-v2`. Headless Chrome at phone size: emergency shortcuts open their section, and the offline page shows 000 with no connection.
- Live Studio check: playback continues through all five workspaces and a tempo change; Stop stops it. No page errors.

## 2026-12-24 — Releases 1–5 built

- Built on `feat/releases-1-5`; integration built in a separate worktree so parallel edits could not leak into a build. All release-gate suites run in parallel groups on the combined build: 177 unit tests and every browser suite pass. A late Rate Builder layout fix was followed by a rebuild and the Site Tools, Pro, offline, SEO and materials suites; the Studio, audio and life suites were not rerun after it.
- New suites in `release:check`: offline, prepping, site-tools-ux, studio-ux, studio-samples, both responsive suites and ten unit files.
- Screenshots caught what the tests missed: Rate Builder's number boxes showed one digit on a phone. Fixed, and the sweep now fails any number box under 60 px.
- Not deployed.

## 2026-12-24 — Releases 1–5 deployed

- Full `npm run release:check` exited 0 on the built branch; only docs changed after it. Merged fast-forward, pushed, deployed `b21428f` as version `53e78133-a0f3-4649-a7a5-521f741ed3be`.
- Live: 13 routes return 200. Phone-size browser: Rate Builder keeps work over a refresh, super is 12%, Materials, Programme and Prepping open with no connection, `/money/` does not, no page errors.
- QuoteTools stays paused (Vish), so the quote-levelling test in the forward plan is parked.
