// Project persistence: localStorage autosave, project file schema (v6 adds
// note-based synth clips + the VV-1 patch; v5 session clips and v4 single-
// pattern projects still load), undo history.

import {
  SCENES, STEPS, PAD_COUNT, PAD_LAYER_MAX, PIANO_NOTES, TRACKS, ARRANGE_TRACKS, clip, transport, song,
  allPats, allVels, synthNotes, padEvents, arrangement, songLoop, sections, sampleParams, sampleData, sampleBuffers,
  padLayers, padLayerBuffers, padLayerMode,
  dp, mpc, rackState, fx, vsynthPatch, synthLaneNotes, synthPatches, patternLengths, patternDivisions, SYNTH_LANES, SYNTH_LANE_LABELS,
  DRUMS, laneLengths, laneRates, laneVoices, laneSends, LANE_RATES, mixState, mute, solo, createArrangeBlock,
  audioTracks, addSynthLane, resetUserTracks,
} from "./state";
import type { ArrangeBlock, ArrangeTrackId, HistoryState, PadEvent, PadLayer, PadLayerMode, SamplerP, DrumP, RackState, VNote, SynthLane } from "./state";
import type { VPatch } from "./vsynth";
import { applyFxState, hydrateSample, hydratePadLayer } from "./engine";
import { sampleKey, storeSamples, loadSamples, pruneSamples } from "./samplestore";

const clamp01 = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : fallback;
};

function applyMixState(saved: Partial<typeof mixState>): void {
  if (Array.isArray(saved.channelLevels)) saved.channelLevels.forEach((value, index) => {
    if (index < mixState.channelLevels.length) mixState.channelLevels[index] = clamp01(value, mixState.channelLevels[index]);
  });
  mixState.synthLevel = clamp01(saved.synthLevel, mixState.synthLevel);
  mixState.masterLevel = clamp01(saved.masterLevel, mixState.masterLevel);
  if (typeof saved.power === "boolean") mixState.power = saved.power;
  if (Array.isArray(saved.mute)) saved.mute.forEach((value, index) => { if (index < mute.length) mute[index] = !!value; });
  if (Array.isArray(saved.solo)) saved.solo.forEach((value, index) => { if (index < solo.length) solo[index] = !!value; });
}

// saveAll fires on essentially every mutation, and a synchronous full-project
// stringify per knob-tick is measurable jank on big projects. Trailing
// debounce, with a flush when the page hides so closing the tab mid-debounce
// cannot lose the last edit. (The undo stack was audited for the same hazard
// and cleared: historyState copies sampleData as an ARRAY of string
// references — JS strings are immutable and shared, not duplicated.)
let saveTimer = 0;
let saveRun = 0;
function projectSounds(): string[] {
  return [...sampleData, ...padLayers.flat().map((layer) => layer.data), ...audioTracks.flatMap((track) => track.clips.map((item) => item.data))]
    .filter((data): data is string => !!data);
}
export function storeProjectSounds(): Promise<void> { return storeSamples(projectSounds()); }
async function writeNow(): Promise<void> {
  const run = ++saveRun;
  try {
    const sounds = storeProjectSounds();
    sounds.catch(() => {});
    localStorage.setItem("vv_studio_v2", JSON.stringify(projectState(false)));
    await sounds;
    if (run === saveRun && !saveTimer) window.dispatchEvent(new CustomEvent("vv-studio-saved"));
  } catch { if (run === saveRun) window.dispatchEvent(new CustomEvent("vv-studio-save-failed")); }
}

// Sounds named by a loaded project but not read back yet. Saving in that gap must
// keep the reference, or the sound would be lost for good.
const awaited = { pads: new Map<number, string>(), layers: new Map<string, string>(), clips: new Map<string, string>() };
const clipKey = (trackId: string, clipId: string): string => `${trackId}/${clipId}`;
/** Resolves to how many sounds could not be found. */
export let soundsReady: Promise<number> = Promise.resolve(0);

