// VishAmp shared data model. All mutable project state lives here so the
// engine, persistence and UI modules can share it without circular imports.

import { initPatch } from "./vsynth";
import type { VPatch } from "./vsynth";

// ─── Types ───────────────────────────────────────────────────────────────────
export interface DrumP {
  pitch: number;      // tone start Hz
  pitchEnd: number;   // tone end Hz
  decay: number;      // seconds
  filter: number;     // noise HPF/BPF Hz
  toneLevel: number;  // 0–1 tone layer mix (snare, rim)
  spread: number;     // clap stagger ms
  drive?: number;     // 0–1 waveshaper grit (v12; kick also gains a square sub-layer)
}
export interface ParamSpec {
  key: keyof DrumP; label: string; min: number; max: number; step: number; unit?: string;
}
export interface SamplerP {
  name: string;
  tune: number;
  start: number;
  end: number;
  reverse: boolean;
  filter: number;
  attack: number;
  decay: number;
  choke: number;
  loop: boolean;
  warp: boolean;
  sourceBpm: number;
}
export interface PadEvent {
  pad: number;
  step: number;
  velocity: number;
  offset: number;
  probability: number;
  ratchets: number;
}
export interface MpcState {
  bank: number;
  selectedPad: number;
  fullLevel: boolean;
  sixteenLevels: boolean;
  levelMode: "velocity" | "pitch" | "filter" | "start";
  noteRepeat: boolean;
  repeatDivision: number;
  quantize: number;
  quantizeStrength: number;
  recording: boolean;
  overdub: boolean;
  padMute: boolean[];
  padSolo: boolean[];
}
export interface RackState {
  grooveTiming: number;
  grooveVelocity: number;
  grooveRandom: number;
  noteEcho: number;
  echoDecay: number;
  glitch: number;
  macros: number[];
  devices: Record<string, boolean>;
}
export interface VNote {
  note: string;   // e.g. "D#4"
  step: number;   // 0–15 start step
  len: number;    // steps, ≥1
  vel: number;    // 1–127
  accent?: boolean;
  slide?: boolean;
}
export type SynthLane = string;
export const SYNTH_LANES: SynthLane[] = ["bass", "lead", "harmony"];
export const SYNTH_LANE_LABELS: Record<SynthLane, string> = { bass: "Bass", lead: "Lead", harmony: "Harmony" };
export interface AudioArrangeClip { id: string; name: string; data: string; startBar: number; bars: number; duration: number; offset: number; gain: number; }
export interface AudioArrangeTrack { id: string; name: string; clips: AudioArrangeClip[]; }
export interface HistoryState {
  bpm?: number;
  title?: string;
  pats: boolean[][][];
  vels: number[][][];
  synthLaneNotes?: Record<SynthLane, VNote[][]>;
  synthPatches?: Record<SynthLane, VPatch>;
  synthTracks?: Array<{ id: SynthLane; name: string }>;
  patternLengths?: number[];
  patternDivisions?: number[];
  laneLengths?: number[][];
  laneRates?: number[][];
  padEvents: PadEvent[][];
  sampleParams: SamplerP[];
  sampleData: Array<string | null>;
  padLayers?: PadLayer[][];
  padLayerMode?: PadLayerMode[];
  dp?: DrumP[];
  laneVoices?: LaneVoice[];
  laneSends?: Array<{ echo: number; space: number; pan: number }>;
  songLoop?: { on: boolean; startBar: number; endBar: number };
  swing?: number;
  arrangement: Record<ArrangeTrackId, ArrangeBlock[]>;
  sections?: SongSection[];
  audioTracks?: AudioArrangeTrack[];
  fx: FxState;
  rackState: RackState;
  vsynth: VPatch;
  mix?: MixState;
}
export interface MixState {
  channelLevels: number[];
  synthLevel: number;
  masterLevel: number;
  power: boolean;
  mute: boolean[];
  solo: boolean[];
}
export interface FxState {
  low: number;
  mid: number;
  high: number;
  compThreshold: number;
  compRatio: number;
  limiter: number;
  reverb: number;
  delayTime: number;
  delayFeedback: number;
  delayMix: number;
  // CV-80 master chain (v11). Optional so pre-v11 projects load with the
  // drive bypassed and the echo/space at their default character.
  drive?: number;
  echoDamp?: number;
  echoWow?: number;
  spaceSize?: number;
  // FX parity pass (v22): Reason The Echo / Scream 4 / RV7000 / MClass ideas.
  // All optional so pre-v22 projects sound exactly as before.
  echoSync?: "free" | "1/16" | "1/8T" | "1/8" | "1/8D" | "1/4" | "1/4D";
  echoPingPong?: boolean;
  echoDuck?: number;        // 0–1, live playback only (needs an envelope follower)
  driveType?: "tube" | "tape" | "fuzz" | "fold" | "digital";
  driveBody?: number;       // 0–1 resonant body after the shaper
  spaceType?: "hall" | "plate" | "room" | "spring" | "file";
  spaceTone?: number;       // low-pass on the wet return, Hz
  spaceIr?: string | null;  // uploaded impulse as a data URL when spaceType is "file"
  spaceIrName?: string;
  limiterSoft?: boolean;    // tanh soft clip at the ceiling after the limiter
}

