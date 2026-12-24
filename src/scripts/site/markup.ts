/** Markup is a percentage of cost; margin is the same profit as a percentage of price. */
export function marginFromMarkup(markupPct: number): number {
  return markupPct > -100 ? (markupPct / (100 + markupPct)) * 100 : 0;
}
