import { createStore } from "./store.ts";
import { instantTicks } from "./tick.ts";

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function announce(message: string): void {
  let el = document.getElementById("vv-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "vv-toast";
    el.className = "vv-toast no-print";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}

export async function copyText(text: string, done = "Copied to clipboard."): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    announce(done);
    return true;
  } catch {
    announce("Couldn't copy: the browser blocked the clipboard.");
    return false;
  }
}

let undoCleanup: (() => void) | null = null;

export function dismissUndo(): void {
  undoCleanup?.();
}

export function showUndo(message: string, undo: () => void, options: { timeout?: number; watch?: Element | null } = {}): void {
  dismissUndo();
  const chip = document.createElement("div");
  chip.className = "vv-undochip no-print";
  chip.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Undo";
  // Typing over restored-from state would be lost by a late Undo, so the offer ends there.
  const onInput = (event: Event) => { if (event.isTrusted) dismissUndo(); };
  const timer = setTimeout(() => dismissUndo(), options.timeout ?? 8000);
  options.watch?.addEventListener("input", onInput);
  undoCleanup = () => {
    clearTimeout(timer);
    options.watch?.removeEventListener("input", onInput);
    chip.remove();
    undoCleanup = null;
  };
  button.addEventListener("click", () => { dismissUndo(); undo(); });
  chip.append(text, button);
  document.body.append(chip);
}

export function takeOut<T>(list: T[], gone: (item: T, index: number) => boolean): { kept: T[]; removed: number; restore: (current: T[]) => T[] } {
  const taken: [number, T][] = [];
  const kept = list.filter((item, index) => {
    if (!gone(item, index)) return true;
    taken.push([index, item]);
    return false;
  });
  return {
    kept,
    removed: taken.length,
    restore(current) {
      const next = [...current];
      for (const [index, item] of taken) next.splice(Math.min(index, next.length), 0, item);
      return next;
    },
  };
}

export function removeRow(row: HTMLElement, message: string, changed: () => void, watch?: Element | null): void {
  const parent = row.parentElement!;
  const index = [...parent.children].indexOf(row);
  row.remove();
  changed();
  showUndo(message, () => {
    parent.insertBefore(row, parent.children[index] ?? null);
    changed();
  }, { watch });
}

export function snapshotForm(form: HTMLElement, rowHosts: HTMLElement[]): () => void {
  const fixed = [...form.querySelectorAll<Control>("input, select, textarea")]
    .filter((el) => !rowHosts.some((host) => host.contains(el)))
    .map((el) => [el, el.value, el instanceof HTMLInputElement && el.checked] as const);
  const rows = rowHosts.map((host) => [host, [...host.children]] as const);
  return () => {
    for (const [el, value, checked] of fixed) {
      el.value = value;
      if (el instanceof HTMLInputElement) el.checked = checked;
    }
    for (const [host, children] of rows) host.replaceChildren(...children);
  };
}

let fieldSeq = 0;

export function tieRows(container: Element, noun: string): void {
  container.querySelectorAll(".row-grid").forEach((row, index) => {
    row.querySelectorAll(".field").forEach((field) => {
      const label = field.querySelector("label");
      const input = field.querySelector<Control>("input, select, textarea");
      if (!label || !input) return;
      input.id ||= `row-field-${++fieldSeq}`;
      if (!label.contains(input)) label.htmlFor = input.id;
      const name = input.dataset.name ?? (label.textContent ?? "").trim().toLowerCase();
      input.setAttribute("aria-label", `${noun} ${index + 1} ${name}`);
    });
    row.querySelector(".r-del, .s-del")?.setAttribute("aria-label", `Remove ${noun.toLowerCase()} ${index + 1}`);
  });
}

export function fieldError(el: { validity: ValidityState; value: string; min: string; max: string; dataset: DOMStringMap }): string {
  if (el.validity.badInput) return "Enter a number.";
  if (el.validity.valueMissing) return "This is required.";
  if (el.validity.rangeUnderflow) return `Must be ${el.min} or more.`;
  if (el.validity.rangeOverflow) return `Must be ${el.max} or less.`;
  if (el.dataset.list !== undefined) {
    const bad = el.value.split(/[,\s]+/).filter(Boolean).some((part) => !(Number.isFinite(Number(part)) && Number(part) >= 0));
    if (bad) return "Use numbers separated by commas.";
  }
  return "";
}

let watching = false;

export function watchFields(): void {
  if (watching) return;
  watching = true;
  const check = (event: Event) => {
    const el = event.target;
    if (!(el instanceof HTMLInputElement) || !el.closest(".tool")) return;
    const message = fieldError(el);
    const holder = el.parentElement;
    let note = holder?.querySelector<HTMLElement>(`:scope > .field-error[data-for="${el.id || el.className}"]`);
    if (!message) {
      note?.remove();
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
      return;
    }
    if (!note) {
      note = document.createElement("span");
      note.className = "field-error";
      note.dataset.for = el.id || el.className;
      note.id = `field-error-${++fieldSeq}`;
      el.insertAdjacentElement("afterend", note);
    }
    note.textContent = message;
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", note.id);
  };
  document.addEventListener("input", check);
  document.addEventListener("change", check);
}