async function restoreSounds(): Promise<number> {
  const wanted = { pads: new Map(awaited.pads), layers: new Map(awaited.layers), clips: new Map(awaited.clips) };
  const keys = [...wanted.pads.values(), ...wanted.layers.values(), ...wanted.clips.values()];
  if (!keys.length) return 0;
  let found = new Map<string, string>();
  try { found = await loadSamples(keys); } catch { /* reported as missing below */ }
  const decoding: Promise<unknown>[] = [];
  wanted.pads.forEach((key, pad) => {
    const data = found.get(key);
    if (!data || awaited.pads.get(pad) !== key || sampleData[pad]) return;
    awaited.pads.delete(pad); sampleData[pad] = data; decoding.push(hydrateSample(pad));
  });
  wanted.layers.forEach((key, slot) => {
    const [pad, index] = slot.split("/").map(Number), layer = padLayers[pad]?.[index], data = found.get(key);
    if (!data || awaited.layers.get(slot) !== key || !layer || layer.data) return;
    awaited.layers.delete(slot); layer.data = data; decoding.push(hydratePadLayer(pad, index));
  });
  wanted.clips.forEach((key, slot) => {
    const data = found.get(key);
    const item = audioTracks.flatMap((track) => track.clips.map((entry) => ({ slot: clipKey(track.id, entry.id), entry }))).find((entry) => entry.slot === slot)?.entry;
    if (!data || awaited.clips.get(slot) !== key || !item || item.data) return;
    awaited.clips.delete(slot); item.data = data;
  });
  await Promise.allSettled(decoding);
  window.dispatchEvent(new CustomEvent("vv-studio-sounds"));
  return new Set(keys.filter((key) => !found.has(key))).size;
}

function clearAwaited(): void { awaited.pads.clear(); awaited.layers.clear(); awaited.clips.clear(); }