// ─── Constants ───────────────────────────────────────────────────────────────
export const STEPS = 32;
export const DEFAULT_STEPS = 16;
// 16 pattern slots (CV-80 parity). Pre-v13 projects carry 8 and load into the
// first eight — every restore path is bounded by `i < SCENES`.
export const SCENES = 16;
export const SCENE_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"];
export const DRUMS = ["Kick", "Snare", "HH Cl", "HH Op", "Clap", "Tom", "Rim", "Crash"];
export const PAD_COUNT = 64;
export const PAD_BANK_SIZE = 16;
// Legacy 12-note grid rows (v5 and older projects) — kept for migration only.
export const PIANO_NOTES = ["B4", "A#4", "A4", "G#4", "G4", "F#4", "F4", "E4", "D#4", "D4", "C#4", "C4"];
// Piano-roll rows, top to bottom: B5 down to C3 (3 octaves).
export const ROLL_NOTES: string[] = (() => {
  const semis = ["B", "A#", "A", "G#", "G", "F#", "F", "E", "D#", "D", "C#", "C"];
  const rows: string[] = [];
  for (let oct = 5; oct >= 3; oct--) semis.forEach((s) => rows.push(`${s}${oct}`));
  return rows;
})();

// ─── Drum defaults & param specs ─────────────────────────────────────────────
export const DP_DEF: DrumP[] = [
  { pitch: 150, pitchEnd: 50,  decay: 0.50, filter: 0,    toneLevel: 0,   spread: 0  }, // Kick
  { pitch: 180, pitchEnd: 180, decay: 0.18, filter: 500,  toneLevel: 0.3, spread: 0  }, // Snare
  { pitch: 0,   pitchEnd: 0,   decay: 0.08, filter: 8000, toneLevel: 0,   spread: 0  }, // HH Cl
  { pitch: 0,   pitchEnd: 0,   decay: 0.30, filter: 5000, toneLevel: 0,   spread: 0  }, // HH Op
  { pitch: 0,   pitchEnd: 0,   decay: 0.06, filter: 1200, toneLevel: 0,   spread: 25 }, // Clap
  { pitch: 120, pitchEnd: 60,  decay: 0.40, filter: 0,    toneLevel: 0,   spread: 0  }, // Tom
  { pitch: 400, pitchEnd: 400, decay: 0.06, filter: 5000, toneLevel: 0.4, spread: 0  }, // Rim
  { pitch: 0,   pitchEnd: 0,   decay: 1.20, filter: 3000, toneLevel: 0,   spread: 0  }, // Crash
];
export const dp: DrumP[] = DP_DEF.map((d) => ({ ...d }));

