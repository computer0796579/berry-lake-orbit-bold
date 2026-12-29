import { i as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as CartesianGrid, c as Tooltip, i as Line, n as YAxis, o as Bar, r as XAxis, s as ResponsiveContainer, t as ComposedChart } from "../_libs/recharts+[...].mjs";
import { a as Pause, i as Play, n as SkipForward, o as Disc, r as RotateCcw, s as Dices } from "../_libs/lucide-react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-B5_qvouI.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var DIE_SIDES = [
	4,
	6,
	8,
	10,
	12,
	20
];
function outcomeCount(experiment, sides) {
	if (experiment === "coin") return 2;
	if (experiment === "die") return sides;
	return sides * 2 - 1;
}
function listOutcomes(experiment, sides) {
	if (experiment === "coin") return [{ label: "Heads" }, { label: "Tails" }];
	if (experiment === "die") return Array.from({ length: sides }, (_, i) => ({ label: String(i + 1) }));
	return Array.from({ length: sides * 2 - 1 }, (_, i) => ({ label: String(i + 2) }));
}
function waysToSum(sides, total) {
	let ways = 0;
	for (let a = 1; a <= sides; a++) {
		const b = total - a;
		if (b >= 1 && b <= sides) ways++;
	}
	return ways;
}
/** Probability of each outcome, in `listOutcomes` order. Sums to 1. */
function theoryProbs(experiment, sides, pHeads) {
	if (experiment === "coin") return [pHeads, 1 - pHeads];
	if (experiment === "die") {
		const p = 1 / sides;
		return Array.from({ length: sides }, () => p);
	}
	const total = sides * sides;
	return Array.from({ length: sides * 2 - 1 }, (_, i) => waysToSum(sides, i + 2) / total);
}
function theoryMean(experiment, sides, pHeads) {
	if (experiment === "coin") return pHeads;
	if (experiment === "die") return (sides + 1) / 2;
	return sides + 1;
}
function sampleMean(experiment, sides, counts, trials) {
	if (trials <= 0) return null;
	if (experiment === "coin") return (counts[0] ?? 0) / trials;
	let sum = 0;
	const offset = experiment === "die" ? 1 : 2;
	for (let i = 0; i < counts.length; i++) sum += (i + offset) * (counts[i] ?? 0);
	return sum / trials;
}
function drawOnce(experiment, sides, pHeads) {
	if (experiment === "coin") {
		const heads = Math.random() < pHeads;
		return {
			index: heads ? 0 : 1,
			label: heads ? "Heads" : "Tails",
			faces: [heads ? 0 : 1]
		};
	}
	if (experiment === "die") {
		const face = 1 + Math.floor(Math.random() * sides);
		return {
			index: face - 1,
			label: String(face),
			faces: [face]
		};
	}
	const a = 1 + Math.floor(Math.random() * sides);
	const b = 1 + Math.floor(Math.random() * sides);
	return {
		index: a + b - 2,
		label: String(a + b),
		faces: [a, b]
	};
}
function largestGap(counts, theory, outcomes, trials) {
	if (trials <= 0 || theory.length === 0) return null;
	let best = null;
	for (let i = 0; i < theory.length; i++) {
		const count = counts[i] ?? 0;
		const observed = count / trials;
		const signedPp = (observed - theory[i]) * 100;
		const absPp = Math.abs(signedPp);
		if (!best || absPp > best.absPp) best = {
			index: i,
			label: outcomes[i]?.label ?? String(i),
			absPp,
			signedPp,
			observed,
			theory: theory[i],
			count,
			expected: theory[i] * trials
		};
	}
	return best;
}
function formatPct(p, digits = 1) {
	return `${(p * 100).toFixed(digits)}%`;
}
function formatGapPp(pp) {
	return `${pp > .05 ? "+" : pp < -.05 ? "−" : ""}${Math.abs(pp).toFixed(1)} pp`;
}
function formatExpected(n) {
	if (n >= 100) return Math.round(n).toLocaleString("en-US");
	if (Number.isInteger(n)) return n.toLocaleString("en-US");
	return n.toFixed(1);
}
var SPEEDS = [
	{
		label: "Walk",
		hint: "Every flip, slow enough to narrate",
		batch: 1,
		gap: 560
	},
	{
		label: "Study",
		hint: "One trial at a time",
		batch: 1,
		gap: 150
	},
	{
		label: "Lab",
		hint: "A small handful each beat",
		batch: 8,
		gap: 40
	},
	{
		label: "Rush",
		hint: "The shape arrives quickly",
		batch: 50,
		gap: 28
	},
	{
		label: "Instant",
		hint: "Fills in, still frame by frame",
		batch: 2500,
		gap: 16
	}
];
function insight(args) {
	const { experiment, trials, pHeads, gap } = args;
	if (trials === 0) return "The pine line is the theory. Run trials and the copper bars climb toward it — loudly at first, then grudgingly.";
	if (trials < 25) return "A handful of trials can crown a lucky outcome. That streak is allowed. It is not a new rule.";
	if (experiment === "coin" && (pHeads <= .001 || pHeads >= .999)) return "This coin is certain. Probability 0 or 1 is not a streak — the other face is impossible, and the chart should show that without apology.";
	if (experiment === "coin" && Math.abs(pHeads - .5) >= .05) return `The true weight is ${formatPct(pHeads, 0)} heads, not a half. The bars owe that line their loyalty — they do not drift back to fair.`;
	if (gap && gap.absPp < 1.5 && trials >= 300) return `After ${trials.toLocaleString("en-US")} trials the worst gap is ${gap.absPp.toFixed(1)} percentage points, on ${gap.label}. Close is the lesson. Exact is not required.`;
	if (gap && experiment === "sum" && trials >= 80) return `Biggest miss is ${gap.label} (${formatGapPp(gap.signedPp)}). The ends of the total are rare on purpose — fewer ways to roll them — so they settle last.`;
	if (gap) return `Largest gap after ${trials.toLocaleString("en-US")} trials: ${gap.absPp.toFixed(1)} percentage points, on ${gap.label}. More trials usually shrink that number. They never promise to erase it.`;
	return "Keep going. The average gets harder to shove around.";
}
var MODES = [
	{
		id: "coin",
		label: "Coin",
		blurb: "Two outcomes. The weight is the true chance of heads — fair only if you leave it at 50%.",
		formula: "P(heads) = weight. P(tails) = 1 − weight. Flips do not remember each other."
	},
	{
		id: "die",
		label: "One die",
		blurb: "A fair die. Every face has the same chance, even when a short run pretends otherwise.",
		formula: "P(face) = 1/N. Average face = (N+1)/2."
	},
	{
		id: "sum",
		label: "Two dice",
		blurb: "Add two fair dice. Totals in the middle win more often because there are more ways to make them.",
		formula: "P(total) = ways / N². Average total = N+1. A 7 on two d6 has 6 ways; a 2 has 1."
	}
];
var LESSONS = [
	{
		id: "fair",
		title: "Fair coin",
		detail: "50% · 1,000 flips",
		experiment: "coin",
		sides: 6,
		pHeads: .5,
		add: 1e3,
		speed: 3
	},
	{
		id: "loaded",
		title: "Loaded coin",
		detail: "70% heads · 1,000",
		experiment: "coin",
		sides: 6,
		pHeads: .7,
		add: 1e3,
		speed: 3
	},
	{
		id: "seven",
		title: "Why 7 wins",
		detail: "Two d6 · 2,000 rolls",
		experiment: "sum",
		sides: 6,
		pHeads: .5,
		add: 2e3,
		speed: 3
	}
];
var PRESETS = [
	20,
	100,
	500,
	1e3,
	5e3,
	2e4
];
var PIP_MASK = {
	1: [
		false,
		false,
		false,
		false,
		true,
		false,
		false,
		false,
		false
	],
	2: [
		true,
		false,
		false,
		false,
		false,
		false,
		false,
		false,
		true
	],
	3: [
		true,
		false,
		false,
		false,
		true,
		false,
		false,
		false,
		true
	],
	4: [
		true,
		false,
		true,
		false,
		false,
		false,
		true,
		false,
		true
	],
	5: [
		true,
		false,
		true,
		false,
		true,
		false,
		true,
		false,
		true
	],
	6: [
		true,
		false,
		true,
		true,
		false,
		true,
		true,
		false,
		true
	]
};
function blankCounts(experiment, sides) {
	return Array.from({ length: outcomeCount(experiment, sides) }, () => 0);
}
function measureLabel(experiment) {
	if (experiment === "coin") return "Heads rate";
	if (experiment === "die") return "Average face";
	return "Average total";
}
function formatMeasure(experiment, value) {
	if (experiment === "coin") return formatPct(value);
	return value.toFixed(2);
}
function ChanceBench() {
	const [config, setConfig] = (0, import_react.useState)({
		experiment: "coin",
		sides: 6,
		pHeads: .5,
		speed: 1
	});
	const [addCount, setAddCount] = (0, import_react.useState)(100);
	const [draftHeads, setDraftHeads] = (0, import_react.useState)(.5);
	const [counts, setCounts] = (0, import_react.useState)(() => blankCounts("coin", 6));
	const [trials, setTrials] = (0, import_react.useState)(0);
	const [last, setLast] = (0, import_react.useState)(null);
	const [recent, setRecent] = (0, import_react.useState)([]);
	const [running, setRunning] = (0, import_react.useState)(false);
	const [runPlan, setRunPlan] = (0, import_react.useState)(null);
	const [poseKey, setPoseKey] = (0, import_react.useState)(0);
	const [mounted, setMounted] = (0, import_react.useState)(false);
	const [view, setView] = (0, import_react.useState)("probability");
	const [summary, setSummary] = (0, import_react.useState)("No trials yet. The pine line is what the math predicts.");
	const configRef = (0, import_react.useRef)(config);
	const countsRef = (0, import_react.useRef)(counts);
	const trialsRef = (0, import_react.useRef)(0);
	const recentRef = (0, import_react.useRef)([]);
	const lastRef = (0, import_react.useRef)(null);
	const runRef = (0, import_react.useRef)(null);
	const timerRef = (0, import_react.useRef)(null);
	const addCountRef = (0, import_react.useRef)(addCount);
	const draftRef = (0, import_react.useRef)(draftHeads);
	const reduceRef = (0, import_react.useRef)(false);
	const pumpRef = (0, import_react.useRef)(() => {});
	const actionsRef = (0, import_react.useRef)({
		toggle: () => {},
		step: () => {},
		reset: () => {}
	});
	configRef.current = config;
	addCountRef.current = addCount;
	draftRef.current = draftHeads;
	function stopTimer() {
		if (timerRef.current != null) {
			window.clearTimeout(timerRef.current);
			timerRef.current = null;
		}
	}
	function describe(prefix) {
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
		const head = cfg.experiment === "coin" ? `${n.toLocaleString("en-US")} flips. Heads ${formatPct(mean ?? 0)}, theory ${formatPct(cfg.pHeads)}.` : `${n.toLocaleString("en-US")} trials. Average ${formatMeasure(cfg.experiment, mean ?? 0)}, theory ${formatMeasure(cfg.experiment, theoryMean(cfg.experiment, cfg.sides, cfg.pHeads))}.`;
		const tail = gap ? ` Largest gap ${gap.absPp.toFixed(1)} percentage points on ${gap.label}.` : "";
		setSummary(`${prefix ? `${prefix} ` : ""}${head}${tail}`);
	}
	function publish(animate) {
		const run = runRef.current;
		setTrials(trialsRef.current);
		setCounts(countsRef.current.slice());
		setRecent(recentRef.current.slice());
		setLast(lastRef.current);
		setRunPlan(run ? {
			total: run.total,
			left: run.remaining
		} : (prev) => prev ? {
			...prev,
			left: 0
		} : prev);
		if (animate) setPoseKey((k) => k + 1);
	}
	function halt(paused) {
		if (runRef.current) runRef.current.stop = true;
		stopTimer();
		runRef.current = null;
		setRunning(false);
		if (paused) {
			publish(false);
			describe("Paused.");
		}
	}
	function beginRun(count) {
		const n = Math.max(1, Math.min(5e4, Math.floor(count)));
		if (!Number.isFinite(n)) return;
		stopTimer();
		runRef.current = {
			stop: false,
			remaining: n,
			total: n
		};
		setRunning(true);
		setRunPlan({
			total: n,
			left: n
		});
		timerRef.current = window.setTimeout(() => pumpRef.current(), 0);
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
		let drawn = null;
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
			setRunPlan((prev) => prev ? {
				...prev,
				left: 0
			} : prev);
			describe(run.stop ? "Paused." : "Batch finished.");
			return;
		}
		timerRef.current = window.setTimeout(() => pumpRef.current(), spec.gap);
	};
	function applyConfig(next, runAfter, add) {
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
		if (Math.abs(next - configRef.current.pHeads) < 5e-4) return;
		applyConfig({
			...configRef.current,
			pHeads: next
		}, false);
		setSummary("Weight changed. Previous flips were cleared so the chart matches this coin.");
	}
	actionsRef.current = {
		toggle,
		step,
		reset
	};
	(0, import_react.useEffect)(() => {
		setMounted(true);
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const syncMotion = () => {
			reduceRef.current = mq.matches;
		};
		syncMotion();
		mq.addEventListener("change", syncMotion);
		const onKey = (event) => {
			const target = event.target;
			if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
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
	const outcomes = (0, import_react.useMemo)(() => listOutcomes(config.experiment, config.sides), [config.experiment, config.sides]);
	const theory = (0, import_react.useMemo)(() => theoryProbs(config.experiment, config.sides, config.pHeads), [
		config.experiment,
		config.sides,
		config.pHeads
	]);
	const gap = (0, import_react.useMemo)(() => largestGap(counts, theory, outcomes, trials), [
		counts,
		theory,
		outcomes,
		trials
	]);
	const mean = sampleMean(config.experiment, config.sides, counts, trials);
	const expectedMean = theoryMean(config.experiment, config.sides, config.pHeads);
	const rows = outcomes.map((outcome, index) => {
		const count = counts[index] ?? 0;
		const p = theory[index] ?? 0;
		return {
			label: outcome.label,
			observed: trials > 0 ? count / trials : 0,
			theory: p,
			count,
			expected: p * trials
		};
	});
	const maxObs = rows.reduce((max, row) => Math.max(max, row.observed), 0);
	const maxTheory = rows.reduce((max, row) => Math.max(max, row.theory), 0);
	const maxCount = rows.reduce((max, row) => Math.max(max, row.count, row.expected), 0);
	const yMax = view === "probability" ? Math.min(1, Math.max(.08, maxObs, maxTheory) * 1.28) : Math.max(1, maxCount * 1.18);
	const stretched = view === "probability" && trials > 0 && trials < 40 && maxObs > maxTheory * 2.4;
	const speed = SPEEDS[config.speed] ?? SPEEDS[1];
	const weightPending = Math.abs(draftHeads - config.pHeads) >= 5e-4;
	const note = insight({
		experiment: config.experiment,
		trials,
		pHeads: config.pHeads,
		gap
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen w-full max-w-6xl min-w-0 flex-col gap-5 overflow-x-clip px-4 py-6 sm:px-6 sm:py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "sr-only",
				"aria-live": "polite",
				children: summary
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium text-copper",
							children: "Probability bench"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 font-display text-4xl text-ink sm:text-5xl",
							children: "Chance Bench"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-base text-muted",
							children: "Run a coin or dice until the histogram settles on the theory. Small samples swing. Large ones get stubborn."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid w-full grid-cols-3 gap-2 sm:max-w-md",
					role: "group",
					"aria-label": "Lessons",
					children: LESSONS.map((lesson) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "press min-h-11 w-full rounded-xl bg-surface px-2.5 py-2 text-left shadow-card sm:px-3",
						onClick: () => applyConfig({
							experiment: lesson.experiment,
							sides: lesson.sides,
							pHeads: lesson.pHeads,
							speed: lesson.speed
						}, true, lesson.add),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-sm font-semibold text-ink",
							children: lesson.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-xs text-muted",
							children: lesson.detail
						})]
					}, lesson.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-w-0 gap-4 lg:grid-cols-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex min-w-0 flex-col gap-4 lg:col-span-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-1 rounded-2xl bg-line p-1",
							role: "group",
							"aria-label": "Experiment",
							children: MODES.map((item) => {
								const pressed = item.id === config.experiment;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": pressed,
									className: `press min-h-11 rounded-xl px-2 text-sm font-semibold ${pressed ? "bg-surface text-ink shadow-press" : "text-muted"}`,
									onClick: () => {
										if (item.id === config.experiment) return;
										applyConfig({
											...configRef.current,
											experiment: item.id
										}, false);
									},
									children: item.label
								}, item.id);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl bg-surface p-4 shadow-card sm:p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stage, {
									experiment: config.experiment,
									sides: config.sides,
									last,
									poseKey
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-center text-sm text-muted",
									"data-testid": "last-outcome",
									children: last ? config.experiment === "sum" && last.faces.length === 2 ? `Last total ${last.label} · ${last.faces[0]} + ${last.faces[1]}` : `Last outcome · ${last.label}` : "Waiting for the first trial"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4 flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"data-testid": "run-button",
											className: "press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-copper px-4 font-semibold text-surface sm:flex-none sm:px-5",
											onClick: toggle,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RunGlyph, { running }), running ? "Pause" : trials === 0 ? "Run" : "Add trials"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											className: "press inline-flex h-12 min-w-11 flex-1 items-center justify-center gap-2 rounded-xl bg-paper px-4 font-medium text-ink disabled:opacity-40 sm:flex-none",
											onClick: step,
											disabled: running,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
												className: "size-4",
												"aria-hidden": true
											}), "Step"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											className: "press inline-flex h-12 min-w-11 flex-1 items-center justify-center gap-2 rounded-xl bg-paper px-4 font-medium text-ink sm:flex-none",
											onClick: reset,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
												className: "size-4",
												"aria-hidden": true
											}), "Reset"]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 h-1.5 overflow-hidden rounded-full bg-line",
									"aria-hidden": true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-copper transition-[width] duration-150 ease-out",
										style: { width: runPlan && runPlan.total > 0 ? `${(runPlan.total - runPlan.left) / runPlan.total * 100}%` : "0%" }
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-sm tabular-nums text-muted",
									children: running && runPlan ? `Adding ${runPlan.total.toLocaleString("en-US")} · ${runPlan.left.toLocaleString("en-US")} left` : runPlan && runPlan.left === 0 ? "Batch finished. Add more, or reset." : "Space runs and pauses. N steps. R resets."
								}),
								recent.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted",
										children: "Latest"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
										className: "mt-2 flex max-w-full gap-1.5 overflow-x-auto pb-1",
										children: recent.map((label, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
											className: "shrink-0 rounded-lg bg-paper px-2.5 py-1 text-sm font-medium tabular-nums text-ink",
											children: label
										}, `${index}-${label}`))
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-3xl bg-surface p-4 shadow-card sm:p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-ink",
									htmlFor: "trial-count",
									children: "Trials to add"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-col gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "trial-count",
										"data-testid": "trial-input",
										className: "h-11 w-full rounded-xl bg-paper px-3 font-medium tabular-nums text-ink shadow-press",
										type: "number",
										min: 1,
										max: 5e4,
										value: addCount,
										onChange: (event) => {
											const value = Number(event.target.value);
											if (!Number.isFinite(value)) return;
											setAddCount(Math.max(1, Math.min(5e4, Math.floor(value))));
										}
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-1.5",
										children: PRESETS.map((preset) => {
											const pressed = addCount === preset;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-pressed": pressed,
												className: `press h-11 min-w-11 flex-1 rounded-xl px-3 text-sm font-medium tabular-nums ${pressed ? "bg-ink text-surface" : "bg-paper text-ink"}`,
												onClick: () => setAddCount(preset),
												children: preset >= 1e3 ? `${preset / 1e3}k` : preset
											}, preset);
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "mt-4 block text-sm font-medium text-ink",
									htmlFor: "speed",
									children: ["Speed · ", speed.label]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: speed.hint
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "speed",
									className: "mt-3 w-full",
									type: "range",
									min: 0,
									max: SPEEDS.length - 1,
									step: 1,
									value: config.speed,
									"aria-valuetext": `${speed.label}. ${speed.hint}`,
									onChange: (event) => {
										const speedIndex = Number(event.target.value);
										const next = {
											...configRef.current,
											speed: speedIndex
										};
										configRef.current = next;
										setConfig(next);
									}
								}),
								config.experiment !== "coin" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium text-ink",
										id: "sides-label",
										children: config.experiment === "sum" ? "Faces on each die" : "Faces"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-2 flex flex-wrap gap-1.5",
										role: "group",
										"aria-labelledby": "sides-label",
										children: DIE_SIDES.map((sides) => {
											const pressed = config.sides === sides;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-pressed": pressed,
												className: `press h-11 min-w-11 rounded-xl px-3 text-sm font-semibold tabular-nums ${pressed ? "bg-ink text-surface" : "bg-paper text-ink"}`,
												onClick: () => {
													if (sides === config.sides) return;
													applyConfig({
														...configRef.current,
														sides
													}, false);
												},
												children: sides
											}, sides);
										})
									})]
								}),
								config.experiment === "coin" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-baseline justify-between text-sm font-medium text-ink",
											htmlFor: "weight",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "True chance of heads" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "tabular-nums text-copper",
												children: [Math.round(draftHeads * 100), "%"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "weight",
											className: "mt-3 w-full",
											type: "range",
											min: 0,
											max: 1,
											step: .01,
											value: draftHeads,
											"aria-valuetext": `${Math.round(draftHeads * 100)} percent heads`,
											onChange: (event) => {
												const next = Number(event.target.value);
												setDraftHeads(next);
												draftRef.current = next;
												if (trialsRef.current === 0) {
													const updated = {
														...configRef.current,
														pHeads: next
													};
													configRef.current = updated;
													setConfig(updated);
												}
											},
											onPointerUp: commitWeight,
											onBlur: commitWeight,
											onKeyUp: commitWeight
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-sm text-muted",
											children: weightPending ? `Release to use ${Math.round(draftHeads * 100)}% and clear ${trials.toLocaleString("en-US")} old trials.` : draftHeads === .5 ? "Fair coin. Move the weight if you want the bars to chase a different line." : "Unfair on purpose. The histogram should find this weight, not 50%."
										})
									]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex min-w-0 flex-col gap-4 lg:col-span-7",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-3xl bg-surface p-4 shadow-card sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-2xl text-ink",
									children: "Histogram"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-muted",
									children: "Copper is what happened. Pine is what should happen if you repeat this forever."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-1 rounded-xl bg-paper p-1",
									role: "group",
									"aria-label": "Histogram units",
									children: [["probability", "Probability"], ["counts", "Counts"]].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": view === id,
										className: `press h-10 rounded-lg px-3 text-sm font-medium ${view === id ? "bg-surface text-ink shadow-press" : "text-muted"}`,
										onClick: () => setView(id),
										children: label
									}, id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 flex flex-wrap gap-4 text-sm text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "h-3 w-3 rounded-sm bg-copper",
										"aria-hidden": true
									}), "Observed"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "h-0 w-6 border-t-2 border-dashed border-pine",
										"aria-hidden": true
									}), "Theory"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 h-64 w-full sm:h-80",
								"data-testid": "histogram",
								children: mounted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
									width: "100%",
									height: "100%",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ComposedChart, {
										data: rows,
										margin: {
											top: 12,
											right: 8,
											left: 0,
											bottom: 0
										},
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
												vertical: false,
												stroke: "var(--color-line)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
												dataKey: "label",
												tick: {
													fill: "var(--color-muted)",
													fontSize: 12
												},
												axisLine: false,
												tickLine: false,
												interval: rows.length > 14 ? 1 : 0
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
												domain: [0, yMax],
												tick: {
													fill: "var(--color-muted)",
													fontSize: 12
												},
												axisLine: false,
												tickLine: false,
												width: 48,
												tickFormatter: (value) => view === "probability" ? `${Math.round(value * 100)}%` : compactTick(value)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
												content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartTip, { view }),
												cursor: { fill: "var(--color-paper)" }
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
												dataKey: view === "probability" ? "observed" : "count",
												fill: "var(--color-copper)",
												radius: [
													4,
													4,
													0,
													0
												],
												isAnimationActive: false,
												maxBarSize: 42
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
												type: "linear",
												dataKey: view === "probability" ? "theory" : "expected",
												stroke: "var(--color-pine)",
												strokeWidth: 2,
												strokeDasharray: "5 4",
												dot: rows.length <= 12 ? {
													r: 3,
													fill: "var(--color-pine)",
													strokeWidth: 0
												} : false,
												isAnimationActive: false
											})
										]
									})
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full rounded-2xl bg-paper" })
							}),
							stretched && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-muted",
								children: "The axis is stretched by an early streak. It zooms in as the sample grows."
							}),
							view === "counts" && trials === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-muted",
								children: "Counts start at zero, so the theory line is flat until you run. Probability view shows the target shape first."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Trials so far",
								value: trials.toLocaleString("en-US"),
								detail: running ? "Running" : trials === 0 ? "Nothing yet" : "Sample kept until you reset",
								testId: "trial-readout"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: measureLabel(config.experiment),
								value: mean == null ? "—" : formatMeasure(config.experiment, mean),
								detail: `Theory ${formatMeasure(config.experiment, expectedMean)}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Largest gap",
								value: gap ? `${gap.absPp.toFixed(1)} pp` : "—",
								detail: gap ? `On ${gap.label}` : "Appears after the first trial"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: gap ? `${gap.label} seen` : "Worst bin",
								value: gap ? gap.count.toLocaleString("en-US") : "—",
								detail: gap ? `Expected ${formatExpected(gap.expected)}` : "Count versus theory"
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-w-0 gap-4 lg:grid-cols-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 rounded-3xl bg-surface p-4 shadow-card sm:p-5 lg:col-span-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-2xl text-ink",
							children: mode.label
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-ink",
							children: mode.blurb
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-pine",
							children: mode.formula
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-base text-ink",
							children: note
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-muted",
							children: "The next trial does not remember the last one. A run of heads does not make tails “due.” The average just gets harder to push around."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "min-w-0 overflow-hidden rounded-3xl bg-surface shadow-card lg:col-span-7",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "max-h-80 overflow-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full min-w-xl text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("caption", {
									className: "sr-only",
									children: "Observed results compared with theoretical probability"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "sticky top-0 bg-surface text-muted",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3 text-left font-medium",
											children: "Outcome"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-3 text-right font-medium",
											children: "Seen"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-3 text-right font-medium",
											children: "Expected"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-3 text-right font-medium",
											children: "Share"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-3 text-right font-medium",
											children: "Theory"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3 text-right font-medium",
											children: "Gap"
										})
									] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((row, index) => {
									const signed = (row.observed - row.theory) * 100;
									const hot = gap != null && gap.index === index && trials > 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: hot ? "bg-paper" : void 0,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-2.5 text-left font-medium text-ink",
												children: row.label
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right tabular-nums",
												children: row.count.toLocaleString("en-US")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right tabular-nums text-muted",
												children: trials === 0 ? "—" : formatExpected(row.expected)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right tabular-nums",
												children: trials === 0 ? "—" : formatPct(row.observed)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right tabular-nums text-pine",
												children: formatPct(row.theory)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `px-4 py-2.5 text-right tabular-nums ${trials === 0 ? "text-muted" : signed > .3 ? "text-copper" : signed < -.3 ? "text-pine" : "text-muted"}`,
												children: trials === 0 ? "—" : formatGapPp(signed)
											})
										]
									}, row.label);
								}) })
							]
						})
					})
				})]
			})
		]
	});
}
function Stat({ label, value, detail, testId }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl bg-surface px-4 py-3 shadow-card",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 font-display text-3xl tabular-nums text-ink",
				"data-testid": testId,
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: detail
			})
		]
	});
}
function RunGlyph({ running }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "relative grid size-5 place-items-center",
		"aria-hidden": true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `absolute inset-0 grid place-items-center transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${running ? "scale-100 opacity-100 blur-none" : "scale-[0.25] opacity-0 blur-[4px]"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-5" })
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `grid place-items-center transition-[opacity,filter,scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${running ? "scale-[0.25] opacity-0 blur-[4px]" : "scale-100 opacity-100 blur-none"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "ml-0.5 size-5" })
		})]
	});
}
function Stage({ experiment, sides, last, poseKey }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-36 items-center justify-center gap-3 py-2",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: poseKey > 0 ? "settle flex items-center justify-center gap-3" : "flex items-center justify-center gap-3",
			children: experiment === "coin" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoinFace, { heads: last == null ? null : last.index === 0 }) : experiment === "die" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DieFace, {
				value: last?.faces[0] ?? null,
				sides
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DieFace, {
					value: last?.faces[0] ?? null,
					sides
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-display text-2xl text-muted",
					"aria-hidden": true,
					children: "+"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DieFace, {
					value: last?.faces[1] ?? null,
					sides
				})
			] })
		})
	}, poseKey);
}
function CoinFace({ heads }) {
	const tails = heads === false;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `grid size-28 place-items-center rounded-full font-display text-5xl shadow-card sm:size-32 ${tails ? "bg-ink text-surface" : "bg-surface text-ink"}`,
		style: { boxShadow: "inset 0 0 0 7px var(--color-copper), var(--shadow-card)" },
		"aria-hidden": true,
		children: heads == null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Disc, { className: "size-8 text-copper" }) : tails ? "T" : "H"
	});
}
function DieFace({ value, sides }) {
	const pips = value != null && sides <= 6 && value <= 6 ? PIP_MASK[value] : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid size-24 place-items-center rounded-2xl bg-surface shadow-card ring-2 ring-copper sm:size-28",
		"aria-hidden": true,
		children: value == null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dices, { className: "size-8 text-copper" }) : pips ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid h-full w-full grid-cols-3 grid-rows-3 p-2.5 sm:p-3",
			children: pips.map((on, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "grid place-items-center",
				children: on ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-2.5 rounded-full bg-ink sm:size-3" }) : null
			}, index))
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-display text-4xl tabular-nums sm:text-5xl",
			children: value
		})
	});
}
function compactTick(value) {
	if (value >= 1e3) return `${Math.round(value / 100) / 10}k`;
	return `${Math.round(value)}`;
}
function ChartTip({ active, payload, view }) {
	const row = payload?.[0]?.payload;
	if (!active || !row) return null;
	const signed = (row.observed - row.theory) * 100;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl bg-ink px-3 py-2 text-sm text-surface shadow-card",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-display text-lg",
				children: row.label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "tabular-nums",
				children: [
					"Seen ",
					row.count.toLocaleString("en-US"),
					view === "probability" ? ` · ${formatPct(row.observed)}` : ""
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "tabular-nums",
				children: [
					"Theory ",
					formatPct(row.theory),
					row.expected > 0 ? ` · expected ${formatExpected(row.expected)}` : ""
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "tabular-nums",
				children: row.count === 0 && row.expected === 0 ? "No trials yet" : `Gap ${formatGapPp(signed)}`
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChanceBench, {});
}
export { Home as component };
