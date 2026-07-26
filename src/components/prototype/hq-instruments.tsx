// PROTOTYPE — throwaway (wayfinder #101). Three takes on the HQ glass's
// instrument block, switchable on the real page with ?hq=tiles|trays|rail
// (dev builds only). No param mounts the shipped three tiles, so the baseline
// is one keypress away.
//
// The question (#101, inherited from #95): how should the glass draw its
// instruments, so that one project's separate dashboards read as consolidated
// into one frame, and so that the same instruments later read as consolidated
// across four projects?
//
// The invariant these takes are judged against, in the dev's words:
//   1. a recognizable structure — things must not jump around too quickly
//   2. distinct styles for different kinds of insight or metric
//   3. it must be very clear that readouts from different dashboards are
//      consolidated, across one project first and across several later
//
// Two rules every take here obeys, and they are the reason the takes differ
// less than they might:
//   - Every slot exists from t=0. A tray with no project behind it dashes in
//     unlit ink (#91's convention) rather than being absent, so no instrument
//     ever appears or disappears mid-loop. This is invariant 1, and it also
//     kills the `MRR € 0` defect #95 left on the table: MRR is not zero for
//     the first 28.92s, it is not wired.
//   - The state is named, never the color: hqi-reporting / hqi-idle /
//     hqi-unwired.
//
// The timeline is frozen (#95). Nothing here moves a beat; storyAt/worldAt are
// untouched and every value below is a pure function of the same story clock.
//
// WHAT IS INVENTED HERE. Analytics traffic, the waitlist and MRR are the real
// story tables. Email, database and auth have no numbers in the story at all,
// so takes `trays` and `rail` derive them from each project's own view
// integral (see READINGS). They are shape, not data. If `trays` wins, #102 has
// to decide what those three trays actually read.
//
// Remove with hq-instruments.css and the `tiles` seam in hero-demo.tsx /
// hero.tsx / routes/index.tsx.
import { useEffect, useState } from "react";
import { __story, type World } from "#/components/landing/hero-demo";
import "#/components/prototype/hq-instruments.css";

const { CH, VIEW_RATES, WAITLIST_RATE, integ, integRaw, rateAt, fmt } = __story;

export type HqVariant = "tiles" | "trays" | "rail";

const ORDER: (HqVariant | null)[] = [null, "tiles", "trays", "rail"];
const NAMES: Record<HqVariant, string> = {
	tiles: "A · three tiles, per-project and state-bearing",
	trays: "B · one instrument per tray, five",
	rail: "C · three aggregate tiles under a consolidation rail",
};

/* ------------------------------------------------------------- trays --- */

type TrayId = 0 | 1 | 2 | 3 | 4;

const TRAYS: { id: TrayId; etch: string; instrument: string }[] = [
	{ id: 0, etch: "ANALYTICS", instrument: "TRAFFIC" },
	{ id: 1, etch: "EMAIL", instrument: "DELIVERED" },
	{ id: 2, etch: "DATABASE", instrument: "ROWS" },
	{ id: 3, etch: "AUTH", instrument: "SESSIONS" },
	{ id: 4, etch: "PAYMENTS", instrument: "MRR" },
];

// A project feeds a tray once it is past WIRING…. A retired project keeps
// feeding, because its numbers are still inside the total — its pip goes to
// the off state rather than vanishing.
function feeders(w: World, tray: TrayId) {
	return w.projects.filter(
		(p) => p.status !== "prov" && p.status !== "out" && p.picks.includes(tray),
	);
}

// The pip row is four fixed slots in cast order, so a pip lighting is the only
// thing that moves. (Demo-specific: the cast is four. A real HQ would need a
// count, not a row.)
function pipsFor(w: World, tray: TrayId) {
	const fed = new Map(feeders(w, tray).map((p) => [p.name, p]));
	return CH.map((ch) => {
		const p = fed.get(ch.name);
		if (!p) return { name: ch.name, cls: "lp-sq-none" };
		if (p.status === "down") return { name: p.name, cls: "lp-sq-down" };
		if (p.status === "off") return { name: p.name, cls: "lp-sq-off" };
		return { name: p.name, cls: "lp-sq-up" };
	});
}