export const DP_SPECS: ParamSpec[][] = [
  [{ key:"pitch",    label:"Punch",  min:40,   max:400,   step:5,    unit:"Hz" },
   { key:"pitchEnd", label:"Body",   min:20,   max:150,   step:5,    unit:"Hz" },
   { key:"decay",    label:"Decay",  min:0.1,  max:2.0,   step:0.05, unit:"s"  },
   { key:"drive",    label:"Drive",  min:0,    max:1,     step:0.02            }],
  [{ key:"filter",    label:"Snap",   min:200,  max:5000,  step:50,   unit:"Hz" },
   { key:"decay",     label:"Decay",  min:0.05, max:0.5,   step:0.01, unit:"s"  },
   { key:"toneLevel", label:"Body",   min:0,    max:1,     step:0.05            },
   { key:"drive",     label:"Drive",  min:0,    max:1,     step:0.02            }],
  [{ key:"filter", label:"Bite",  min:4000, max:18000, step:200,  unit:"Hz" },
   { key:"decay",  label:"Decay", min:0.01, max:0.25,  step:0.005,unit:"s"  }],
  [{ key:"filter", label:"Bite",  min:2000, max:12000, step:200,  unit:"Hz" },
   { key:"decay",  label:"Decay", min:0.1,  max:1.2,   step:0.02, unit:"s"  }],
  [{ key:"filter", label:"Crack",  min:500,  max:5000,  step:100,  unit:"Hz" },
   { key:"decay",  label:"Decay",  min:0.02, max:0.2,   step:0.005,unit:"s"  },
   { key:"spread", label:"Spread", min:0,    max:40,    step:2,    unit:"ms" }],
  [{ key:"pitch",    label:"High",  min:60,  max:400, step:5,    unit:"Hz" },
   { key:"pitchEnd", label:"Low",   min:30,  max:200, step:5,    unit:"Hz" },
   { key:"decay",    label:"Decay", min:0.1, max:1.5, step:0.05, unit:"s"  }],
  [{ key:"pitch",     label:"Tone",  min:200, max:800,  step:20,   unit:"Hz" },
   { key:"toneLevel", label:"Body",  min:0,   max:1,    step:0.05            },
   { key:"decay",     label:"Decay", min:0.02,max:0.15, step:0.005,unit:"s"  }],
  [{ key:"filter", label:"Tone",  min:1000, max:8000, step:100, unit:"Hz" },
   { key:"decay",  label:"Decay", min:0.3,  max:4.0,  step:0.1, unit:"s"  }],
];

// ─── Transport ───────────────────────────────────────────────────────────────
export const song = { title: "Untitled" };
export const transport = {
  bpm: 120, swing: 0, metro: false, metroVolume: 1, songMode: false,
  // Snap/grid resolution shared by the drum, pad-event and piano-roll
  // editors — 4/8/16 subdivisions per 16-step bar; 0 = Off (free placement,
  // the Cubase-style default for the roll).
  quantizeGrid: 0,
};
export const stepDur = (): number => 60 / transport.bpm / 4;
export const patternStepDur = (scene: number): number => 60 / transport.bpm / (patternDivisions[scene] || 4);

// ─── Session clips ───────────────────────────────────────────────────────────
// Ableton-style: each track (drums grid / MPC pads / synth) plays its own clip,
// chosen from the 8 scenes. `play` null = track stopped. `queued` undefined =
// no change pending; a number or null applies at the next pattern boundary.
export type TrackId = "drums" | "pads" | SynthLane;
export const TRACKS: TrackId[] = ["drums", "pads", "bass", "lead", "harmony"];
export const TRACK_LABELS: Record<TrackId, string> = { drums: "Drum Rack", pads: "Pads", bass: "Bass", lead: "Lead", harmony: "Harmony" };
export const clip = {
  sel: 0,
  quantization: "bar" as "bar" | "beat" | "none",
  play: { drums: 0, pads: 0, bass: 0, lead: 0, harmony: 0 } as Record<TrackId, number | null>,
  queued: { drums: undefined, pads: undefined, bass: undefined, lead: undefined, harmony: undefined } as Record<TrackId, number | null | undefined>,
};

