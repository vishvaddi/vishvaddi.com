export type Unit = "g" | "kg" | "oz" | "lb";
export type Item = { id: string; name: string; qty: number; weight: number; worn: boolean; consumable: boolean };
export type Category = { id: string; name: string; items: Item[] };
export type Pack = { id: string; name: string; unit: Unit; categories: Category[] };

const UNITS: Unit[] = ["g", "kg", "oz", "lb"];

export const uid = (): string => Math.random().toString(36).slice(2, 9);

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, fallback: string): string => (typeof v === "string" ? v : fallback);
const amount = (v: unknown): number => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);

export function sanitisePack(value: unknown, freshIds = false): Pack | null {
  if (!isObject(value) || !Array.isArray(value.categories)) return null;
  const id = (v: unknown): string => (!freshIds && typeof v === "string" && /^[\w-]+$/.test(v) ? v : uid());
  return {
    ...value,
    id: id(value.id),
    name: text(value.name, "Pack"),
    unit: UNITS.includes(value.unit as Unit) ? (value.unit as Unit) : "g",
    categories: value.categories.filter(isObject).map((c) => ({
      ...c,
      id: id(c.id),
      name: text(c.name, "Category"),
      items: (Array.isArray(c.items) ? c.items : []).filter(isObject).map((it) => ({
        ...it,
        id: id(it.id),
        name: text(it.name, ""),
        qty: amount(it.qty),
        weight: amount(it.weight),
        worn: !!it.worn,
        consumable: !!it.consumable,
      })),
    })),
  };
}

export function readLibrary(raw: string | null): { packs: Pack[]; damaged: boolean } {
  if (!raw) return { packs: [], damaged: false };
  try {
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) return { packs: [], damaged: true };
    const packs = stored.map((p) => sanitisePack(p)).filter((p): p is Pack => p !== null);
    return { packs, damaged: packs.length !== stored.length };
  } catch {
    return { packs: [], damaged: true };
  }
}

export function encodeShare(pack: Pack): string {
  return encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(pack)))));
}

export function decodeShare(encoded: string): Pack | null {
  try {
    return sanitisePack(JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(encoded))))), true);
  } catch {
    return null;
  }
}

const contents = (p: Pack): string =>
  JSON.stringify([p.unit, p.categories.map((c) => [c.name, c.items.map((i) => [i.name, i.qty, i.weight, i.worn, i.consumable])])]);

export function addShared(packs: Pack[], shared: Pack): { packs: Pack[]; active: Pack } {
  const named = { ...shared, name: `${shared.name} (shared)` };
  const same = packs.find((p) => p.name === named.name && contents(p) === contents(named));
  return same ? { packs, active: same } : { packs: [named, ...packs], active: named };
}

export function formatPace(minutesPerKm: number): string {
  const seconds = Math.round(minutesPerKm * 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatHoursMinutes(minutes: number): string {
  const whole = Math.round(minutes);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export const NEARBY_RADIUS_M = 2000;

export function overpassQuery(key: string, value: string, lat: number, lon: number): string {
  return `[out:json][timeout:15];nwr["${key}"="${value}"](around:${NEARBY_RADIUS_M},${lat},${lon});out center;`;
}

export type Place = { lat: number; lon: number; name: string };

export function parseOverpass(data: unknown, fallbackName: string): Place[] {
  if (!isObject(data) || !Array.isArray(data.elements)) throw new Error("Unexpected lookup response");
  // Overpass reports its own timeouts as HTTP 200 with a remark and no elements.
  if (!data.elements.length && /error/i.test(text(data.remark, ""))) throw new Error("Lookup incomplete");
  const places: Place[] = [];
  for (const element of data.elements.filter(isObject)) {
    const point = isObject(element.center) ? element.center : element;
    if (typeof point.lat !== "number" || typeof point.lon !== "number") continue;
    const tags = isObject(element.tags) ? element.tags : {};
    places.push({ lat: point.lat, lon: point.lon, name: text(tags.name, fallbackName) });
  }
  return places;
}

export function nearbyMessage(label: string, count: number): string {
  const km = NEARBY_RADIUS_M / 1000;
  return count ? `${count} ${label.toLowerCase()} within ${km} km.` : `No ${label.toLowerCase()} found within ${km} km.`;
}

export function sydneyMonth(date: Date): number {
  return Number(new Intl.DateTimeFormat("en-AU", { month: "numeric", timeZone: "Australia/Sydney" }).format(date));
}

export function sowsIn(sow: string, month: number): boolean {
  return month === 0 || sow.split(",").map(Number).includes(month);
}