// Whose numbers these are. One project names itself; several are counted.
function scopeOf(w: World, tray: TrayId) {
	const fed = feeders(w, tray);
	if (fed.length === 0) return "NOT WIRED";
	if (fed.length === 1) return fed[0].name;
	return `${fed.length} PROJECTS`;
}

/* ---------------------------------------------------------- readings --- */

// Views are the story's own table. Everything below the first entry is derived
// from them, because the story has no email/database/auth numbers — see the
// header note.
const viewsOf = (w: World, tray: TrayId) =>
	feeders(w, tray).reduce(
		(s, p) => s + integRaw(VIEW_RATES[p.name] ?? [], w.t),
		0,
	);

type Reading =
	| { kind: "rate"; state: State; n: number }
	| { kind: "ratio"; state: State; pct: number | null; sent: number }
	| { kind: "count"; state: State; n: number }
	| { kind: "money"; state: State; n: number };

type State = "reporting" | "idle" | "unwired";

function stateOf(w: World, tray: TrayId, moving: boolean): State {
	if (feeders(w, tray).length === 0) return "unwired";
	return moving ? "reporting" : "idle";
}

function readingFor(w: World, tray: TrayId): Reading {
	if (tray === 0) {
		const n = Math.round(
			feeders(w, 0).reduce(
				(s, p) => s + rateAt(VIEW_RATES[p.name] ?? [], w.t),
				0,
			) * 60,
		);
		return { kind: "rate", state: stateOf(w, 0, n > 0), n };
	}
	if (tray === 1) {
		const sent = Math.floor(viewsOf(w, 1) * 0.09);
		const pct = sent > 0 ? 100 - 0.8 * Math.min(1, sent / 60) : null;
		return { kind: "ratio", state: stateOf(w, 1, sent > 0), pct, sent };
	}
	if (tray === 2) {
		const n = Math.floor(viewsOf(w, 2) * 2.7);
		return { kind: "count", state: stateOf(w, 2, n > 0), n };
	}
	if (tray === 3) {
		const n = Math.floor(viewsOf(w, 3) * 0.22);
		return { kind: "count", state: stateOf(w, 3, n > 0), n };
	}
	return { kind: "money", state: stateOf(w, 4, w.mrr > 0), n: w.mrr };
}

const waitlistOf = (w: World) => integ(WAITLIST_RATE, w.t);

/* -------------------------------------------------------- shared bits --- */

function Pips({ w, tray }: { w: World; tray: TrayId }) {
	return (
		<span className="hqi-pips" title={scopeOf(w, tray)}>
			{pipsFor(w, tray).map((p) => (
				<span className={`lp-sq ${p.cls}`} key={p.name} />
			))}
		</span>
	);
}

// Dashes carry the shape of the value they stand in for (#91).
function Value({ r }: { r: Reading }) {
	if (r.state === "unwired") {
		const dash =
			r.kind === "rate"
				? "----/min"
				: r.kind === "ratio"
					? "--.-%"
					: r.kind === "money"
						? "€ ---"
						: "----";
		return <span className="hqi-num hqi-dash">{dash}</span>;
	}
	if (r.kind === "rate") return <span className="hqi-num">{fmt(r.n)}/min</span>;
	if (r.kind === "ratio")
		return (
			<span className="hqi-num">
				{r.pct === null ? "—" : `${r.pct.toFixed(1)}%`}
			</span>
		);
	if (r.kind === "money") return <span className="hqi-num">€ {fmt(r.n)}</span>;
	return <span className="hqi-num">{fmt(r.n)}</span>;
}

function Trend({ trend }: { trend: number[] }) {
	const max = Math.max(...trend, 1);
	return (
		<span className="hqi-trend">
			{trend.map((r, i) => (
				<span
					className="hqi-trend-bar"
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length sample strip
					key={i}
					style={{ height: `${Math.max(8, (r / max) * 100)}%` }}
				/>
			))}
		</span>
	);
}