// ─── Arrangement ─────────────────────────────────────────────────────────────
// Ableton-Arrangement-style (C5): each track holds blocks placed on a shared
// bar timeline — explicit startBar, gaps are silence. One global song
// position replaces the old per-track sequential walk.
export type AutomationParam = "cutoff" | "volume" | "reverb";
export interface AutomationRamp { lane: SynthLane | "master"; param: AutomationParam; from: number; to: number; }
export type ArrangeTrackId = "drums" | "pads" | SynthLane;
export const ARRANGE_TRACKS: ArrangeTrackId[] = ["drums", "pads", "bass", "lead", "harmony"];
export const ARRANGE_TRACK_LABELS: Record<ArrangeTrackId, string> = {
  drums: "Drum Rack", pads: "Pads", bass: "Bass", lead: "Lead", harmony: "Harmony",
};
export interface ArrangeBlock {
  id: string;
  scene: number;
  bars: number;
  startBar: number;
  offset?: number;
  loop?: boolean;
  automation?: AutomationRamp[];
}
let arrangeId = 0;
export function createArrangeBlock(scene: number, startBar: number, bars = 1): ArrangeBlock {
  arrangeId++;
  return { id: `clip-${Date.now().toString(36)}-${arrangeId.toString(36)}`, scene, bars, startBar, offset: 0, loop: true, automation: [] };
}
export const arrangement: Record<ArrangeTrackId, ArrangeBlock[]> = { drums: [], pads: [], bass: [], lead: [], harmony: [] };
export const audioTracks: AudioArrangeTrack[] = [];
export const songPos = { bar: 0 };
export const songLoop = { on: false, startBar: 0, endBar: 8 };
/** Named song sections (Reason Blocks / DAW markers): a flag on a bar of the arrangement. */
export interface SongSection { bar: number; name: string }
export const sections: SongSection[] = [];
export function blockAt(track: ArrangeTrackId, bar: number): ArrangeBlock | null {
  let active: ArrangeBlock | null = null;
  arrangement[track].forEach((block) => {
    const withinClip = bar >= block.startBar && bar < block.startBar + block.bars;
    const withinPlayback = block.loop !== false || bar < block.startBar + 1;
    if (withinClip && withinPlayback && (!active || block.startBar >= active.startBar)) active = block;
  });
  return active;
}
export function songEndBar(): number {
  return Math.max(1, ...ARRANGE_TRACKS.map((t) => arrangement[t].reduce((m, b) => Math.max(m, b.startBar + b.bars), 0)), ...audioTracks.flatMap((track) => track.clips.map((clip) => clip.startBar + clip.bars)));
}

// ─── Pattern data ────────────────────────────────────────────────────────────
export const allPats: boolean[][][] = Array.from({ length: SCENES }, () => DRUMS.map(() => new Array(STEPS).fill(false)));
export const allVels: number[][][] = Array.from({ length: SCENES }, () => DRUMS.map(() => new Array(STEPS).fill(100)));
export const synthNotes: VNote[][] = Array.from({ length: SCENES }, () => []);
export const synthLaneNotes: Record<SynthLane, VNote[][]> = {
  bass: synthNotes,
  lead: Array.from({ length: SCENES }, () => []),
  harmony: Array.from({ length: SCENES }, () => []),
};
export const activeSynth = { lane: "bass" as SynthLane };
export const activeSynthNotes = (): VNote[] => synthLaneNotes[activeSynth.lane][clip.sel];
// Pattern length is independent per scene. The current editors remain a
// 16-step surface; shorter patterns are first-class and longer divisions can
// be represented by note lengths and arrangement repeats without breaking
// older projects.
export const patternLengths = Array.from({ length: SCENES }, () => DEFAULT_STEPS);
export const patternDivisions = Array.from({ length: SCENES }, () => 4);

