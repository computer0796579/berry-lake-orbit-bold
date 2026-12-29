export type ExperimentId = "coin" | "die" | "sum";

export const DIE_SIDES = [4, 6, 8, 10, 12, 20] as const;
export type DieSides = (typeof DIE_SIDES)[number];

export type Outcome = {
  label: string;
};

export type Draw = {
  index: number;
  label: string;
  /** Faces shown on the bench. One die, or both dice before they are added. */
  faces: number[];
};

export function outcomeCount(experiment: ExperimentId, sides: number): number {
  if (experiment === "coin") return 2;
  if (experiment === "die") return sides;
  return sides * 2 - 1;
}

export function listOutcomes(experiment: ExperimentId, sides: number): Outcome[] {
  if (experiment === "coin") return [{ label: "Heads" }, { label: "Tails" }];
  if (experiment === "die") {
    return Array.from({ length: sides }, (_, i) => ({ label: String(i + 1) }));
  }
  return Array.from({ length: sides * 2 - 1 }, (_, i) => ({ label: String(i + 2) }));
}

export function waysToSum(sides: number, total: number): number {
  let ways = 0;
  for (let a = 1; a <= sides; a++) {
    const b = total - a;
    if (b >= 1 && b <= sides) ways++;
  }
  return ways;
}

/** Probability of each outcome, in `listOutcomes` order. Sums to 1. */
export function theoryProbs(experiment: ExperimentId, sides: number, pHeads: number): number[] {
  if (experiment === "coin") return [pHeads, 1 - pHeads];
  if (experiment === "die") {
    const p = 1 / sides;
    return Array.from({ length: sides }, () => p);
  }
  const total = sides * sides;
  return Array.from({ length: sides * 2 - 1 }, (_, i) => waysToSum(sides, i + 2) / total);
}

export function theoryMean(experiment: ExperimentId, sides: number, pHeads: number): number {
  if (experiment === "coin") return pHeads;
  if (experiment === "die") return (sides + 1) / 2;
  return sides + 1;
}

export function sampleMean(experiment: ExperimentId, sides: number, counts: number[], trials: number): number | null {
  if (trials <= 0) return null;
  if (experiment === "coin") return (counts[0] ?? 0) / trials;
  let sum = 0;
  const offset = experiment === "die" ? 1 : 2;
  for (let i = 0; i < counts.length; i++) sum += (i + offset) * (counts[i] ?? 0);
  return sum / trials;
}

export function drawOnce(experiment: ExperimentId, sides: number, pHeads: number): Draw {
  if (experiment === "coin") {
    const heads = Math.random() < pHeads;
    return { index: heads ? 0 : 1, label: heads ? "Heads" : "Tails", faces: [heads ? 0 : 1] };
  }
  if (experiment === "die") {
    const face = 1 + Math.floor(Math.random() * sides);
    return { index: face - 1, label: String(face), faces: [face] };
  }
  const a = 1 + Math.floor(Math.random() * sides);
  const b = 1 + Math.floor(Math.random() * sides);
  return { index: a + b - 2, label: String(a + b), faces: [a, b] };
}

export type Gap = {
  index: number;
  label: string;
  absPp: number;
  signedPp: number;
  observed: number;
  theory: number;
  count: number;
  expected: number;
};

export function largestGap(
  counts: number[],
  theory: number[],
  outcomes: Outcome[],
  trials: number,
): Gap | null {
  if (trials <= 0 || theory.length === 0) return null;
  let best: Gap | null = null;
  for (let i = 0; i < theory.length; i++) {
    const count = counts[i] ?? 0;
    const observed = count / trials;
    const signedPp = (observed - theory[i]) * 100;
    const absPp = Math.abs(signedPp);
    if (!best || absPp > best.absPp) {
      best = {
        index: i,
        label: outcomes[i]?.label ?? String(i),
        absPp,
        signedPp,
        observed,
        theory: theory[i],
        count,
        expected: theory[i] * trials,
      };
    }
  }
  return best;
}

export function formatPct(p: number, digits = 1): string {
  return `${(p * 100).toFixed(digits)}%`;
}

export function formatGapPp(pp: number): string {
  const sign = pp > 0.05 ? "+" : pp < -0.05 ? "−" : "";
  const mag = Math.abs(pp).toFixed(1);
  return `${sign}${mag} pp`;
}

export function formatExpected(n: number): string {
  if (n >= 100) return Math.round(n).toLocaleString("en-US");
  if (Number.isInteger(n)) return n.toLocaleString("en-US");
  return n.toFixed(1);
}

export const SPEEDS = [
  { label: "Walk", hint: "Every flip, slow enough to narrate", batch: 1, gap: 560 },
  { label: "Study", hint: "One trial at a time", batch: 1, gap: 150 },
  { label: "Lab", hint: "A small handful each beat", batch: 8, gap: 40 },
  { label: "Rush", hint: "The shape arrives quickly", batch: 50, gap: 28 },
  { label: "Instant", hint: "Fills in, still frame by frame", batch: 2500, gap: 16 },
] as const;

export function insight(args: {
  experiment: ExperimentId;
  trials: number;
  pHeads: number;
  gap: Gap | null;
}): string {
  const { experiment, trials, pHeads, gap } = args;
  if (trials === 0) {
    return "The pine line is the theory. Run trials and the copper bars climb toward it — loudly at first, then grudgingly.";
  }
  if (trials < 25) {
    return "A handful of trials can crown a lucky outcome. That streak is allowed. It is not a new rule.";
  }
  if (experiment === "coin" && (pHeads <= 0.001 || pHeads >= 0.999)) {
    return "This coin is certain. Probability 0 or 1 is not a streak — the other face is impossible, and the chart should show that without apology.";
  }
  if (experiment === "coin" && Math.abs(pHeads - 0.5) >= 0.05) {
    return `The true weight is ${formatPct(pHeads, 0)} heads, not a half. The bars owe that line their loyalty — they do not drift back to fair.`;
  }
  if (gap && gap.absPp < 1.5 && trials >= 300) {
    return `After ${trials.toLocaleString("en-US")} trials the worst gap is ${gap.absPp.toFixed(1)} percentage points, on ${gap.label}. Close is the lesson. Exact is not required.`;
  }
  if (gap && experiment === "sum" && trials >= 80) {
    return `Biggest miss is ${gap.label} (${formatGapPp(gap.signedPp)}). The ends of the total are rare on purpose — fewer ways to roll them — so they settle last.`;
  }
  if (gap) {
    return `Largest gap after ${trials.toLocaleString("en-US")} trials: ${gap.absPp.toFixed(1)} percentage points, on ${gap.label}. More trials usually shrink that number. They never promise to erase it.`;
  }
  return "Keep going. The average gets harder to shove around.";
}