export function pruneUnusedSounds(): void {
  try {
    const saved = Object.keys(localStorage).map((key) => localStorage.getItem(key) ?? "").join("\n");
    void pruneSamples(saved).catch(() => {});
  } catch { /* storage unavailable: nothing to tidy */ }
}
function flushPendingSave(): void {
  if (!saveTimer) return;
  window.clearTimeout(saveTimer); saveTimer = 0; void writeNow();
}
export function saveAll(): void {
  window.dispatchEvent(new CustomEvent("vv-studio-saving"));
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { saveTimer = 0; void writeNow(); }, 400);
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushPendingSave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushPendingSave(); });
}
export function historyState(): HistoryState {
  return {
    bpm: transport.bpm,
    title: song.title,
    pats: allPats.map((pattern) => pattern.map((row) => [...row])),
    vels: allVels.map((pattern) => pattern.map((row) => [...row])),
    synthLaneNotes: Object.fromEntries(SYNTH_LANES.map((lane) => [lane, synthLaneNotes[lane].map((notes) => notes.map((note) => ({ ...note })))])) as Record<SynthLane, VNote[][]>,
    synthPatches: Object.fromEntries(SYNTH_LANES.map((lane) => [lane, JSON.parse(JSON.stringify(synthPatches[lane]))])) as Record<SynthLane, VPatch>,
    synthTracks: SYNTH_LANES.map((id) => ({ id, name: SYNTH_LANE_LABELS[id] })),
    patternLengths: [...patternLengths],
    patternDivisions: [...patternDivisions],
    laneLengths: laneLengths.map((row) => [...row]),
    laneRates: laneRates.map((row) => [...row]),
    padEvents: padEvents.map((events) => events.map((event) => ({ ...event }))),
    sampleParams: sampleParams.map((params) => ({ ...params })),
    sampleData: [...sampleData],
    padLayers: padLayers.map((layers) => layers.map((layer) => ({ ...layer }))),
    padLayerMode: [...padLayerMode],
    dp: dp.map((params) => ({ ...params })),
    laneVoices: [...laneVoices],
    laneSends: laneSends.map((send) => ({ ...send })),
    songLoop: { ...songLoop },
    swing: transport.swing,
    arrangement: Object.fromEntries(ARRANGE_TRACKS.map((track) => [track, arrangement[track].map((block) => ({ ...block }))])),
    sections: sections.map((section) => ({ ...section })),
    audioTracks: audioTracks.map((track) => ({ ...track, clips: track.clips.map((clip) => ({ ...clip })) })),
    fx: { ...fx },
    rackState: { ...rackState, macros: [...rackState.macros], devices: { ...rackState.devices } },
    vsynth: JSON.parse(JSON.stringify(vsynthPatch)) as VPatch,
    mix: JSON.parse(JSON.stringify(mixState)),
  };
}
export function restoreHistory(state: HistoryState): void {
  if (state.synthTracks) {
    resetUserTracks(); state.synthTracks.slice(3).forEach((track) => addSynthLane(track.name, track.id));
  }
  if (typeof state.bpm === "number") transport.bpm = state.bpm;
  if (typeof state.title === "string") song.title = state.title;
  state.pats.forEach((pattern, pi) => pattern.forEach((row, ri) => row.forEach((value, step) => { allPats[pi][ri][step] = value; })));
  state.vels.forEach((pattern, pi) => pattern.forEach((row, ri) => row.forEach((value, step) => { allVels[pi][ri][step] = value; })));
  if (state.synthLaneNotes) SYNTH_LANES.forEach((lane) => {
    state.synthLaneNotes![lane]?.forEach((notes, i) => { synthLaneNotes[lane][i] = notes.map((note) => ({ ...note })); });
  });
  if (state.synthPatches) SYNTH_LANES.forEach((lane) => { if (state.synthPatches![lane]) Object.assign(synthPatches[lane], JSON.parse(JSON.stringify(state.synthPatches![lane]))); });
  state.patternLengths?.forEach((value, i) => { if (i < SCENES) patternLengths[i] = value; });
  state.patternDivisions?.forEach((value, i) => { if (i < SCENES) patternDivisions[i] = value; });
  state.laneLengths?.forEach((row, i) => { if (i < SCENES) row.forEach((v, r) => { laneLengths[i][r] = v; }); });
  state.laneRates?.forEach((row, i) => { if (i < SCENES) row.forEach((v, r) => { laneRates[i][r] = v; }); });
  state.padEvents.forEach((events, i) => { padEvents[i] = events.map((event) => ({ ...event })); });
  state.sampleParams.forEach((params, i) => Object.assign(sampleParams[i], params));
  state.sampleData.forEach((data, i) => { sampleData[i] = data; sampleBuffers[i] = null; if (data) void hydrateSample(i); });
  state.padLayers?.forEach((layers, i) => {
    padLayers[i] = layers.map((layer) => ({ ...layer }));
    padLayerBuffers[i] = layers.map(() => null);
    layers.forEach((layer, j) => { if (layer.data) void hydratePadLayer(i, j); });
  });
  state.padLayerMode?.forEach((mode, i) => { padLayerMode[i] = mode; });
  state.dp?.forEach((params, i) => Object.assign(dp[i], params));
  state.laneVoices?.forEach((voice, i) => { laneVoices[i] = voice; });
  state.laneSends?.forEach((send, i) => Object.assign(laneSends[i], send));
  if (state.songLoop) Object.assign(songLoop, state.songLoop);
  if (typeof state.swing === "number") transport.swing = state.swing;
  ARRANGE_TRACKS.forEach((track) => { arrangement[track] = (state.arrangement[track] ?? []).map((b) => ({ ...b })); });
  sections.splice(0, sections.length, ...(state.sections ?? []).map((section) => ({ ...section })));
  audioTracks.splice(0, audioTracks.length, ...(state.audioTracks ?? []).map((track) => ({ ...track, clips: track.clips.map((clip) => ({ ...clip })) })));
  Object.assign(fx, state.fx);
  Object.assign(rackState, state.rackState);
  rackState.macros = [...state.rackState.macros]; rackState.devices = { ...state.rackState.devices };
  (Object.keys(state.vsynth) as Array<keyof VPatch>).forEach((key) => {
    const value = state.vsynth[key];
    if (Array.isArray(value)) (vsynthPatch[key] as unknown[]) = JSON.parse(JSON.stringify(value));
    else if (typeof value === "object" && value !== null) Object.assign(vsynthPatch[key] as object, value);
    else (vsynthPatch[key] as unknown) = value;
  });
  if (state.mix) applyMixState(state.mix);
  applyFxState(); saveAll();
}
export function projectState(includeSamples = true): object {
  const samplePool: string[] = [];
  const sampleRefs = sampleData.map((data) => {
    if (!includeSamples || !data) return -1;
    let index = samplePool.indexOf(data);
    if (index < 0) { samplePool.push(data); index = samplePool.length - 1; }
    return index;
  });
  return {
    version: 18, // v18: addable MIDI/audio tracks and independent clip launching
    title: song.title,
    pats: allPats.map((p) => p.map((r) => r.map((b) => (b ? 1 : 0)))),
    vels: allVels,
    dp,
    bpm: transport.bpm,
    swing: transport.swing,
    clipSel: clip.sel,
    clipPlay: clip.play,
    synthLaneNotes,
    synthPatches,
    synthTracks: SYNTH_LANES.map((id) => ({ id, name: SYNTH_LANE_LABELS[id] })),
    patternLengths,
    patternDivisions,
    laneLengths,
    laneRates,
    laneVoices,
    laneSends,
    mix: mixState,
    vsynth: synthPatches.bass,
    arrangement,
    sections,
    audioTracks: includeSamples ? audioTracks : audioTracks.map((track) => ({
      ...track,
      clips: track.clips.map((item) => ({ ...item, data: "", key: item.data ? sampleKey(item.data) : awaited.clips.get(clipKey(track.id, item.id)) })),
    })),
    songLoop,
    songMode: transport.songMode,
    quantizeGrid: transport.quantizeGrid,
    metroVolume: transport.metroVolume,
    sampleParams,
    // Project files carry their audio; saves in this browser refer to it by key.
    ...(includeSamples
      ? { samplePool, sampleRefs, padLayers }
      : {
        sampleKeys: sampleData.map((data, i) => (data ? sampleKey(data) : awaited.pads.get(i) ?? null)),
        padLayers: padLayers.map((layers, i) => layers.map((layer, j) => ({ ...layer, data: null, key: layer.data ? sampleKey(layer.data) : awaited.layers.get(`${i}/${j}`) }))),
      }),
    padLayerMode,
    fx,
    padEvents,
    mpc,
    rackState,
  };
}
export function loadAll(): void {
  try {
    const raw = localStorage.getItem("vv_studio_v2") || localStorage.getItem("vv_studio_pattern");
    if (!raw) return;
    applyProject(JSON.parse(raw));
  } catch { /* ignore */ }
}
export function applyProject(saved: Record<string, unknown>): void {
  try {
    if (saved.pats) {
      clearAwaited();
      resetUserTracks();
      if (Array.isArray(saved.synthTracks)) (saved.synthTracks as Array<{ id?: string; name?: string }>).slice(3).forEach((track) => {
        if (typeof track.id === "string") addSynthLane(track.name, track.id);
      });
      (saved.pats as number[][][]).forEach((pp, pi) => {
        if (pi >= SCENES) return;
        pp.forEach((row, ri) => { if (ri < 8) row.forEach((v, ci) => { if (ci < STEPS) allPats[pi][ri][ci] = !!v; }); });
      });
      if (saved.vels) (saved.vels as number[][][]).forEach((pp, pi) => {
        if (pi >= SCENES) return;
        pp.forEach((row, ri) => { if (ri < 8) row.forEach((v, ci) => { if (ci < STEPS) allVels[pi][ri][ci] = v; }); });
      });
      if (saved.dp) (saved.dp as Partial<DrumP>[]).forEach((d, i) => { if (i < 8) Object.assign(dp[i], d); });
      // pre-v13 the title lived in its own localStorage key, outside the project
      if (typeof saved.title === "string") song.title = (saved.title as string).slice(0, 48) || "Untitled";
      else song.title = (localStorage.getItem("vv_studio_name") || song.title).slice(0, 48);
      if (saved.bpm) transport.bpm = saved.bpm as number;
      transport.swing = Math.max(0, Math.min(0.6, Number(saved.swing) || 0));
      // v4 projects carry a single curPat; v5 carries clipSel + per-track clipPlay.
      const sel = typeof saved.clipSel === "number" ? saved.clipSel : typeof saved.curPat === "number" ? saved.curPat : null;
      if (sel !== null) {
        clip.sel = Math.max(0, Math.min(SCENES - 1, sel));
        TRACKS.forEach((t) => { clip.play[t] = clip.sel; });
      }
      if (saved.clipPlay && typeof saved.clipPlay === "object") {
        const incoming = saved.clipPlay as Record<string, number | null>;
        TRACKS.forEach((t) => {
          const v = incoming[t] ?? (t === "bass" || t === "lead" || t === "harmony" ? incoming.synth : undefined);
          if (v === null) clip.play[t] = null;
          else if (typeof v === "number") clip.play[t] = Math.max(0, Math.min(SCENES - 1, v));
        });
      }
      if (saved.synthNotes) {
        (saved.synthNotes as VNote[][]).forEach((notes, i) => {
          if (i >= SCENES || !Array.isArray(notes)) return;
          synthNotes[i] = notes
            .filter((n) => n && typeof n.note === "string" && typeof n.step === "number")
            .map((n) => ({ note: n.note, step: n.step % STEPS, len: Math.max(0.25, Math.min(STEPS, n.len || 1)), vel: Math.max(1, Math.min(127, n.vel || 100)), accent: !!n.accent, slide: !!n.slide }));
        });
      } else if (saved.synthPats) {
        // v5 and older stored a 12-row on/off grid — convert to 1-step notes.
        (saved.synthPats as number[][][]).forEach((pp, pi) => {
          if (pi >= SCENES) return;
          const notes: VNote[] = [];
          pp.forEach((row, ri) => {
            if (ri >= PIANO_NOTES.length) return;
            row.forEach((v, ci) => { if (v && ci < STEPS) notes.push({ note: PIANO_NOTES[ri], step: ci, len: 1, vel: 100 }); });
          });
          synthNotes[pi] = notes;
        });
      }
      if (saved.synthLaneNotes && typeof saved.synthLaneNotes === "object") {
        const incoming = saved.synthLaneNotes as Partial<Record<SynthLane, VNote[][]>>;
        SYNTH_LANES.forEach((lane) => incoming[lane]?.forEach((notes, i) => {
          if (i >= SCENES || !Array.isArray(notes)) return;
          synthLaneNotes[lane][i] = notes.filter((n) => n && typeof n.note === "string" && typeof n.step === "number").map((n) => ({
            note: n.note, step: Math.max(0, Math.min(STEPS - 0.25, n.step)), len: Math.max(0.25, Math.min(STEPS, n.len || 1)),
            vel: Math.max(1, Math.min(127, n.vel || 100)), accent: !!n.accent, slide: !!n.slide,
          }));
        }));
      } else {
        synthLaneNotes.bass = synthNotes;
      }
      if (saved.vsynth && typeof saved.vsynth === "object") {
        const incoming = saved.vsynth as Partial<VPatch>;
        (Object.keys(incoming) as Array<keyof VPatch>).forEach((key) => {
          const value = incoming[key];
          if (value === undefined) return;
          if (Array.isArray(value)) (vsynthPatch[key] as unknown[]) = JSON.parse(JSON.stringify(value));
          else if (typeof value === "object" && value !== null) Object.assign(vsynthPatch[key] as object, value);
          else (vsynthPatch[key] as unknown) = value;
        });
      }
      if (saved.synthPatches && typeof saved.synthPatches === "object") {
        const incoming = saved.synthPatches as Partial<Record<SynthLane, VPatch>>;
        SYNTH_LANES.forEach((lane) => { if (incoming[lane]) Object.assign(synthPatches[lane], JSON.parse(JSON.stringify(incoming[lane]))); });
      }
      if (Array.isArray(saved.patternLengths)) (saved.patternLengths as number[]).forEach((value, i) => {
        if (i < SCENES) patternLengths[i] = [4, 8, 12, 16, 24, 32].includes(value) ? value : 16;
      });
      if (Array.isArray(saved.patternDivisions)) (saved.patternDivisions as number[]).forEach((value, i) => {
        if (i < SCENES) patternDivisions[i] = [3, 4, 6, 8, 12, 16].includes(value) ? value : 4;
      });
      // v12 per-lane settings. Absent in older projects, which then read as
      // "follow the scene" — exactly the pre-polymeter behaviour.
      if (Array.isArray(saved.laneLengths)) (saved.laneLengths as number[][]).forEach((row, i) => {
        if (i < SCENES && Array.isArray(row)) row.forEach((v, r) => { if (r < DRUMS.length) laneLengths[i][r] = Math.max(0, Math.min(STEPS, Number(v) || 0)); });
      });
      if (Array.isArray(saved.laneRates)) (saved.laneRates as number[][]).forEach((row, i) => {
        if (i < SCENES && Array.isArray(row)) row.forEach((v, r) => { if (r < DRUMS.length) laneRates[i][r] = LANE_RATES.includes(Number(v)) ? Number(v) : 0; });
      });
      if (Array.isArray(saved.laneVoices)) (saved.laneVoices as string[]).forEach((v, r) => {
        if (r < DRUMS.length) laneVoices[r] = v === "glitch" ? "glitch" : "auto";
      });
      if (Array.isArray(saved.laneSends)) (saved.laneSends as Array<{ echo?: number; space?: number; pan?: number }>).forEach((v, r) => {
        if (r < DRUMS.length && v) {
          laneSends[r].echo = Number(v.echo) || 0; laneSends[r].space = Number(v.space) || 0;
          laneSends[r].pan = Math.max(-1, Math.min(1, Number(v.pan) || 0));
        }
      });
      if (saved.mix && typeof saved.mix === "object") applyMixState(saved.mix as Partial<typeof mixState>);
      if (saved.arrangement && typeof saved.arrangement === "object") {
        const incoming = saved.arrangement as Partial<Record<ArrangeTrackId | "synth", ArrangeBlock[]>>;
        ARRANGE_TRACKS.forEach((track) => {
          const legacySynth = track === "bass" || track === "lead" || track === "harmony" ? incoming.synth : undefined;
          const blocks = incoming[track] ?? legacySynth;
          if (Array.isArray(blocks)) {
            // pre-v9 blocks were sequential (no startBar) — migrate to
            // cumulative positions on the shared timeline
            let cursor = 0;
            arrangement[track] = blocks
              .filter((b) => b && typeof b.scene === "number" && typeof b.bars === "number")
              .map((b) => {
                const bars = Math.max(1, Math.min(128, b.bars));
                const startBar = typeof b.startBar === "number" ? Math.max(0, b.startBar) : cursor;
                cursor = startBar + bars;
                return {
                  id: typeof b.id === "string" && b.id ? b.id : createArrangeBlock(0, 0).id,
                  scene: Math.max(0, Math.min(SCENES - 1, b.scene)), bars, startBar,
                  offset: Math.max(0, Number(b.offset) || 0), loop: b.loop !== false,
                  automation: Array.isArray(b.automation) ? b.automation.filter((r) => r && typeof r.from === "number" && typeof r.to === "number").map((r) => ({ ...r })) : [],
                };
              });
          }
        });
      } else if (saved.songChain) {
        // v6 and older: one shared scene per slot, forced onto every track.
        // Give each track its own equivalent 1-bar-per-slot arrangement so
        // old songs still play back the same way until edited further.
        const chain = saved.songChain as number[];
        ARRANGE_TRACKS.forEach((track) => {
          arrangement[track] = chain.map((scene, i) => createArrangeBlock(Math.max(0, Math.min(SCENES - 1, Number(scene) || 0)), i));
        });
      }
      if (Array.isArray(saved.audioTracks)) {
        audioTracks.splice(0, audioTracks.length, ...(saved.audioTracks as typeof audioTracks).map((track) => ({ ...track, clips: Array.isArray(track.clips) ? track.clips.map((item) => {
          const { key, ...rest } = item as typeof item & { key?: string };
          if (!rest.data && typeof key === "string") awaited.clips.set(clipKey(track.id, rest.id), key);
          return rest;
        }) : [] })));
      }
      if (Array.isArray(saved.sections)) sections.splice(0, sections.length, ...(saved.sections as Array<{ bar: number; name: string }>).filter((s) => typeof s?.bar === "number" && typeof s?.name === "string").map((s) => ({ bar: Math.max(0, Math.floor(s.bar)), name: s.name.slice(0, 60) })));
      if (saved.songLoop && typeof saved.songLoop === "object") {
        const incoming = saved.songLoop as Partial<typeof songLoop>;
        songLoop.on = !!incoming.on;
        if (typeof incoming.startBar === "number") songLoop.startBar = Math.max(0, incoming.startBar);
        if (typeof incoming.endBar === "number") songLoop.endBar = Math.max(songLoop.startBar + 1, incoming.endBar);
      }
      if (typeof saved.songMode === "boolean") transport.songMode = saved.songMode;
      if (typeof saved.quantizeGrid === "number" && [0, 4, 8, 16, 32, 64].includes(saved.quantizeGrid)) transport.quantizeGrid = saved.quantizeGrid;
      if (typeof saved.metroVolume === "number") transport.metroVolume = Math.max(0, Math.min(1, saved.metroVolume));
      if (saved.sampleParams) (saved.sampleParams as Partial<SamplerP>[]).forEach((p, i) => { if (i < PAD_COUNT) Object.assign(sampleParams[i], p); });
      if (saved.samplePool && saved.sampleRefs) {
        const pool = saved.samplePool as string[], refs = saved.sampleRefs as number[];
        refs.forEach((ref, i) => { if (i < PAD_COUNT) sampleData[i] = ref >= 0 ? pool[ref] ?? null : null; });
      } else if (Array.isArray(saved.sampleKeys)) {
        (saved.sampleKeys as Array<string | null>).forEach((key, i) => {
          if (i >= PAD_COUNT) return;
          sampleData[i] = null; sampleBuffers[i] = null;
          if (typeof key === "string") awaited.pads.set(i, key);
        });
      } else if (saved.sampleData) {
        (saved.sampleData as Array<string | null>).forEach((v, i) => { if (i < PAD_COUNT) sampleData[i] = v; });
      }
      if (saved.padLayers) (saved.padLayers as PadLayer[][]).forEach((ls, i) => {
        if (i >= PAD_COUNT || !Array.isArray(ls)) return;
        padLayers[i] = ls.slice(0, PAD_LAYER_MAX).map((l) => ({
          data: l.data ?? null, name: l.name ?? "", tune: Number(l.tune) || 0, gain: Number(l.gain) || 1,
          velLo: Math.max(0, Math.min(127, Number(l.velLo) || 0)), velHi: Math.max(0, Math.min(127, Number(l.velHi ?? 127))),
        }));
        padLayerBuffers[i] = padLayers[i].map(() => null);
        padLayers[i].forEach((l, j) => {
          const key = (ls[j] as PadLayer & { key?: string }).key;
          if (l.data) void hydratePadLayer(i, j);
          else if (typeof key === "string") awaited.layers.set(`${i}/${j}`, key);
        });
      });
      if (saved.padLayerMode) (saved.padLayerMode as PadLayerMode[]).forEach((m, i) => {
        if (i < PAD_COUNT && ["velocity", "roundrobin", "random", "layered"].includes(m)) padLayerMode[i] = m;
      });
      if (saved.fx) Object.assign(fx, saved.fx as object);
      if (saved.padEvents) (saved.padEvents as PadEvent[][]).forEach((events, i) => {
        if (i < SCENES) padEvents[i] = events.map((event) => ({ ...event }));
      });
      if (saved.mpc) Object.assign(mpc, saved.mpc as object);
      if (saved.rackState) {
        const incoming = saved.rackState as Partial<RackState>;
        Object.assign(rackState, incoming);
        rackState.devices = { ...rackState.devices, ...(incoming.devices ?? {}) };
      }
    } else if (Array.isArray(saved) && saved.length === 8) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < STEPS; c++) allPats[0][r][c] = !!saved[r][c];
    }
    soundsReady = restoreSounds();
  } catch { /* ignore */ }
}
export function pendingProjectStore(mode: "get" | "put", value?: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("vishamp", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("projects");
    request.onblocked = () => reject(new Error("Project storage is blocked"));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction("projects", "readwrite"), store = tx.objectStore("projects");
      if (mode === "put") store.put(value, "pending");
      else {
        const get = store.get("pending");
        get.onsuccess = () => {
          const result = (get.result as Record<string, unknown> | undefined) ?? null;
          if (result) store.delete("pending");
          resolve(result);
        };
        get.onerror = () => reject(get.error);
      }
      tx.oncomplete = () => { db.close(); if (mode === "put") resolve(null); };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    };
  });
}