// ─── Per-lane polymeter (v12) ────────────────────────────────────────────────
// Each drum lane may run its own step count and its own rate, so a 5-step hat
// can cycle against a 16-step kick and either can swing in triplets. 0 means
// "follow the scene", which is what every pre-v12 project loads as.
export const LANE_RATES = [2, 3, 4, 6, 12];
export const LANE_RATE_LABELS = ["1/8", "1/8T", "1/16", "1/16T", "1/32T"];
export const laneLengths: number[][] = Array.from({ length: SCENES }, () => DRUMS.map(() => 0));
export const laneRates: number[][] = Array.from({ length: SCENES }, () => DRUMS.map(() => 0));
export const laneLength = (scene: number, r: number): number => laneLengths[scene]?.[r] || patternLengths[scene];
export const laneRate = (scene: number, r: number): number => laneRates[scene]?.[r] || (patternDivisions[scene] || 4);

// Per-lane voice: "auto" keeps the existing sample-else-synth-drum behaviour;
// "glitch" swaps in the LYSERGIC GLT voice. Lane 7 is the glitch lane by
// default — it takes the wider jitter and the ghost hits.
export type LaneVoice = "auto" | "glitch";
export const laneVoices: LaneVoice[] = DRUMS.map(() => "auto");
export const laneSends = DRUMS.map(() => ({ echo: 0, space: 0, pan: 0 }));
export const glitchLane = { row: DRUMS.length - 1 };
export const padEvents: PadEvent[][] = Array.from({ length: SCENES }, () => []);

// ─── Sampler / MPC ───────────────────────────────────────────────────────────
// Poise-style pad layers (C4): up to 3 EXTRA samples per pad beside the main
// one, picked by mode — velocity split, round robin, random, or all at once.
export interface PadLayer { data: string | null; name: string; tune: number; gain: number; velLo: number; velHi: number; }
export type PadLayerMode = "velocity" | "roundrobin" | "random" | "layered";
export const PAD_LAYER_MAX = 3;
export const padLayers: PadLayer[][] = Array.from({ length: PAD_COUNT }, () => []);
export const padLayerBuffers: Array<Array<AudioBuffer | null>> = Array.from({ length: PAD_COUNT }, () => []);
export const padLayerMode: PadLayerMode[] = Array.from({ length: PAD_COUNT }, () => "velocity");

export const sampleParams: SamplerP[] = Array.from({ length: PAD_COUNT }, (_, i) => ({
  name: i < DRUMS.length ? DRUMS[i] : "",
  tune: 0, start: 0, end: 1, reverse: false, filter: 18000,
  attack: 0, decay: 1, choke: i === 2 || i === 3 ? 1 : 0, loop: false, warp: false, sourceBpm: 170,
}));
export const sampleBuffers: Array<AudioBuffer | null> = Array.from({ length: PAD_COUNT }, () => null);
export const sampleData: Array<string | null> = Array.from({ length: PAD_COUNT }, () => null);

export const mpc: MpcState = {
  bank: 0, selectedPad: 0, fullLevel: false, sixteenLevels: false, levelMode: "velocity",
  noteRepeat: false, repeatDivision: 4, quantize: 4, quantizeStrength: 100,
  recording: false, overdub: true,
  padMute: Array.from({ length: PAD_COUNT }, () => false),
  padSolo: Array.from({ length: PAD_COUNT }, () => false),
};
export const rackState: RackState = {
  grooveTiming: 0, grooveVelocity: 0, grooveRandom: 0,
  noteEcho: 0, echoDecay: 0.65, glitch: 0, macros: [0, 0, 0, 0],
  devices: { player: true, drive: true, eq: true, compressor: true, delay: true, reverb: true, limiter: true },
};
export const fx: FxState = {
  low: 0, mid: 0, high: 0,
  compThreshold: -18, compRatio: 3, limiter: -1,
  reverb: 0, delayTime: 0.25, delayFeedback: 0.25, delayMix: 0,
  drive: 0, echoDamp: 2200, echoWow: 0.25, spaceSize: 2.2,
  echoSync: "free", echoPingPong: false, echoDuck: 0, driveType: "tube", driveBody: 0, spaceType: "hall", spaceTone: 9000, spaceIr: null, spaceIrName: "", limiterSoft: false,
};

