// Tiny declarative calculator framework for the /site tool pages.
// Each calc is a spec; we render a form + live result. All output is set via
// textContent (no innerHTML of computed/user data) — XSS-safe by construction.
import { trackExport } from "./pro";
import { tickText } from "./tick";
import { announce, askReplace, copyText, persistFields, resultText, showUndo, visibleScope, watchFields, type Values } from "./ux";

export interface Field {
  id: string;
  label: string;
  def?: string;
  step?: string;
  min?: string;
}
export interface CalcOutput {
  rows: [value: string, label: string][];
  warn?: string;
}
export interface CalcSpec {
  id: string;
  title: string;
  blurb?: string;
  fields: Field[];
  compute: (v: Record<string, number>) => CalcOutput | null;
}

function num(v: string): number {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

export function mountCalcs(root: HTMLElement, specs: CalcSpec[]) {
  watchFields();
  for (const spec of specs) {
    const sec = document.createElement("section");
    sec.className = "calc";
    sec.id = spec.id;

    const h = document.createElement("h2");
    h.textContent = spec.title;
    sec.append(h);

    if (spec.blurb) {
      const p = document.createElement("p");
      p.className = "calc-blurb";
      p.textContent = spec.blurb;
      sec.append(p);
    }

    const fields = document.createElement("div");
    fields.className = "calc-fields";
    const inputs: Record<string, HTMLInputElement> = {};
    for (const f of spec.fields) {
      const wrap = document.createElement("div");
      wrap.className = "field";
      const label = document.createElement("label");
      const id = `${spec.id}-${f.id}`;
      label.htmlFor = id;
      label.textContent = f.label;
      const input = document.createElement("input");
      input.type = "number";
      input.inputMode = "decimal";
      input.id = id;
      if (f.step) input.step = f.step;
      if (f.min !== undefined) input.min = f.min;
      if (f.def !== undefined) input.defaultValue = f.def;
      inputs[f.id] = input;
      wrap.append(label, input);
      fields.append(wrap);
    }
    sec.append(fields);

    const result = document.createElement("div");
    result.className = "result calc-result";
    result.setAttribute("aria-live", "polite");
    sec.append(result);

    // Row cells persist across recomputes (rather than being rebuilt from
    // scratch) so a changed value can tick in place instead of just appearing.
    let rowEls: { n: HTMLDivElement; l: HTMLDivElement }[] = [];

    const run = () => {
      const vals: Record<string, number> = {};
      for (const f of spec.fields) vals[f.id] = num(inputs[f.id].value);
      const o = spec.compute(vals);
      if (!o) {
        result.textContent = "";
        rowEls = [];
        return;
      }
      let grid = result.querySelector<HTMLDivElement>(".stat-grid");
      if (!grid || rowEls.length !== o.rows.length) {
        result.textContent = "";
        grid = document.createElement("div");
        grid.className = "stat-grid";
        rowEls = o.rows.map(() => {
          const d = document.createElement("div");
          d.className = "stat";
          const a = document.createElement("div");
          a.className = "n";
          const b = document.createElement("div");
          b.className = "l";
          d.append(a, b);
          grid!.append(d);
          return { n: a, l: b };
        });
        result.append(grid);
      }
      o.rows.forEach(([n, l], i) => {
        rowEls[i].l.textContent = l;
        tickText(rowEls[i].n, n);
      });
      result.querySelector(".warn")?.remove();
      if (o.warn) {
        const w = document.createElement("p");
        w.className = "warn";
        w.textContent = o.warn;
        result.append(w);
      }
    };

    fields.addEventListener("input", () => { sec.dataset.touched = "1"; run(); });
    root.append(sec);
    run();
  }

  const target = document.getElementById(location.hash.slice(1));
  if (target) requestAnimationFrame(() => target.scrollIntoView());
}

// Shared helpers (importing these into a single-use tool module forces Astro to
// bundle that tool to an external 'self' chunk instead of inlining it — which
// the strict CSP would block).
export const auFmt = (n: number, max = 2) =>
  n.toLocaleString("en-AU", { maximumFractionDigits: max });

export function download(filename: string, href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  if (href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(href), 1500);
}

// ── Unit converter ──────────────────────────────────────────────────────────
// Kept in this shared module (not the convert page) so Astro bundles it to an
// external /_astro chunk — the strict CSP only allows 'self' scripts, never
// inlined ones.

// Factor = value of one unit in the category's base unit. Temperature and
// Currency are special-cased in convert() (offsets / live rates).
const UNITS: Record<string, Record<string, number>> = {
  Length: { mm: 1, cm: 10, m: 1000, km: 1e6, "µm": 0.001, in: 25.4, ft: 304.8, yd: 914.4, mi: 1609344, nmi: 1852000 },
  Area: {
    "mm²": 1e-6, "cm²": 1e-4, "m²": 1, ha: 1e4, "km²": 1e6,
    "in²": 0.00064516, "ft²": 0.09290304, "yd²": 0.83612736, acre: 4046.8564224,
  },
  Volume: {
    mL: 0.001, cL: 0.01, L: 1, "m³": 1000, tsp: 0.00492892, tbsp: 0.0147868,
    cup: 0.25, "fl oz": 0.0295735, "pt US": 0.473176, "qt US": 0.946353,
    "gal US": 3.785411784, "gal UK": 4.54609, "ft³": 28.316846592,
  },
  Mass: { mg: 0.001, g: 1, kg: 1000, t: 1e6, oz: 28.349523125, lb: 453.59237, st: 6350.29318 },
  Temperature: { "°C": 1, "°F": 1, K: 1 },
  Speed: { "m/s": 1, "km/h": 0.2777778, mph: 0.44704, knot: 0.5144444, "ft/s": 0.3048 },
  Pressure: { Pa: 1, kPa: 1000, bar: 1e5, psi: 6894.757, atm: 101325, mmHg: 133.322 },
  Power: { W: 1, kW: 1000, MW: 1e6, hp: 745.7 },
  Energy: { J: 1, kJ: 1000, Wh: 3600, kWh: 3.6e6, cal: 4.184, kcal: 4184, BTU: 1055.06 },
  Data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1.099511628e12, bit: 0.125 },
  Time: { ms: 0.001, s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
  Angle: { deg: 1, rad: 57.2957795, grad: 0.9, turn: 360 },
  Frequency: { Hz: 1, kHz: 1000, MHz: 1e6, GHz: 1e9, rpm: 0.01666667 },
  Force: { N: 1, kN: 1000, kgf: 9.80665, lbf: 4.4482216 },
  Torque: { "N·m": 1, "kgf·m": 9.80665, "lbf·ft": 1.3558180 },
  Currency: { AUD: 1, USD: 1, EUR: 1, GBP: 1, NZD: 1, JPY: 1, CNY: 1, INR: 1, CAD: 1, SGD: 1, CHF: 1, HKD: 1, THB: 1, IDR: 1 },
};

const TEMP_TO_C: Record<string, (x: number) => number> = {
  "°C": (x) => x, "°F": (x) => ((x - 32) * 5) / 9, K: (x) => x - 273.15,
};
const TEMP_FROM_C: Record<string, (x: number) => number> = {
  "°C": (x) => x, "°F": (x) => (x * 9) / 5 + 32, K: (x) => x + 273.15,
};

const cfmt = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString("en-AU", { maximumFractionDigits: 6 }) : "—";

export function initConverter() {
  const g = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const catEl = g<HTMLSelectElement>("cat");
  const valEl = g<HTMLInputElement>("val");
  const fromEl = g<HTMLSelectElement>("from");
  const toEl = g<HTMLSelectElement>("to");
  const outEl = g<HTMLDivElement>("out");
  if (!catEl || !valEl || !fromEl || !toEl || !outEl) return;

  const fill = () => {
    const units = Object.keys(UNITS[catEl.value]);
    for (const sel of [fromEl, toEl]) {
      sel.textContent = "";
      for (const u of units) {
        const o = document.createElement("option");
        o.value = u;
        o.textContent = u;
        sel.append(o);
      }
    }
    fromEl.selectedIndex = 0;
    toEl.selectedIndex = Math.min(1, units.length - 1);
  };

  let fxLoaded = false;
  const loadFx = () => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("fx"))))
      .then((d: { rates?: Record<string, number> }) => {
        const rates = d.rates;
        if (!rates) return;
        for (const code of Object.keys(UNITS.Currency)) {
          if (rates[code]) UNITS.Currency[code] = 1 / rates[code]; // base-USD value of one unit
        }
        UNITS.Currency.USD = 1;
        fxLoaded = true;
        if (catEl.value === "Currency") convert();
      })
      .catch(() => { if (catEl.value === "Currency" && !fxLoaded) outEl.textContent = "Exchange rates unavailable — try again later."; });
  };

  watchFields();
  const convert = () => {
    const cat = catEl.value;
    const v = parseFloat(valEl.value);
    if (!Number.isFinite(v)) { outEl.textContent = "—"; return; }
    if (cat === "Temperature") {
      const toC = TEMP_TO_C[fromEl.value], fromC = TEMP_FROM_C[toEl.value];
      if (!toC || !fromC) { outEl.textContent = "—"; return; }
      outEl.textContent = `${cfmt(v)} ${fromEl.value} = ${cfmt(fromC(toC(v)))} ${toEl.value}`;
      return;
    }
    if (cat === "Currency" && !fxLoaded) { outEl.textContent = "Loading exchange rates…"; loadFx(); return; }
    const table = UNITS[cat];
    const from = table[fromEl.value], to = table[toEl.value];
    if (!from || !to) { outEl.textContent = "—"; return; }
    outEl.textContent = `${cfmt(v)} ${fromEl.value} = ${cfmt((v * from) / to)} ${toEl.value}`;
  };

  for (const c of Object.keys(UNITS)) {
    const o = document.createElement("option");
    o.value = c;
    o.textContent = c;
    catEl.append(o);
  }
  const query = new URLSearchParams(location.search);
  const requested = query.get("type");
  if (requested && requested in UNITS) catEl.value = requested;
  catEl.addEventListener("change", () => { fill(); convert(); });
  [valEl, fromEl, toEl].forEach((el) => el.addEventListener("input", convert));
  g<HTMLButtonElement>("swap").addEventListener("click", () => {
    const a = fromEl.value;
    fromEl.value = toEl.value;
    toEl.value = a;
    convert();
  });

  const state = () => ({ type: catEl.value, value: valEl.value, from: fromEl.value, to: toEl.value });
  const restore = (s: ReturnType<typeof state>) => {
    catEl.value = s.type;
    fill();
    valEl.value = s.value;
    fromEl.value = s.from;
    toEl.value = s.to;
    convert();
  };
  document.getElementById("copy-result")?.addEventListener("click", () => {
    if (!outEl.textContent?.includes("=")) { announce("There is no result to copy yet."); return; }
    void copyText(`${catEl.value}: ${outEl.textContent}`);
  });
  document.getElementById("copy-link")?.addEventListener("click", () =>
    void copyText(`${location.origin}${location.pathname}?${new URLSearchParams(state())}`, "Link copied."));
  document.getElementById("reset")?.addEventListener("click", () => {
    const before = state();
    catEl.selectedIndex = 0;
    fill();
    valEl.value = "1";
    convert();
    showUndo("Converter reset.", () => restore(before), { watch: catEl.closest(".tool") });
  });

  fill();
  if (query.has("value")) valEl.value = query.get("value") ?? "1";
  for (const [el, name] of [[fromEl, "from"], [toEl, "to"]] as const) {
    const unit = query.get(name);
    if (unit && unit in UNITS[catEl.value]) el.value = unit;
  }
  convert();
  loadFx(); // warm the cached rates so Currency is ready when selected
}