function Meter({ pct }: { pct: number | null }) {
	return (
		<span className="hqi-meter">
			<span className="hqi-meter-fill" style={{ width: `${pct ?? 0}%` }} />
		</span>
	);
}

/* ============================================ A — tiles ================ */
// Three tiles, no new element and no new height. Each tile keeps the kind it
// already had (counter, rate, money) and gains two things: a state, so an
// unwired tray dashes instead of reading zero, and a scope line naming whose
// numbers it is showing. The scope line is the whole consolidation argument
// here — it is the only place the reader is told the number is a sum.

function TakeTiles({ w }: { w: World }) {
	const traffic = readingFor(w, 0);
	const mrr = readingFor(w, 4);
	const wl = waitlistOf(w);
	const wlState: State =
		feeders(w, 0).length === 0 ? "unwired" : wl > 0 ? "reporting" : "idle";
	return (
		<div className="hqi-tiles">
			<div className={`hqi-tile hqi-${wlState}`}>
				<span className="hd-etch">WAITLIST</span>
				{wlState === "unwired" ? (
					<span className="hqi-num hqi-dash">----</span>
				) : (
					<span className="hqi-num">{fmt(wl)}</span>
				)}
				<Scope w={w} tray={0} />
			</div>

			<div className={`hqi-tile hqi-${traffic.state}`}>
				<span className="hd-etch">TRAFFIC</span>
				<span className="hqi-row">
					<Value r={traffic} />
					<Trend trend={w.trend} />
				</span>
				<Scope w={w} tray={0} />
			</div>

			<div className={`hqi-tile hqi-${mrr.state}`}>
				<span className="hd-etch">MRR</span>
				<Value r={mrr} />
				<Scope w={w} tray={4} />
			</div>
		</div>
	);
}

// The ownership transition, drawn: the line re-keys when the scope changes, so
// landing-page becoming `2 PROJECTS` is a visible beat rather than a silent
// relabel.
function Scope({ w, tray }: { w: World; tray: TrayId }) {
	const s = scopeOf(w, tray);
	return (
		<span className="hqi-scope hd-etch" key={s}>
			{s}
		</span>
	);
}

/* ============================================ B — trays ================ */
// One instrument per tray. Five slots, fixed from t=0, four instrument styles
// so a counter, a rate, a ratio and a money figure do not read as one shape
// repeated. Analytics spans two columns because it carries the trend and the
// waitlist, which is a custom property of that tray rather than a tray of its
// own (#95). Every instrument carries its own pip row, so the consolidation is
// read per instrument.

function TakeTrays({ w }: { w: World }) {
	return (
		<div className="hqi-trays">
			{TRAYS.map((tray) => {
				const r = readingFor(w, tray.id);
				return (
					<div
						className={`hqi-tray hqi-${r.state} hqi-tray-${tray.id}`}
						key={tray.id}
					>
						<span className="hqi-tray-head">
							<span className="hd-etch">{tray.etch}</span>
							<Pips w={w} tray={tray.id} />
						</span>
						<span className="hqi-tray-etch hd-etch">{tray.instrument}</span>
						{tray.id === 0 ? (
							<>
								<span className="hqi-row">
									<Value r={r} />
									<Trend trend={w.trend} />
								</span>
								<span className="hqi-custom">
									<span className="hd-etch">WAITLIST</span>
									<span className="hqi-sub-num">
										{r.state === "unwired" ? "----" : fmt(waitlistOf(w))}
									</span>
								</span>
							</>
						) : (
							<Value r={r} />
						)}
						{tray.id === 1 && r.state !== "unwired" && (
							<Meter pct={r.kind === "ratio" ? r.pct : null} />
						)}
					</div>
				);
			})}
		</div>
	);
}

/* ============================================ C — rail ================= */
// The tiles stay three and stay aggregate — untouched in kind from what ships
// today, except that MRR dashes when it is not wired. One new element carries
// the whole consolidation: a rail above the tiles, five tray cells wide, each
// cell a tray and the projects feeding it. The rail's left etch names the
// scope, so the ownership transition happens in one place instead of three.