// ─── Synth ───────────────────────────────────────────────────────────────────
// Three independently editable instruments share the existing VV-1 editor.
// The proxy preserves the old `vsynthPatch` API while switching the editor's
// target when a lane tab changes, avoiding a second synth implementation.
export const synthPatches: Record<SynthLane, VPatch> = {
  bass: initPatch(), lead: initPatch(), harmony: initPatch(),
};
let userLaneId = 0;
export function addSynthLane(name?: string, restoredId?: string): SynthLane {
  userLaneId++;
  const lane = restoredId || `midi-${Date.now().toString(36)}-${userLaneId.toString(36)}`;
  if (SYNTH_LANES.includes(lane)) return lane;
  SYNTH_LANES.push(lane); SYNTH_LANE_LABELS[lane] = name?.trim() || `MIDI ${SYNTH_LANES.length}`; TRACK_LABELS[lane] = SYNTH_LANE_LABELS[lane];
  TRACKS.push(lane); clip.play[lane] = clip.sel; clip.queued[lane] = undefined;
  ARRANGE_TRACKS.push(lane); ARRANGE_TRACK_LABELS[lane] = SYNTH_LANE_LABELS[lane]; arrangement[lane] = [];
  synthLaneNotes[lane] = Array.from({ length: SCENES }, () => []);
  synthPatches[lane] = JSON.parse(JSON.stringify(synthPatches[activeSynth.lane] ?? initPatch())) as VPatch;
  window.dispatchEvent(new CustomEvent("vv-studio-tracks-change"));
  return lane;
}
export function addAudioTrack(name?: string): AudioArrangeTrack {
  const track = { id: `audio-${Date.now().toString(36)}-${audioTracks.length.toString(36)}`, name: name?.trim() || `Audio ${audioTracks.length + 1}`, clips: [] };
  audioTracks.push(track); window.dispatchEvent(new CustomEvent("vv-studio-tracks-change")); return track;
}
export function resetUserTracks(): void {
  SYNTH_LANES.slice(3).forEach((lane) => {
    delete SYNTH_LANE_LABELS[lane]; delete TRACK_LABELS[lane]; delete ARRANGE_TRACK_LABELS[lane]; delete synthLaneNotes[lane]; delete synthPatches[lane]; delete arrangement[lane];
    const trackIndex = TRACKS.indexOf(lane); if (trackIndex >= 0) TRACKS.splice(trackIndex, 1);
    const arrangeIndex = ARRANGE_TRACKS.indexOf(lane); if (arrangeIndex >= 0) ARRANGE_TRACKS.splice(arrangeIndex, 1);
    delete clip.play[lane]; delete clip.queued[lane];
  });
  SYNTH_LANES.splice(3); audioTracks.splice(0); activeSynth.lane = "bass";
  window.dispatchEvent(new CustomEvent("vv-studio-tracks-change"));
}
export const vsynthPatch = new Proxy({} as VPatch, {
  get: (_target, key) => synthPatches[activeSynth.lane][key as keyof VPatch],
  set: (_target, key, value) => { (synthPatches[activeSynth.lane] as unknown as Record<PropertyKey, unknown>)[key] = value; return true; },
  ownKeys: () => Reflect.ownKeys(synthPatches[activeSynth.lane]),
  getOwnPropertyDescriptor: (_target, key) => ({ configurable: true, enumerable: true, writable: true, value: synthPatches[activeSynth.lane][key as keyof VPatch] }),
});

// ─── Mixer ───────────────────────────────────────────────────────────────────
export const mute = new Array(8).fill(false);
export const solo = new Array(8).fill(false);
export const mixState: MixState = {
  channelLevels: Array(8).fill(0.8),
  synthLevel: 0.7,
  masterLevel: 0.8,
  power: true,
  mute,
  solo,
};
export function audible(r: number): boolean { const s = solo.some(Boolean); return !mute[r] && (!s || solo[r]); }
