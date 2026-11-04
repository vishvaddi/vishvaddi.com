# Studio functionality audit — 1 November 2026

Scope: browser DAW functionality, instruments/effects, keyboard MIDI input and Android-oriented workflows. Native VST hosting is explicitly excluded. Baseline: deployed `5ec3e21`, with deployment notes at `d660b33`. Work is isolated on `feat/studio-daw-audit`; the unrelated main-checkout brief is preserved.

## Corrections

- One MIDI owner replaces competing Synth/Pad handlers. Explicit routing, named device selection, hot-plug updates, channel/device note identity, velocity-zero note-off, sustain, ±2-semitone pitch bend, reset controllers and all-notes-off. SysEx is never requested. Denied/unsupported access has actionable feedback.
- Main Record follows the active Synth or Pads workspace. Synth recording retains velocity and its original lane/scene, applies the selected grid, and finalises held notes on Stop/disarm. Keyboard blur and touch cancellation release notes.
- Releasing a chord uses its original voice count rather than the current patch's chord setting. Scheduled voices can be cancelled before their original end; Stop cancels sequenced synth/audio voices and stale visual callbacks. Scheduler recovery avoids a burst of overdue events after a stalled tab.
- Autosave reports pending/success/failure. Storage failure explicitly directs the user to project-file export. Failed project application restores the previous project; the same file can be selected again. Project replacement stops transport.
- Audio exports exclude the monitoring metronome, preserve longer synth/reverb tails, and include imported audio tracks in stem export. Stem renders share the full timeline length.
- MIDI settings are disclosed on demand to preserve the phone editor's space. Controls retain the existing Studio token system and coarse-pointer sizing.

## Coverage and evidence

| Area | Automated evidence |
|---|---|
| Startup, transport, undo/redo, persistence, migrations | `studio-e2e.mjs` |
| Drums, all 64 pads, sample/layer import, slicing, resampling | `studio-e2e.mjs` |
| Synth editor, piano roll, chords, multiple MIDI lanes | `studio-e2e.mjs`, `combinator-e2e.mjs` |
| Arrangement, launcher, audio clips, editing, automation, sections | `studio-e2e.mjs` |
| Mixer state, effect controls, loudness-target rendering | `studio-e2e.mjs` |
| DJ library, decks, cues, loops, scratch direction, effects state | `studio-e2e.mjs` |
| MIDI messages, sustain, channel isolation, route changes, panic | `studio-midi.test.mjs` |
| MIDI-to-audio wiring, oscillator bend, reconnect, velocity recording, held-note Stop | `studio-daw-e2e.mjs` with simulated MIDI hardware |
| WAV silence with metronome enabled, MP3 decode, audible audio stem and aligned stem lengths | `studio-daw-e2e.mjs` |
| Storage exhaustion feedback | `studio-daw-e2e.mjs` |
| All six workspaces, scroll reachability, dialogs, controls, desktop/laptop/tablet/phone/landscape | `studio-responsive-e2e.mjs`; generated screenshots inspected |
| Free/Pro access, related audio tools, Combinator, unrelated site regressions | `release:check` |

These are functional regression checks, not a claim that every patch has undergone subjective listening or that the browser has desktop-DAW latency. Effect-control availability alone does not prove every DSP transfer function.

## Final validation ? 4 November 2026

`npm run release:check` completed with exit code 0: core Studio 103 checks; responsive 375 checks across five sizes; MIDI protocol six unit tests; nine MIDI/audio/recovery browser scenarios; Combinator and the broader site suites. Astro check returned zero errors and zero warnings (existing hints only). The audit does not certify physical-device latency or every DSP transfer function.

Dependency scan: eight existing advisories, including six high-severity findings. Package manifests and lockfile were not changed. These are site dependency-maintenance work, not new MIDI dependencies.

## Workflow references

- FL Studio Mobile: explicit per-track racks and touch-oriented instrument editing. https://www.image-line.com/fl-studio-learning/fl-studio-mobile-online-manual/html/plugins/FL%20Studio%20Mobile_Rack.htm
- Cubasis: arrangement, mixer and mobile recording organisation. https://www.steinberg.net/cubasis/
- Ableton Live: clip launching and arrangement ownership. https://www.ableton.com/en/manual/session-view/
- Web MIDI permission/device lifecycle: https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API

The existing Studio already follows these broad workspace patterns. This audit repairs workflow failures rather than replacing that architecture with a new skin. References were reviewed through vendor documentation, not paid-app hands-on sessions or sales rankings.

## Hardware and release boundary

No Android device was attached (`adb devices` returned an empty list). Real USB/OTG keyboard recognition, sustain pedal polarity, audio-interface latency, Bluetooth routing and background interruptions still require physical-device acceptance. Automated keyboard tests simulate MIDI messages but exercise the real browser audio and recording paths. MIDI pitch bend is live performance input; bend/CC automation recording and external MIDI output are not provided by this change.

Recommended device acceptance: Chrome on Android, class-compliant USB keyboard via OTG; connect in Synth → Keyboard → MIDI, select the device, play chords with velocity/sustain/bend, record, Stop while holding a note, unplug/reconnect, reopen the project and export. Repeat portrait/landscape with headphones and the intended audio interface.

Production deployment requires Vish's explicit deployment instruction. The branch is prepared for review and push; it is not live. Live post-deployment smoke testing remains part of release acceptance.
