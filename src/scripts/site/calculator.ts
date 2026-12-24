// UI for the expression calculator; the parser/evaluator itself lives in
// calc-engine.ts (shared with the Notepad). All DOM output is textContent —
// XSS-safe.
import { evaluate, formatResult as fmt } from "./calc-engine";
import { tickText } from "./tick";
import { autosave, copyText, showUndo } from "./ux";

export function initCalculator() {
  const g = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const input = g<HTMLInputElement>("calc-input");
  const hist = g<HTMLDivElement>("calc-history");
  const modeBtn = g<HTMLButtonElement>("calc-mode");
  const varsEl = g<HTMLDivElement>("calc-vars");
  const clearBtn = g<HTMLButtonElement>("calc-clear");
  if (!input || !hist) return;

  let deg = localStorage.getItem("calc-deg") === "1";
  const vars: Record<string, number> = {};
  const recallable: string[] = [];
  let recallIdx = -1;
  type Row = [expr: string, out: string, ok: boolean];
  interface State { rows: Row[]; vars: Record<string, number>; recall: string[]; draft: string }
  let rows: Row[] = [];
  const auto = autosave<State>("calc_history", () => ({ rows, vars: { ...vars }, recall: recallable.slice(0, 100), draft: input.value }));

  const setMode = () => { if (modeBtn) modeBtn.textContent = deg ? "DEG" : "RAD"; };
  setMode();

  const renderVars = () => {
    if (!varsEl) return;
    varsEl.textContent = "";
    const names = Object.keys(vars).filter(n => n !== "ans");
    if (vars.ans !== undefined) names.unshift("ans");
    if (!names.length) { varsEl.hidden = true; return; }
    varsEl.hidden = false;
    for (const n of names) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "calc-var";
      chip.textContent = `${n} = ${fmt(vars[n])}`;
      chip.addEventListener("click", () => { input.value += n; input.focus(); });
      varsEl.append(chip);
    }
  };

  const addHistory = (expr: string, out: string, ok: boolean) => {
    rows = [...rows, [expr, out, ok] as Row].slice(-100);
    drawRow(expr, out, ok);
  };

  const drawRow = (expr: string, out: string, ok: boolean) => {
    const row = document.createElement("div");
    row.className = "calc-row" + (ok ? "" : " err");
    const e = document.createElement("button");
    e.type = "button";
    e.className = "calc-expr";
    e.textContent = expr;
    e.title = "Click to reuse this expression";
    e.addEventListener("click", () => { input.value = expr; input.focus(); });
    const r = document.createElement("button");
    r.type = "button";
    r.className = "calc-out";
    tickText(r, out); // new node, empty previous text — tickText sets it immediately
    if (ok) {
      r.title = "Click to copy result";
      r.addEventListener("click", () => {
        void copyText(out.replace(/^.*=\s*/, ""));
      });
    }
    row.append(e, r);
    hist.prepend(row);
  };

  const insertAtCursor = (text: string) => {
    const s = input.selectionStart ?? input.value.length;
    const e = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, s) + text + input.value.slice(e);
    const pos = s + text.length;
    input.focus();
    input.setSelectionRange(pos, pos);
  };

  const run = () => {
    const src = input.value.trim();
    if (!src) return;
    try {
      const res = evaluate(src, vars, deg);
      vars.ans = res.value;
      if (res.assigned) vars[res.assigned] = res.value;
      addHistory(src, (res.assigned ? `${res.assigned} = ` : "= ") + fmt(res.value), true);
      recallable.unshift(src);
      recallIdx = -1;
      input.value = "";
      renderVars();
    } catch (err) {
      addHistory(src, (err as Error).message, false);
    }
    auto.saveNow();
  };

  const load = (state: State) => {
    rows = state.rows;
    for (const k of Object.keys(vars)) delete vars[k];
    Object.assign(vars, state.vars);
    recallable.splice(0, recallable.length, ...state.recall);
    recallIdx = -1;
    input.value = state.draft;
    hist.textContent = "";
    for (const [expr, out, ok] of rows) drawRow(expr, out, ok);
    renderVars();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); run(); }
    else if (e.key === "ArrowUp") {
      if (recallIdx < recallable.length - 1) { recallIdx++; input.value = recallable[recallIdx]; e.preventDefault(); }
    } else if (e.key === "ArrowDown") {
      if (recallIdx > 0) { recallIdx--; input.value = recallable[recallIdx]; }
      else { recallIdx = -1; input.value = ""; }
    }
  });

  modeBtn?.addEventListener("click", () => {
    deg = !deg;
    localStorage.setItem("calc-deg", deg ? "1" : "0");
    setMode();
    input.focus();
  });

  clearBtn?.addEventListener("click", () => {
    if (!rows.length && !Object.keys(vars).length) return;
    const before: State = { rows, vars: { ...vars }, recall: [...recallable], draft: input.value };
    load({ rows: [], vars: {}, recall: [], draft: input.value });
    auto.saveNow();
    showUndo("Calculator cleared.", () => { load(before); auto.saveNow(); });
    input.focus();
  });

  document.getElementById("calc-copy")?.addEventListener("click", () => {
    void copyText(["Calculator", ...rows.filter(([, , ok]) => ok).map(([expr, out]) => `${expr}  ${out}`)].join("\n"));
  });
  input.addEventListener("input", auto.schedule);

  // Physical keypad.
  const pad = document.getElementById("calc-pad");
  pad?.addEventListener("click", (ev) => {
    const t = ev.target as HTMLElement;
    if (t.tagName !== "BUTTON") return;
    const act = t.getAttribute("data-act");
    const ins = t.getAttribute("data-ins");
    auto.schedule();
    if (act === "eq") { run(); return; }
    if (act === "clear") { input.value = ""; input.focus(); return; }
    if (act === "back") { input.value = input.value.slice(0, -1); input.focus(); return; }
    if (ins !== null) insertAtCursor(ins);
  });

  if (auto.saved) load(auto.saved);
  input.focus();
}
