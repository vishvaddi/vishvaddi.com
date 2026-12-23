export interface MidiTarget {
  on(note: number, velocity: number, id: string): void;
  off(note: number, id: string): void;
  bend?(value: number, prefix: string): void;
}

// One owner prevents the pad and keyboard connectors replacing each other's handlers.
export class MidiRouter {
  private target: MidiTarget | null = null;
  private held = new Map<string, { note: number; down: boolean }>();
  private sustain = new Set<string>();
  private bends = new Map<string, number>();
  select(target: MidiTarget): void { this.panic(); this.target = target; }
  panic(): void {
    this.held.forEach((v, id) => this.target?.off(v.note, id));
    this.bends.forEach((_, prefix) => this.target?.bend?.(0, prefix));
    this.held.clear(); this.sustain.clear(); this.bends.clear();
  }
  receive(data: ArrayLike<number>, device: string): void {
    if (data.length < 3 || data[0] < 0x80 || data[0] >= 0xf0 || data[1] > 127 || data[2] > 127) return;
    const command = data[0] & 0xf0, prefix = `${device}:${data[0] & 15}:`, id = `${prefix}${data[1]}`;
    const release = (key: string) => { const v = this.held.get(key); if (v) this.target?.off(v.note, key); this.held.delete(key); };
    if (command === 0x90 && data[2]) {
      release(id);
      this.held.set(id, { note: data[1], down: true });
      this.target?.on(data[1], data[2], id);
      this.target?.bend?.(this.bends.get(prefix) ?? 0, prefix);
    } else if (command === 0x80 || command === 0x90) {
      const held = this.held.get(id);
      if (held && this.sustain.has(prefix)) held.down = false; else release(id);
    } else if (command === 0xe0) {
      const raw = data[1] + (data[2] << 7) - 8192;
      const value = raw / (raw < 0 ? 8192 : 8191);
      this.bends.set(prefix, value); this.target?.bend?.(value, prefix);
    } else if (command === 0xb0) {
      if (data[1] === 64) {
        if (data[2] >= 64) this.sustain.add(prefix);
        else { this.sustain.delete(prefix); this.held.forEach((v, key) => { if (key.startsWith(prefix) && !v.down) release(key); }); }
      } else if (data[1] === 120 || data[1] === 123) {
        this.held.forEach((_, key) => { if (key.startsWith(prefix)) release(key); }); this.sustain.delete(prefix);
      } else if (data[1] === 121) {
        this.sustain.delete(prefix); this.bends.delete(prefix); this.target?.bend?.(0, prefix);
        this.held.forEach((v, key) => { if (key.startsWith(prefix) && !v.down) release(key); });
      }
    }
  }
}

const router = new MidiRouter();
let access: MIDIAccess | null = null;
let selected = "all";
let active: HTMLElement | null = null;
const controls: Array<{ root: HTMLElement; select: HTMLSelectElement; status: HTMLElement }> = [];
const inputs = new Map<string, MIDIInput>();

function refresh(): void {
  const available = [...(access?.inputs.values() ?? [])].filter(input => input.state === "connected");
  inputs.forEach((input, id) => {
    if (!available.includes(input)) { router.panic(); input.onmidimessage = null; inputs.delete(id); }
  });
  available.forEach(input => {
    inputs.set(input.id, input);
    input.onmidimessage = event => {
      if (event.data && (selected === "all" || selected === input.id)) router.receive(event.data, input.id);
    };
  });
  controls.forEach(control => {
    control.select.replaceChildren(new Option("All MIDI inputs", "all"), ...available.map(input => new Option(input.name || "MIDI keyboard", input.id)));
    if (selected !== "all" && !available.some(input => input.id === selected)) control.select.add(new Option("Selected keyboard disconnected", selected));
    control.select.value = selected;
    const button = control.root.querySelector("button")!;
    button.classList.toggle("active", active === control.root);
    button.setAttribute("aria-pressed", String(active === control.root));
    control.status.hidden = !active;
    control.status.textContent = active === control.root
      ? available.some(input => selected === "all" || selected === input.id) ? "MIDI ready" : "Connect a USB MIDI keyboard"
      : active ? "MIDI routed to other instrument" : "Connect MIDI keyboard";
  });
}

export function bindMidi(button: HTMLButtonElement, target: MidiTarget): HTMLElement {
  const root = document.createElement("span"); root.className = "wa-midi-controls";
  const select = document.createElement("select"); select.setAttribute("aria-label", "MIDI input device");
  const status = document.createElement("span"); status.className = "wa-midi-status"; status.setAttribute("role", "status");
  const panic = document.createElement("button"); panic.type = "button"; panic.className = "wa-btn wa-btn-sm"; panic.textContent = "All notes off";
  panic.addEventListener("click", () => router.panic());
  select.addEventListener("change", () => { router.panic(); selected = select.value; refresh(); });
  const settings = document.createElement("details"); settings.className = "wa-midi-settings";
  const summary = document.createElement("summary"); summary.textContent = "MIDI settings";
  settings.append(summary, select, panic);
  controls.push({ root, select, status }); root.append(button, settings, status); refresh();
  button.addEventListener("click", async () => {
    status.hidden = false;
    if (!navigator.requestMIDIAccess) { status.textContent = "MIDI unavailable — use Chrome with a USB MIDI keyboard"; return; }
    button.disabled = true;
    try {
      if (!access) { access = await navigator.requestMIDIAccess({ sysex: false }); access.onstatechange = refresh; }
      router.select(target); active = root; refresh();
    } catch { status.textContent = "MIDI permission denied — allow MIDI in site settings, then retry"; }
    finally { button.disabled = false; }
  });
  return root;
}

if (typeof window !== "undefined") {
  window.addEventListener("vv-musical-stop", () => router.panic());
  window.addEventListener("vv-notes-release", () => router.panic());
  window.addEventListener("pagehide", () => router.panic());
  window.addEventListener("blur", () => router.panic());
}
