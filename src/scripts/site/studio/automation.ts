import type { ArrangeBlock, AutomationParam, AutomationRamp } from "./state";

export function automationAt(
  blocks: readonly ArrangeBlock[], lane: AutomationRamp["lane"], param: AutomationParam,
  bar: number, step: number, lengthOf: (scene: number) => number,
): number | null {
  for (const block of blocks) {
    const ramp = block.automation?.find((item) => item.lane === lane && item.param === param);
    if (!ramp) continue;
    const progress = Math.max(0, Math.min(1, (bar - block.startBar + step / Math.max(1, lengthOf(block.scene))) / block.bars));
    return ramp.from + (ramp.to - ramp.from) * progress;
  }
  return null;
}
