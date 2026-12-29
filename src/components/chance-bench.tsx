import { useEffect, useMemo, useRef, useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Disc, Dices, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import {
  DIE_SIDES,
  SPEEDS,
  drawOnce,
  formatExpected,
  formatGapPp,
  formatPct,
  insight,
  largestGap,
  listOutcomes,
  outcomeCount,
  sampleMean,
  theoryMean,
  theoryProbs,
  type Draw,
  type ExperimentId,
} from "@/lib/chance";

type Config = {
  experiment: ExperimentId;
  sides: number;
  pHeads: number;
  speed: number;
};

type Run = { stop: boolean; remaining: number; total: number };

type Row = {
  label: string;
  observed: number;
  theory: number;
  count: number;
  expected: number;
};

const MODES: { id: ExperimentId; label: string; blurb: string; formula: string }[] = [
  {
    id: "coin",
    label: "Coin",
    blurb: "Two outcomes. The weight is the true chance of heads — fair only if you leave it at 50%.",
    formula: "P(heads) = weight. P(tails) = 1 − weight. Flips do not remember each other.",
  },
  {
    id: "die",
    label: "One die",
    blurb: "A fair die. Every face has the same chance, even when a short run pretends otherwise.",
    formula: "P(face) = 1/N. Average face = (N+1)/2.",
  },
  {
    id: "sum",
    label: "Two dice",
    blurb: "Add two fair dice. Totals in the middle win more often because there are more ways to make them.",
    formula: "P(total) = ways / N². Average total = N+1. A 7 on two d6 has 6 ways; a 2 has 1.",
  },
];

const LESSONS: {
  id: string;
  title: string;
  detail: string;
  experiment: ExperimentId;
  sides: number;
  pHeads: number;
  add: number;
  speed: number;
}[] = [
  {
    id: "fair",
    title: "Fair coin",
    detail: "50% · 1,000 flips",
    experiment: "coin",
    sides: 6,
    pHeads: 0.5,
    add: 1000,
    speed: 3,
  },
  {
    id: "loaded",
    title: "Loaded coin",
    detail: "70% heads · 1,000",
    experiment: "coin",
    sides: 6,
    pHeads: 0.7,
    add: 1000,
    speed: 3,
  },
  {
    id: "seven",
    title: "Why 7 wins",
    detail: "Two d6 · 2,000 rolls",
    experiment: "sum",
    sides: 6,
    pHeads: 0.5,
    add: 2000,
    speed: 3,
  },
];

const PRESETS = [20, 100, 500, 1000, 5000, 20000];

const PIP_MASK: Record<number, boolean[]> = {
  1: [false, false, false, false, true, false, false, false, false],
  2: [true, false, false, false, false, false, false, false, true],
  3: [true, false, false, false, true, false, false, false, true],
  4: [true, false, true, false, false, false, true, false, true],
  5: [true, false, true, false, true, false, true, false, true],
  6: [true, false, true, true, false, true, true, false, true],
};

function blankCounts(experiment: ExperimentId, sides: number): number[] {
  return Array.from({ length: outcomeCount(experiment, sides) }, () => 0);
}

function measureLabel(experiment: ExperimentId): string {
  if (experiment === "coin") return "Heads rate";
  if (experiment === "die") return "Average face";
  return "Average total";
}

function formatMeasure(experiment: ExperimentId, value: number): string {
  if (experiment === "coin") return formatPct(value);
  return value.toFixed(2);
}

export function ChanceBench() {
  const [config, setConfig] = useState<Config>({
    experiment: "coin",
    sides: 6,
    pHeads: 0.5,
    speed: 1,
  });
  const [addCount, setAddCount] = useState(100);
  const [draftHeads, setDraftHeads] = useState(0.5);
  const [counts, setCounts] = useState<number[]>(() => blankCounts("coin", 6));
  const [trials, setTrials] = useState(0);
  const [last, setLast] = useState<Draw | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [runPlan, setRunPlan] = useState<{ total: number; left: number } | null>(null);
  const [poseKey, setPoseKey] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<"probability" | "counts">("probability");
  const [summary, setSummary] = useState("No trials yet. The pine line is what the math predicts.");

  const configRef = useRef(config);
  const countsRef = useRef(counts);
  const trialsRef = useRef(0);
  const recentRef = useRef<string[]>([]);
  const lastRef = useRef<Draw | null>(null);
  const runRef = useRef<Run | null>(null);
  const timerRef = useRef<number | null>(null);
  const addCountRef = useRef(addCount);
  const draftRef = useRef(draftHeads);
  const reduceRef = useRef(false);
  const pumpRef = useRef<() => void>(() => {});
  const actionsRef = useRef({ toggle: () => {}, step: () => {}, reset: () => {} });

  configRef.current = config;
  addCountRef.current = addCount;
  draftRef.current = draftHeads;

  function stopTimer() {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function describe(prefix?: string) {
    const cfg = configRef.current;
    const n = trialsRef.current;
    const outcomes = listOutcomes(cfg.experiment, cfg.sides);
    const theory = theoryProbs(cfg.experiment, cfg.sides, cfg.pHeads);
    const gap = largestGap(countsRef.current, theory, outcomes, n);
    const mean = sampleMean(cfg.experiment, cfg.sides, countsRef.current, n);
    if (n === 0) {
      setSummary("No trials yet. The pine line is what the math predicts.");
      return;
    }
    const head =
      cfg.experiment === "coin"
        ? `${n.toLocaleString("en-US")} flips. Heads ${formatPct(mean ?? 0)}, theory ${formatPct(cfg.pHeads)}.`
        : `${n.toLocaleString("en-US")} trials. Average ${formatMeasure(cfg.experiment, mean ?? 0)}, theory ${formatMeasure(cfg.experiment, theoryMean(cfg.experiment, cfg.sides, cfg.pHeads))}.`;
    const tail = gap ? ` Largest gap ${gap.absPp.toFixed(1)} percentage points on ${gap.label}.` : "";
    setSummary(`${prefix ? `${prefix} ` : ""}${head}${tail}`);
  }

  function publish(animate: boolean) {
    const run = runRef.current;
    setTrials(trialsRef.current);
    setCounts(countsRef.current.slice());
    setRecent(recentRef.current.slice());
    setLast(lastRef.current);
    setRunPlan(run ? { total: run.total, left: run.remaining } : (prev) => (prev ? { ...prev, left: 0 } : prev));
    if (animate) setPoseKey((k) => k + 1);
  }

  function halt(paused: boolean) {
    if (runRef.current) runRef.current.stop = true;
    stopTimer();
    runRef.current = null;
    setRunning(false);
    if (paused) {
      publish(false);
      describe("Paused.");
    }
  }

  function beginRun(count: number) {
    const n = Math.max(1, Math.min(50000, Math.floor(count)));
    if (!Number.isFinite(n)) return;
    stopTimer();
    runRef.current = { stop: false, remaining: n, total: n };
    setRunning(true);
    setRunPlan({ total: n, left: n });
    timerRef.current = window.setTimeout(() => pumpRef.current(), 0) as unknown as number;
  }

  pumpRef.current = () => {
    const run = runRef.current;
    if (!run || run.stop) {
      setRunning(false);
      return;
    }
    const cfg = configRef.current;
    const spec = SPEEDS[cfg.speed] ?? SPEEDS[1];
    const take = Math.min(spec.batch, run.remaining);
    let drawn: Draw | null = null;
    for (let i = 0; i < take; i++) {
      drawn = drawOnce(cfg.experiment, cfg.sides, cfg.pHeads);
      countsRef.current[drawn.index] = (countsRef.current[drawn.index] ?? 0) + 1;
      trialsRef.current += 1;
      recentRef.current.push(drawn.label);
      if (recentRef.current.length > 18) recentRef.current.shift();
    }
    run.remaining -= take;
    if (drawn) lastRef.current = drawn;
    const done = run.remaining <= 0 || run.stop;
    publish(spec.batch === 1 && !reduceRef.current);
    if (done) {
      runRef.current = null;
      setRunning(false);
      setRunPlan((prev) => (prev ? { ...prev, left: 0 } : prev));
      describe(run.stop ? "Paused." : "Batch finished.");
      return;
    }
    timerRef.current = window.setTimeout(() => pumpRef.current(), spec.gap) as unknown as number;
  };

  function applyConfig(next: Config, runAfter: boolean, add?: number) {
    halt(false);
    configRef.current = next;
    setConfig(next);
    setDraftHeads(next.pHeads);
    draftRef.current = next.pHeads;
    countsRef.current = blankCounts(next.experiment, next.sides);
    trialsRef.current = 0;
    recentRef.current = [];
    lastRef.current = null;
    setCounts(countsRef.current.slice());
    setTrials(0);
    setRecent([]);
    setLast(null);
    setPoseKey(0);
    setRunPlan(null);
    setSummary("Sample cleared. The old trials belonged to a different setup.");
    if (add != null) {
      setAddCount(add);
      addCountRef.current = add;
    }
    if (runAfter) beginRun(add ?? addCountRef.current);
  }

  function toggle() {
    if (runRef.current) halt(true);
    else beginRun(addCountRef.current);
  }

  function step() {
    if (runRef.current) return;
    const cfg = configRef.current;
    const drawn = drawOnce(cfg.experiment, cfg.sides, cfg.pHeads);
    countsRef.current[drawn.index] = (countsRef.current[drawn.index] ?? 0) + 1;
    trialsRef.current += 1;
    recentRef.current.push(drawn.label);
    if (recentRef.current.length > 18) recentRef.current.shift();
    lastRef.current = drawn;
    setRunPlan(null);
    publish(!reduceRef.current);
    describe("One trial.");
  }

  function reset() {
    applyConfig(configRef.current, false);
    setSummary("Reset. Same setup, empty sample.");
  }

  function commitWeight() {
    const next = draftRef.current;
    if (Math.abs(next - configRef.current.pHeads) < 0.0005) return;
    applyConfig({ ...configRef.current, pHeads: next }, false);
    setSummary("Weight changed. Previous flips were cleared so the chart matches this coin.");
  }

  actionsRef.current = { toggle, step, reset };

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      reduceRef.current = mq.matches;
    };
    syncMotion();
    mq.addEventListener("change", syncMotion);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        actionsRef.current.toggle();
      } else if (event.key === "n" || event.key === ".") {
        event.preventDefault();
        actionsRef.current.step();
      } else if (event.key === "r") {
        event.preventDefault();
        actionsRef.current.reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      mq.removeEventListener("change", syncMotion);
      window.removeEventListener("keydown", onKey);
      stopTimer();
      if (runRef.current) runRef.current.stop = true;
    };
  }, []);

  const mode = MODES.find((item) => item.id === config.experiment) ?? MODES[0];
  const outcomes = useMemo(
    () => listOutcomes(config.experiment, config.sides),
    [config.experiment, config.sides],
  );
  const theory = useMemo(
    () => theoryProbs(config.experiment, config.sides, config.pHeads),
    [config.experiment, config.sides, config.pHeads],
  );
  const gap = useMemo(
    () => largestGap(counts, theory, outcomes, trials),
    [counts, theory, outcomes, trials],
  );
  const mean = sampleMean(config.experiment, config.sides, counts, trials);
  const expectedMean = theoryMean(config.experiment, config.sides, config.pHeads);
  const rows: Row[] = outcomes.map((outcome, index) => {
    const count = counts[index] ?? 0;
    const p = theory[index] ?? 0;
    return {
      label: outcome.label,
      observed: trials > 0 ? count / trials : 0,
      theory: p,
      count,
      expected: p * trials,
    };
  });
  const maxObs = rows.reduce((max, row) => Math.max(max, row.observed), 0);
  const maxTheory = rows.reduce((max, row) => Math.max(max, row.theory), 0);
  const maxCount = rows.reduce((max, row) => Math.max(max, row.count, row.expected), 0);
  const yMax =
    view === "probability"
      ? Math.min(1, Math.max(0.08, maxObs, maxTheory) * 1.28)
      : Math.max(1, maxCount * 1.18);
  const stretched = view === "probability" && trials > 0 && trials < 40 && maxObs > maxTheory * 2.4;
  const speed = SPEEDS[config.speed] ?? SPEEDS[1];
  const weightPending = Math.abs(draftHeads - config.pHeads) >= 0.0005;
  const note = insight({
    experiment: config.experiment,
    trials,
    pHeads: config.pHeads,
    gap,
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl min-w-0 flex-col gap-5 overflow-x-clip px-4 py-6 sm:px-6 sm:py-8">
      <p className="sr-only" aria-live="polite">
        {summary}
      </p>
      <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-sm font-medium text-copper">Probability bench</p>
          <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">Chance Bench</h1>
          <p className="mt-2 text-base text-muted">
            Run a coin or dice until the histogram settles on the theory. Small samples swing. Large ones get stubborn.
          </p>
        </div>
        <div className="grid w-full grid-cols-3 gap-2 sm:max-w-md" role="group" aria-label="Lessons">
          {LESSONS.map((lesson) => (
            <button
              key={lesson.id}
              type="button"
              className="press min-h-11 w-full rounded-xl bg-surface px-2.5 py-2 text-left shadow-card sm:px-3"
              onClick={() =>
                applyConfig(
                  {
                    experiment: lesson.experiment,
                    sides: lesson.sides,
                    pHeads: lesson.pHeads,
                    speed: lesson.speed,
                  },
                  true,
                  lesson.add,
                )
              }
            >
              <span className="block text-sm font-semibold text-ink">{lesson.title}</span>
              <span className="block text-xs text-muted">{lesson.detail}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid min-w-0 gap-4 lg:grid-cols-12">
        <section className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-line p-1" role="group" aria-label="Experiment">
            {MODES.map((item) => {
              const pressed = item.id === config.experiment;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={pressed}
                  className={`press min-h-11 rounded-xl px-2 text-sm font-semibold ${
                    pressed ? "bg-surface text-ink shadow-press" : "text-muted"
                  }`}
                  onClick={() => {
                    if (item.id === config.experiment) return;
                    applyConfig({ ...configRef.current, experiment: item.id }, false);
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl bg-surface p-4 shadow-card sm:p-5">
            <Stage
              experiment={config.experiment}
              sides={config.sides}
              last={last}
              poseKey={poseKey}
            />
            <p className="mt-4 text-center text-sm text-muted" data-testid="last-outcome">
              {last
                ? config.experiment === "sum" && last.faces.length === 2
                  ? `Last total ${last.label} · ${last.faces[0]} + ${last.faces[1]}`
                  : `Last outcome · ${last.label}`
                : "Waiting for the first trial"}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="run-button"
                className="press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-copper px-4 font-semibold text-surface sm:flex-none sm:px-5"
                onClick={toggle}
              >
                <RunGlyph running={running} />
                {running ? "Pause" : trials === 0 ? "Run" : "Add trials"}
              </button>
              <button
                type="button"
                className="press inline-flex h-12 min-w-11 flex-1 items-center justify-center gap-2 rounded-xl bg-paper px-4 font-medium text-ink disabled:opacity-40 sm:flex-none"
                onClick={step}
                disabled={running}
              >
                <SkipForward className="size-4" aria-hidden />
                Step
              </button>
              <button
                type="button"
                className="press inline-flex h-12 min-w-11 flex-1 items-center justify-center gap-2 rounded-xl bg-paper px-4 font-medium text-ink sm:flex-none"
                onClick={reset}
              >
                <RotateCcw className="size-4" aria-hidden />
                Reset
              </button>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
              <div
                className="h-full bg-copper transition-[width] duration-150 ease-out"
                style={{
                  width: runPlan && runPlan.total > 0 ? `${((runPlan.total - runPlan.left) / runPlan.total) * 100}%` : "0%",
                }}
              />
            </div>
            <p className="mt-2 text-sm tabular-nums text-muted">
              {running && runPlan
                ? `Adding ${runPlan.total.toLocaleString("en-US")} · ${runPlan.left.toLocaleString("en-US")} left`
                : runPlan && runPlan.left === 0
                  ? "Batch finished. Add more, or reset."
                  : "Space runs and pauses. N steps. R resets."}
            </p>

            {recent.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-muted">Latest</p>
                <ol className="mt-2 flex max-w-full gap-1.5 overflow-x-auto pb-1">
                  {recent.map((label, index) => (
                    <li
                      key={`${index}-${label}`}
                      className="shrink-0 rounded-lg bg-paper px-2.5 py-1 text-sm font-medium tabular-nums text-ink"
                    >
                      {label}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-surface p-4 shadow-card sm:p-5">
            <label className="block text-sm font-medium text-ink" htmlFor="trial-count">
              Trials to add
            </label>
            <div className="mt-2 flex flex-col gap-2">
              <input
                id="trial-count"
                data-testid="trial-input"
                className="h-11 w-full rounded-xl bg-paper px-3 font-medium tabular-nums text-ink shadow-press"
                type="number"
                min={1}
                max={50000}
                value={addCount}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (!Number.isFinite(value)) return;
                  setAddCount(Math.max(1, Math.min(50000, Math.floor(value))));
                }}
              />
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => {
                  const pressed = addCount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={pressed}
                      className={`press h-11 min-w-11 flex-1 rounded-xl px-3 text-sm font-medium tabular-nums ${
                        pressed ? "bg-ink text-surface" : "bg-paper text-ink"
                      }`}
                      onClick={() => setAddCount(preset)}
                    >
                      {preset >= 1000 ? `${preset / 1000}k` : preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="mt-4 block text-sm font-medium text-ink" htmlFor="speed">
              Speed · {speed.label}
            </label>
            <p className="text-sm text-muted">{speed.hint}</p>
            <input
              id="speed"
              className="mt-3 w-full"
              type="range"
              min={0}
              max={SPEEDS.length - 1}
              step={1}
              value={config.speed}
              aria-valuetext={`${speed.label}. ${speed.hint}`}
              onChange={(event) => {
                const speedIndex = Number(event.target.value);
                const next = { ...configRef.current, speed: speedIndex };
                configRef.current = next;
                setConfig(next);
              }}
            />

            {config.experiment !== "coin" && (
              <div className="mt-4">
                <p className="text-sm font-medium text-ink" id="sides-label">
                  {config.experiment === "sum" ? "Faces on each die" : "Faces"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-labelledby="sides-label">
                  {DIE_SIDES.map((sides) => {
                    const pressed = config.sides === sides;
                    return (
                      <button
                        key={sides}
                        type="button"
                        aria-pressed={pressed}
                        className={`press h-11 min-w-11 rounded-xl px-3 text-sm font-semibold tabular-nums ${
                          pressed ? "bg-ink text-surface" : "bg-paper text-ink"
                        }`}
                        onClick={() => {
                          if (sides === config.sides) return;
                          applyConfig({ ...configRef.current, sides }, false);
                        }}
                      >
                        {sides}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {config.experiment === "coin" && (
              <div className="mt-4">
                <label className="flex items-baseline justify-between text-sm font-medium text-ink" htmlFor="weight">
                  <span>True chance of heads</span>
                  <span className="tabular-nums text-copper">{Math.round(draftHeads * 100)}%</span>
                </label>
                <input
                  id="weight"
                  className="mt-3 w-full"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={draftHeads}
                  aria-valuetext={`${Math.round(draftHeads * 100)} percent heads`}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setDraftHeads(next);
                    draftRef.current = next;
                    if (trialsRef.current === 0) {
                      const updated = { ...configRef.current, pHeads: next };
                      configRef.current = updated;
                      setConfig(updated);
                    }
                  }}
                  onPointerUp={commitWeight}
                  onBlur={commitWeight}
                  onKeyUp={commitWeight}
                />
                <p className="mt-2 text-sm text-muted">
                  {weightPending
                    ? `Release to use ${Math.round(draftHeads * 100)}% and clear ${trials.toLocaleString("en-US")} old trials.`
                    : draftHeads === 0.5
                      ? "Fair coin. Move the weight if you want the bars to chase a different line."
                      : "Unfair on purpose. The histogram should find this weight, not 50%."}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <div className="rounded-3xl bg-surface p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-ink">Histogram</h2>
                <p className="mt-1 text-sm text-muted">
                  Copper is what happened. Pine is what should happen if you repeat this forever.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1" role="group" aria-label="Histogram units">
                {(
                  [
                    ["probability", "Probability"],
                    ["counts", "Counts"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={view === id}
                    className={`press h-10 rounded-lg px-3 text-sm font-medium ${
                      view === id ? "bg-surface text-ink shadow-press" : "text-muted"
                    }`}
                    onClick={() => setView(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-copper" aria-hidden />
                Observed
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0 w-6 border-t-2 border-dashed border-pine" aria-hidden />
                Theory
              </span>
            </div>
            <div className="mt-2 h-64 w-full sm:h-80" data-testid="histogram">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={rows} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--color-line)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      interval={rows.length > 14 ? 1 : 0}
                    />
                    <YAxis
                      domain={[0, yMax]}
                      tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      tickFormatter={(value: number) =>
                        view === "probability" ? `${Math.round(value * 100)}%` : compactTick(value)
                      }
                    />
                    <Tooltip content={<ChartTip view={view} />} cursor={{ fill: "var(--color-paper)" }} />
                    <Bar
                      dataKey={view === "probability" ? "observed" : "count"}
                      fill="var(--color-copper)"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                      maxBarSize={42}
                    />
                    <Line
                      type="linear"
                      dataKey={view === "probability" ? "theory" : "expected"}
                      stroke="var(--color-pine)"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={rows.length <= 12 ? { r: 3, fill: "var(--color-pine)", strokeWidth: 0 } : false}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-2xl bg-paper" />
              )}
            </div>
            {stretched && (
              <p className="mt-2 text-sm text-muted">
                The axis is stretched by an early streak. It zooms in as the sample grows.
              </p>
            )}
            {view === "counts" && trials === 0 && (
              <p className="mt-2 text-sm text-muted">
                Counts start at zero, so the theory line is flat until you run. Probability view shows the target shape first.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Trials so far"
              value={trials.toLocaleString("en-US")}
              detail={running ? "Running" : trials === 0 ? "Nothing yet" : "Sample kept until you reset"}
              testId="trial-readout"
            />
            <Stat
              label={measureLabel(config.experiment)}
              value={mean == null ? "—" : formatMeasure(config.experiment, mean)}
              detail={`Theory ${formatMeasure(config.experiment, expectedMean)}`}
            />
            <Stat
              label="Largest gap"
              value={gap ? `${gap.absPp.toFixed(1)} pp` : "—"}
              detail={gap ? `On ${gap.label}` : "Appears after the first trial"}
            />
            <Stat
              label={gap ? `${gap.label} seen` : "Worst bin"}
              value={gap ? gap.count.toLocaleString("en-US") : "—"}
              detail={gap ? `Expected ${formatExpected(gap.expected)}` : "Count versus theory"}
            />
          </div>
        </section>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 rounded-3xl bg-surface p-4 shadow-card sm:p-5 lg:col-span-5">
          <h2 className="font-display text-2xl text-ink">{mode.label}</h2>
          <p className="mt-2 text-sm text-ink">{mode.blurb}</p>
          <p className="mt-3 text-sm text-pine">{mode.formula}</p>
          <p className="mt-4 text-base text-ink">{note}</p>
          <p className="mt-3 text-sm text-muted">
            The next trial does not remember the last one. A run of heads does not make tails “due.” The average just gets harder to push around.
          </p>
        </div>
        <div className="min-w-0 overflow-hidden rounded-3xl bg-surface shadow-card lg:col-span-7">
          <div className="max-h-80 overflow-auto">
            <table className="w-full min-w-xl text-sm">
              <caption className="sr-only">Observed results compared with theoretical probability</caption>
              <thead className="sticky top-0 bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Outcome</th>
                  <th className="px-3 py-3 text-right font-medium">Seen</th>
                  <th className="px-3 py-3 text-right font-medium">Expected</th>
                  <th className="px-3 py-3 text-right font-medium">Share</th>
                  <th className="px-3 py-3 text-right font-medium">Theory</th>
                  <th className="px-4 py-3 text-right font-medium">Gap</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const signed = (row.observed - row.theory) * 100;
                  const hot = gap != null && gap.index === index && trials > 0;
                  return (
                    <tr key={row.label} className={hot ? "bg-paper" : undefined}>
                      <th className="px-4 py-2.5 text-left font-medium text-ink">{row.label}</th>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.count.toLocaleString("en-US")}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                        {trials === 0 ? "—" : formatExpected(row.expected)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {trials === 0 ? "—" : formatPct(row.observed)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-pine">{formatPct(row.theory)}</td>
                      <td
                        className={`px-4 py-2.5 text-right tabular-nums ${
                          trials === 0 ? "text-muted" : signed > 0.3 ? "text-copper" : signed < -0.3 ? "text-pine" : "text-muted"
                        }`}
                      >
                        {trials === 0 ? "—" : formatGapPp(signed)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  detail,
  testId,
}: {
  label: string;
  value: string;
  detail: string;
  testId?: string;
}) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-3 shadow-card">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl tabular-nums text-ink" data-testid={testId}>
        {value}
      </p>
      <p className="mt-1 text-sm text-muted">{detail}</p>
    </div>
  );
}

function RunGlyph({ running }: { running: boolean }) {
  return (
    <span className="relative grid size-5 place-items-center" aria-hidden>
      <span
        className={`absolute inset-0 grid place-items-center transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
          running ? "scale-100 opacity-100 blur-none" : "scale-[0.25] opacity-0 blur-[4px]"
        }`}
      >
        <Pause className="size-5" />
      </span>
      <span
        className={`grid place-items-center transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
          running ? "scale-[0.25] opacity-0 blur-[4px]" : "scale-100 opacity-100 blur-none"
        }`}
      >
        <Play className="ml-0.5 size-5" />
      </span>
    </span>
  );
}

function Stage({
  experiment,
  sides,
  last,
  poseKey,
}: {
  experiment: ExperimentId;
  sides: number;
  last: Draw | null;
  poseKey: number;
}) {
  return (
    <div className="flex min-h-36 items-center justify-center gap-3 py-2" key={poseKey}>
      <div className={poseKey > 0 ? "settle flex items-center justify-center gap-3" : "flex items-center justify-center gap-3"}>
        {experiment === "coin" ? (
          <CoinFace heads={last == null ? null : last.index === 0} />
        ) : experiment === "die" ? (
          <DieFace value={last?.faces[0] ?? null} sides={sides} />
        ) : (
          <>
            <DieFace value={last?.faces[0] ?? null} sides={sides} />
            <span className="font-display text-2xl text-muted" aria-hidden>
              +
            </span>
            <DieFace value={last?.faces[1] ?? null} sides={sides} />
          </>
        )}
      </div>
    </div>
  );
}

function CoinFace({ heads }: { heads: boolean | null }) {
  const tails = heads === false;
  return (
    <div
      className={`grid size-28 place-items-center rounded-full font-display text-5xl shadow-card sm:size-32 ${
        tails ? "bg-ink text-surface" : "bg-surface text-ink"
      }`}
      style={{ boxShadow: "inset 0 0 0 7px var(--color-copper), var(--shadow-card)" }}
      aria-hidden
    >
      {heads == null ? <Disc className="size-8 text-copper" /> : tails ? "T" : "H"}
    </div>
  );
}

function DieFace({ value, sides }: { value: number | null; sides: number }) {
  const pips = value != null && sides <= 6 && value <= 6 ? PIP_MASK[value] : null;
  return (
    <div
      className="grid size-24 place-items-center rounded-2xl bg-surface shadow-card ring-2 ring-copper sm:size-28"
      aria-hidden
    >
      {value == null ? (
        <Dices className="size-8 text-copper" />
      ) : pips ? (
        <div className="grid h-full w-full grid-cols-3 grid-rows-3 p-2.5 sm:p-3">
          {pips.map((on, index) => (
            <span key={index} className="grid place-items-center">
              {on ? <span className="size-2.5 rounded-full bg-ink sm:size-3" /> : null}
            </span>
          ))}
        </div>
      ) : (
        <span className="font-display text-4xl tabular-nums sm:text-5xl">{value}</span>
      )}
    </div>
  );
}

function compactTick(value: number): string {
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`;
  return `${Math.round(value)}`;
}

function ChartTip({
  active,
  payload,
  view,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Row }>;
  view: "probability" | "counts";
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const signed = (row.observed - row.theory) * 100;
  return (
    <div className="rounded-xl bg-ink px-3 py-2 text-sm text-surface shadow-card">
      <p className="font-display text-lg">{row.label}</p>
      <p className="tabular-nums">
        Seen {row.count.toLocaleString("en-US")}
        {view === "probability" ? ` · ${formatPct(row.observed)}` : ""}
      </p>
      <p className="tabular-nums">
        Theory {formatPct(row.theory)}
        {row.expected > 0 ? ` · expected ${formatExpected(row.expected)}` : ""}
      </p>
      <p className="tabular-nums">{row.count === 0 && row.expected === 0 ? "No trials yet" : `Gap ${formatGapPp(signed)}`}</p>
    </div>
  );
}