// Build a plain-text summary of every calculator's current result (for email).
export function summarize(root: HTMLElement, title: string): string {
  const lines = [`${title} — vishvaddi.com`, ""];
  root.querySelectorAll(".calc").forEach((sec) => {
    const h = sec.querySelector("h2")?.textContent ?? "";
    const stats: string[] = [];
    sec.querySelectorAll(".stat").forEach((s) => {
      const n = s.querySelector(".n")?.textContent ?? "";
      const l = s.querySelector(".l")?.textContent ?? "";
      if (n) stats.push(`${l}: ${n}`);
    });
    if (stats.length) lines.push(`${h} — ${stats.join("; ")}`);
  });
  lines.push("", location.href);
  return lines.join("\n");
}

// Wire the action row for a calc page.
// `gatePrint` is opt-in per page (only charge-rate brands its print per the Pro
// contract — geometry/materials/fitness print plain) so the shared helper
// stays unbranded by default for every other caller.
export function wireActions(
  root: HTMLElement,
  title: string,
  gatePrint?: (run: () => void, anchor: HTMLElement) => void,
  options: { persist?: string; onReset?: () => void } = {},
) {
  watchFields();
  const persisted = options.persist ? persistFields(root, options.persist) : null;
  let edited: HTMLElement | null = null;
  root.addEventListener("input", (event) => { edited = (event.target as HTMLElement).closest<HTMLElement>(".calc"); });
  document.getElementById("copy-result")?.addEventListener("click", () => void copyText(resultText(root, title)));
  document.getElementById("copy-link")?.addEventListener("click", () => void copyText(calcLink(root, edited), "Link copied."));
  document.getElementById("reset")?.addEventListener("click", () => persisted?.reset(undefined, options.onReset));
  const print = document.getElementById("print");
  const email = document.getElementById("email");
  if (print) print.addEventListener("click", () => {
    if (gatePrint) return gatePrint(() => window.print(), print);
    if (options.persist) trackExport();
    window.print();
  });
  email?.addEventListener("click", () => {
    location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(summarize(root, title))}`;
  });
  return persisted;
}

// Links use the ?calc=<prefix>&<field>=<value> format the materials answer pages already send.
export function calcLink(root: HTMLElement, edited: HTMLElement | null): string {
  const scope = visibleScope(root);
  const block = edited && scope.contains(edited) ? edited
    : scope.querySelector<HTMLElement>(".calc[data-touched]") ?? scope.querySelector<HTMLElement>(".calc") ?? scope;
  const controls = [...block.querySelectorAll<HTMLInputElement>("input[id], select[id]")];
  const prefix = block.classList.contains("calc") ? block.id : controls[0]?.id.split("-")[0] ?? "";
  const params = new URLSearchParams({ calc: prefix });
  for (const el of controls) if (el.id.startsWith(prefix + "-") && el.value !== "") params.set(el.id.slice(prefix.length + 1), el.value);
  return `${location.origin}${location.pathname}?${params}${location.hash}`;
}

export function applyCalcLink(root: HTMLElement, persisted: ReturnType<typeof persistFields> | null): void {
  const params = new URLSearchParams(location.search);
  const calc = params.get("calc");
  if (!calc || !persisted) return;
  const incoming: Values = {};
  for (const [key, value] of params) if (key !== "calc") incoming[`${calc}-${key}`] = value;
  const clash = Object.entries(incoming).some(([id, value]) => id in persisted.saved && persisted.saved[id] !== value);
  if (!clash) { persisted.merge(incoming); return; }
  askReplace(root, "Replace your saved values with the ones from this link?", () => {
    persisted.merge(incoming);
    persisted.keep();
  });
}

// Roadmap voting. If `endpoint` is set, reads/writes live tallies from the
// isolated votes Worker; otherwise falls back to an email suggestion. Output is
// numeric/textContent only — XSS-safe.
export function initRoadmap(endpoint: string) {
  const list = document.getElementById("roadmap");
  if (!list) return;
  const setCount = (opt: string, n: number) => {
    const el = list.querySelector<HTMLElement>(`[data-count="${opt}"]`);
    if (el) { el.textContent = String(n); el.hidden = false; }
  };

  async function load() {
    if (!endpoint) return;
    try {
      const r = await fetch(endpoint, { method: "GET" });
      const t = (await r.json()) as Record<string, number>;
      for (const k of Object.keys(t)) setCount(k, Number(t[k]) || 0);
    } catch { /* worker not deployed yet — page still works */ }
  }

  list.querySelectorAll<HTMLElement>("[data-option]").forEach((item) => {
    const opt = item.dataset.option!;
    const btn = item.querySelector<HTMLButtonElement>(".vote-btn");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      if (!endpoint) {
        location.href = `mailto:?subject=${encodeURIComponent("Tool request: " + opt)}&body=${encodeURIComponent("I'd use this tool: " + opt + "\n" + location.href)}`;
        return;
      }
      btn.disabled = true;
      try {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ option: opt }),
        });
        const t = (await r.json()) as { tally?: Record<string, number> };
        if (t.tally) for (const k of Object.keys(t.tally)) setCount(k, Number(t.tally[k]) || 0);
        btn.textContent = "Voted ✓";
      } catch {
        btn.disabled = false;
      }
    });
  });

  load();
}