function TakeRail({ w }: { w: World }) {
	const traffic = readingFor(w, 0);
	const mrr = readingFor(w, 4);
	const wl = waitlistOf(w);
	const live = w.projects.filter(
		(p) => p.status !== "prov" && p.status !== "out",
	);
	const scope =
		live.length === 0
			? "NO PROJECTS"
			: live.length === 1
				? live[0].name
				: `${live.length} PROJECTS`;
	return (
		<div className="hqi-railwrap">
			<div className="hqi-rail">
				<span className="hqi-rail-lead">
					<span className="hd-etch">CONSOLIDATED FROM</span>
					<span className="hqi-rail-scope" key={scope}>
						{scope}
					</span>
				</span>
				{TRAYS.map((tray) => {
					const on = feeders(w, tray.id).length > 0;
					return (
						<span
							className={`hqi-rail-cell hqi-${on ? "reporting" : "unwired"}`}
							key={tray.id}
						>
							<span className="hd-etch">{tray.etch}</span>
							<Pips w={w} tray={tray.id} />
						</span>
					);
				})}
			</div>
			<div className="hqi-tiles">
				<div className="hqi-tile">
					<span className="hd-etch">WAITLIST</span>
					<span className="hqi-num">{fmt(wl)}</span>
				</div>
				<div className="hqi-tile">
					<span className="hd-etch">TRAFFIC</span>
					<span className="hqi-row">
						<Value r={traffic} />
						<Trend trend={w.trend} />
					</span>
				</div>
				<div className={`hqi-tile hqi-${mrr.state}`}>
					<span className="hd-etch">MRR</span>
					<Value r={mrr} />
				</div>
			</div>
		</div>
	);
}

/* --------------------------------------------------------- dispatcher --- */

export function HqInstruments({
	w,
	variant,
}: {
	w: World;
	variant: HqVariant;
}) {
	if (variant === "tiles") return <TakeTiles w={w} />;
	if (variant === "trays") return <TakeTrays w={w} />;
	return <TakeRail w={w} />;
}

/* ---------------------------------------------------------- switcher --- */

// `active` stays true once ?hq= has been seen, so cycling to the shipped
// baseline keeps the bar on screen. The baseline is the comparison, so
// reaching it must not strand the reader in the URL bar.
export function useHqPass(): [
	HqVariant | null,
	(v: HqVariant | null) => void,
	boolean,
] {
	const [variant, setVariant] = useState<HqVariant | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("hq");
		if (v === "tiles" || v === "trays" || v === "rail") {
			setVariant(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: HqVariant | null) => {
		setVariant(v);
		const q = new URLSearchParams(window.location.search);
		q.set("hq", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [variant, update, active];
}

export function HqSwitcher({
	current,
	onChange,
}: {
	current: HqVariant | null;
	onChange: (v: HqVariant | null) => void;
}) {
	useEffect(() => {
		if (import.meta.env.PROD) return;
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement | null;
			if (
				t &&
				(t.tagName === "INPUT" ||
					t.tagName === "TEXTAREA" ||
					t.isContentEditable)
			)
				return;
			if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
			const i = ORDER.indexOf(current);
			onChange(
				e.key === "ArrowRight"
					? ORDER[(i + 1) % ORDER.length]
					: ORDER[(i - 1 + ORDER.length) % ORDER.length],
			);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [current, onChange]);

	if (import.meta.env.PROD) return null;

	const cycle = (dir: 1 | -1) => {
		const i = ORDER.indexOf(current);
		onChange(ORDER[(i + dir + ORDER.length) % ORDER.length]);
	};

	return (
		<div className="hqi-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous HQ take"
			>
				←
			</button>
			<span>
				{current === null
					? "HQ: LIVE — three aggregate tiles, as shipped"
					: `HQ ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button type="button" onClick={() => cycle(1)} aria-label="Next HQ take">
				→
			</button>
		</div>
	);
}