export function autosave<T>(key: string, read: () => T, wait = 300) {
  const store = createStore<T | null>({ key, version: 1, initial: () => null });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = JSON.stringify(store.get());
  const flush = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    const next = read();
    const json = JSON.stringify(next);
    if (json !== last && store.set(next)) last = json;
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, wait);
  };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  return {
    saved: store.get(),
    schedule,
    flush,
    saveNow() { schedule(); flush(); },
    baseline() { last = JSON.stringify(read()); },
  };
}

const valueOf = (el: Control): string =>
  el instanceof HTMLInputElement && el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;

function initialOf(el: Control): string {
  if (el instanceof HTMLSelectElement) return ([...el.options].find((o) => o.defaultSelected) ?? el.options[0])?.value ?? "";
  if (el instanceof HTMLInputElement && el.type === "checkbox") return el.defaultChecked ? "1" : "";
  return el.defaultValue;
}

export type Values = Record<string, string>;

export function persistFields(root: HTMLElement, key: string) {
  const fields = () => [...root.querySelectorAll<Control>("input[id], select[id], textarea[id]")].filter((el) => el.type !== "file");
  const snapshot = (): Values => Object.fromEntries(fields().map((el) => [el.id, valueOf(el)]));
  const changed = (): Values => Object.fromEntries(
    fields().filter((el) => !el.dataset.solved && valueOf(el) !== initialOf(el)).map((el) => [el.id, valueOf(el)]),
  );
  const set = (el: Control, value: string) => {
    if (valueOf(el) === value) return;
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = value === "1";
    else el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const auto = autosave<Values>(key, changed);
  const apply = (values: Values) => instantTicks(() => { for (const el of fields()) set(el, values[el.id] ?? initialOf(el)); });
  if (auto.saved) apply(auto.saved);
  auto.baseline();
  // Only the visitor's own edits are saved, so merely opening a prefilled link never replaces saved work.
  const onEdit = (event: Event) => { if (event.isTrusted) auto.schedule(); };
  for (const type of ["input", "change", "click"]) root.addEventListener(type, onEdit);
  return {
    saved: auto.saved ?? {},
    merge(values: Values) {
      instantTicks(() => { for (const el of fields()) if (el.id in values) set(el, values[el.id]); });
    },
    keep: auto.saveNow,
    reset(message = "Reset to the starting values.", also?: () => void) {
      const before = snapshot();
      apply({});
      also?.();
      auto.saveNow();
      showUndo(message, () => { apply(before); auto.saveNow(); }, { watch: root });
    },
  };
}

export function askReplace(anchor: Element, message: string, yes: () => void): void {
  const bar = document.createElement("div");
  bar.className = "pad-confirm no-print";
  bar.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  const button = (label: string, cls: string, action: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", () => { bar.remove(); action(); });
    return b;
  };
  bar.append(text, button("Yes", "btn btn-sm", yes), button("Cancel", "btn btn-ghost btn-sm", () => {}));
  anchor.insertAdjacentElement("beforebegin", bar);
}

const shown = (el: Element) => !el.closest("[hidden]");

export function visibleScope(root: HTMLElement): HTMLElement {
  return [...root.querySelectorAll<HTMLElement>(".mat-panel, .geo-panel")].find(shown) ?? root;
}

export function resultText(root: HTMLElement, title: string): string {
  const scope = visibleScope(root);
  let blocks = [...scope.querySelectorAll<HTMLElement>(".calc")];
  if (!blocks.length) blocks = [scope];
  const touched = blocks.filter((b) => b.dataset.touched);
  if (touched.length) blocks = touched;
  const lines = [title];
  for (const block of blocks) {
    const stats = [...block.querySelectorAll(".stat")].map((s) => {
      const n = s.querySelector<HTMLElement>(".n");
      return `${s.querySelector(".l")?.textContent ?? ""}: ${n?.dataset.value ?? n?.textContent ?? ""}`;
    });
    const warnings = [...block.querySelectorAll(".warn")].map((w) => w.textContent ?? "");
    if (!stats.length && !warnings.length) continue;
    lines.push("");
    const heading = block.querySelector("h2")?.textContent;
    if (heading) lines.push(heading);
    for (const el of block.querySelectorAll<Control>("input[id], select[id]")) {
      if (!shown(el) || el.value === "") continue;
      const label = block.querySelector(`label[for="${el.id}"]`)?.textContent?.trim();
      if (label) lines.push(`${label}: ${el instanceof HTMLSelectElement ? el.selectedOptions[0]?.textContent : el.value}`);
    }
    lines.push(...stats, ...warnings);
  }
  return lines.join("\n");
}
