// The hero HQ demo, promoted from the v2 prototype (#26 overlay layout,
// #47 story v2, #46 beat milestones, #53 clock + --tod-glow). One glass:
// the dashboard is always full, the deploy form slides in as a right-side
// sheet and hides after each deploy. The loop is a pure function of time —
// worldAt(t) — driven by one rAF clock, so the YouTube-style scrubber
// (chapter titles, milestone diamonds) replays any moment exactly.
// #86 puts a warp between the clock and the story so records play in slow
// motion; the scrubber reads the same mapping, so a diamond still sits
// where seeking to it lands.
// Story: landing-page → shipnote → cronpilot (owns the incident) →
// snapkit (slow start → viral → first revenue), then ALL QUIET, teardown,
// empty, loop. Reduced motion gets a static composed frame mid-story; the
// scrubber still seeks, each click a discrete jump.
// #102 replaces the three aggregate tiles with one instrument per integration
// tray, five of them, standing in a left rail so the deploy sheet covers story
// text and nothing else (#101 the shape, #103 the geometry, #104 the
// readings). This file owns the story and the numbers; hq-instruments.tsx
// draws them.
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { consoleCssVars } from "#/components/landing/console-vars";
import {
	type Instrument,
	Instruments,
	type Reading,
} from "#/components/landing/hq-instruments";
import { useLocalTime } from "#/components/landing/local-time";
import "#/components/landing/hero-demo.css";

/* ----------------------------------------------------------- the story -- */

// Analytics first and always preselected.
const INTEGRATIONS = [
	{ id: "analytics", label: "Analytics", spec: "on your server", chip: "AN" },
	{ id: "email", label: "Email", spec: "transactional", chip: "EM" },
	{ id: "db", label: "Database", spec: "live data", chip: "DB" },
	{ id: "auth", label: "Auth", spec: "sessions, oauth", chip: "AU" },
	{ id: "payments", label: "Payments", spec: "checkout + billing", chip: "PA" },
];

// typeLen keeps the original storyboard's typing window (#47): a shorter
// display name finishes typing early, which reads as a natural pause
// before the integration picks.
const CAST = [
	{ name: "landing-page", typeLen: 12, picks: [0, 1], dwell: 2.4 },
	{ name: "shipnote", typeLen: 11, picks: [0, 2, 3], dwell: 5.4 },
	{ name: "cronpilot", typeLen: 16, picks: [0, 1, 2, 3], dwell: 6.8 },
	{ name: "snapkit", typeLen: 15, picks: [0, 1, 2, 3, 4], dwell: 8.6 },
];

type Chapter = {
	name: string;
	picks: number[];
	plusAt: number; // ghost click on the "+ new" card
	formAt: number; // sheet slides in
	typeAt: number;
	rings: { pick: number; at: number }[]; // non-analytics selections
	readyAt: number;
	pressAt: number; // Deploy fires, form dims
	wireAt: number; // card appears, chips start lighting
	liveAt: number;
	hideAt: number; // sheet gone (quick)
	outAt: number; // teardown removal
};

const RING_GAPS = [0.34, 0.5, 0.28, 0.44];

function build() {
	const chapters: Chapter[] = [];
	let cursor = 1.3;
	for (const c of CAST) {
		const plusAt = cursor;
		const formAt = plusAt + 0.3;
		const typeAt = formAt + 0.45;
		let sel = typeAt + c.typeLen * 0.045 + 0.3;
		const rings = c.picks.slice(1).map((pick, i) => {
			const at = sel;
			sel += RING_GAPS[i % RING_GAPS.length];
			return { pick, at };
		});
		const readyAt = sel + 0.2;
		const pressAt = readyAt + 0.4;
		const wireAt = pressAt + 0.18;
		const liveAt = wireAt + 0.35 + c.picks.length * 0.22;
		const hideAt = liveAt + 0.15;
		chapters.push({
			name: c.name,
			picks: c.picks,
			plusAt,
			formAt,
			typeAt,
			rings,
			readyAt,
			pressAt,
			wireAt,
			liveAt,
			hideAt,
			outAt: 0,
		});
		cursor = hideAt + c.dwell;
	}
	const quietAt = cursor;
	chapters.forEach((ch, i) => {
		ch.outAt = quietAt + 0.5 + i * 0.55;
	});
	const emptyAt = chapters[chapters.length - 1].outAt + 0.55;
	return { chapters, quietAt, emptyAt, total: emptyAt + 1.7 };
}

const {
	chapters: CH,
	quietAt: QUIET_AT,
	emptyAt: EMPTY_AT,
	total: TOTAL,
} = build();

/* story event times, all derived from the chapter clock */
const SIGNUPS_AT = CH[1].liveAt + 0.3;
const LP_SPIKE: [number, number] = [CH[1].liveAt + 1.5, CH[1].liveAt + 4.2];
const MULTI: [number, number] = [CH[2].liveAt + 0.5, CH[2].liveAt + 3.8];
const DOWN: [number, number] = [CH[2].liveAt + 2.1, CH[2].liveAt + 4.1];
const RETIRE_AT = CH[3].liveAt + 0.9;
const VIRAL_AT = CH[3].liveAt + 2.7;
const VIRAL_END = VIRAL_AT + 3.6;
const PAYMENTS = [
	{ at: VIRAL_AT + 1.3, amt: 49, label: "checkout completed" },
	{ at: VIRAL_AT + 2.1, amt: 19, label: "subscription started" },
	{ at: VIRAL_AT + 2.9, amt: 120, label: "annual upgrade" },
];

/* deterministic metrics — piecewise rates integrated over t */
type Seg = [number, number, number]; // from, to, per-second

const VIEW_RATES: Record<string, Seg[]> = {
	"landing-page": [
		[CH[0].liveAt, LP_SPIKE[0], 2.5],
		[LP_SPIKE[0], LP_SPIKE[1], 30],
		[LP_SPIKE[1], MULTI[0], 4],
		[MULTI[0], MULTI[1], 24],
		[MULTI[1], CH[3].liveAt, 4],
		[CH[3].liveAt, RETIRE_AT, 2],
	],
	shipnote: [
		[CH[1].liveAt, MULTI[0], 1.8],
		[MULTI[0], DOWN[0], 18],
		[DOWN[1], QUIET_AT, 3],
	],
	cronpilot: [
		[CH[2].liveAt, MULTI[1], 26],
		[MULTI[1], QUIET_AT, 3.2],
	],
	snapkit: [
		[CH[3].liveAt, VIRAL_AT, 0.9],
		[VIRAL_AT, VIRAL_END, 55],
		[VIRAL_END, QUIET_AT, 16],
	],
};

// Rates sized so "100 on the waitlist" crosses before teardown (#46).
const WAITLIST_RATE: Seg[] = [
	[SIGNUPS_AT, MULTI[0], 2.4],
	[MULTI[0], MULTI[1], 7],
	[MULTI[1], VIRAL_AT, 2.8],
	[VIRAL_AT, VIRAL_END, 6.4],
	[VIRAL_END, QUIET_AT, 3],
];

/* ------------------------------------------------ the other three trays -- */
// Traffic, the waitlist and MRR are the story's own tables. Email, database
// and auth had no numbers at all, so #104 gave them their own: one Seg[] per
// project per tray, nine in all, anchored to story times that already exist.
// No beat moves.
//
// They are deliberately out of phase. Deriving all five instruments from one
// view integral, which is what the #101 prototype did, puts them in lockstep
// through cronpilot's window and draws one insight five times.
//
// Every reading is a flow noun summed over the live projects, never a stock.
// A flow leaves with the project that produced it, so the sum falls in the
// teardown, and that fall is the consolidation proving itself. A stored row
// count that halves when a project is deleted would read as data loss (#104).

// Email · SENT. Feeders are landing-page, cronpilot and snapkit. It stays
// small through the eight seconds it has to carry: the only honest source of
// transactional mail on a fresh landing page is the deploy notification, and
// the waitlist confirmations do not start until SIGNUPS_AT.
const SENT_RATES: Record<string, Seg[]> = {
	"landing-page": [
		[CH[0].liveAt, CH[0].liveAt + 0.8, 2.5], // the deploy notification
		[CH[0].liveAt + 0.8, SIGNUPS_AT, 0.32],
		[SIGNUPS_AT, MULTI[0], 0.75], // confirmations follow the waitlist
		[MULTI[0], MULTI[1], 1.5],
		[MULTI[1], RETIRE_AT, 0.55],
	],
	cronpilot: [
		[CH[2].liveAt, CH[2].liveAt + 0.8, 2.5],
		[CH[2].liveAt + 0.8, MULTI[1], 2.2],
		[MULTI[1], VIRAL_AT, 0.9],
		[VIRAL_AT, VIRAL_END, 1.6],
		[VIRAL_END, QUIET_AT, 0.8],
	],
	snapkit: [
		[CH[3].liveAt, CH[3].liveAt + 0.8, 2.5],
		[CH[3].liveAt + 0.8, VIRAL_AT, 0.6],
		[VIRAL_AT, VIRAL_END, 4.5],
		[VIRAL_END, QUIET_AT, 1.8],
	],
};

// Database · CONNECTIONS. A level rather than an integral, so these are read
// with rateAt: the figure is how many of the pool are in use right now.
// Feeders are shipnote, cronpilot and snapkit. This is the only reading whose
// denominator grows with the project count, so it draws the sum being
// assembled instead of asking the reader to trust that it is one.
const CONN_LEVELS: Record<string, Seg[]> = {
	shipnote: [
		[CH[1].liveAt, MULTI[0], 14],
		[MULTI[0], DOWN[0], 63],
		[DOWN[0], DOWN[1], 0], // the incident, in the one instrument that can show it
		[DOWN[1], CH[1].outAt, 22],
	],
	cronpilot: [
		[CH[2].liveAt, MULTI[1], 58],
		[MULTI[1], VIRAL_AT, 31],
		[VIRAL_AT, VIRAL_END, 44],
		[VIRAL_END, CH[2].outAt, 27],
	],
	snapkit: [
		[CH[3].liveAt, VIRAL_AT, 9],
		[VIRAL_AT, VIRAL_END, 96],
		[VIRAL_END, CH[3].outAt, 38],
	],
};
// one connection pool per project, at the Postgres default
const CONN_CAP = 100;

// Auth · LAST SIGN-IN. The clock reads the age of the newest sign-in across
// the feeders, so these tables are counted for their event times rather than
// their totals. Each project opens with a burst, because the first person to
// sign in to a freshly deployed app is the person who deployed it, and that
// keeps a wired tray from standing at a dash while it waits for a stranger.
//
// The rates are deliberately sparse. Three projects each signing someone in
// every second or two leaves the newest event permanently under a second old,
// and a clock that reads 00:00 AGO for twenty seconds is a pinned instrument
// rather than a recency one. Sign-ins land seconds apart here, so the figure
// counts up and resets where a reader can see it happen.
//
// The rates stop at QUIET_AT, so the clock ages up through ALL QUIET, which is
// what "nothing needs you" looks like on a recency instrument, and it is the
// one instrument that still moves while the others hold.
const SIGNIN_RATES: Record<string, Seg[]> = {
	shipnote: [
		[CH[1].liveAt, CH[1].liveAt + 0.12, 9], // the deploy's own first sign-in
		[CH[1].liveAt + 0.12, MULTI[0], 0.14],
		[MULTI[0], DOWN[0], 0.5],
		[DOWN[0], DOWN[1], 0], // nobody signs in to a project that is down
		[DOWN[1], QUIET_AT, 0.16],
	],
	cronpilot: [
		[CH[2].liveAt, CH[2].liveAt + 0.12, 9],
		[CH[2].liveAt + 0.12, MULTI[1], 0.3],
		[MULTI[1], VIRAL_AT, 0.1],
		[VIRAL_AT, QUIET_AT, 0.2],
	],
	snapkit: [
		[CH[3].liveAt, CH[3].liveAt + 0.12, 9],
		[CH[3].liveAt + 0.12, VIRAL_AT, 0.08],
		[VIRAL_AT, VIRAL_END, 0.55],
		[VIRAL_END, QUIET_AT, 0.2],
	],
};

function integRaw(segs: Seg[], t: number) {
	let sum = 0;
	for (const [a, b, r] of segs) sum += Math.max(0, Math.min(t, b) - a) * r;
	return sum;
}
function integ(segs: Seg[], t: number) {
	return Math.floor(integRaw(segs, t));
}
function rateAt(segs: Seg[], t: number) {
	for (const [a, b, r] of segs) if (t >= a && t < b) return r;
	return 0;
}
/* when the most recent event landed, inverted out of the same table that
   counts them — so a count and a clock read off one source and cannot
   disagree. Null until the first one lands. */
function lastEventAt(segs: Seg[], t: number) {
	const n = Math.floor(integRaw(segs, t));
	if (n < 1) return null;
	let acc = 0;
	for (const [a, b, r] of segs) {
		const span = Math.max(0, Math.min(t, b) - a) * r;
		if (r > 0 && acc + span >= n) return a + (n - acc) / r;
		acc += span;
	}
	return null;
}
function totalRate(t: number) {
	return Object.values(VIEW_RATES).reduce((s, segs) => s + rateAt(segs, t), 0);
}

function fmt(n: number) {
	return n.toLocaleString("en-US");
}

/* --------------------------------------------------- metric milestones -- */
// #46 — every crossing time is solved from the same deterministic rate
// integrals, so milestones never drift from what the instruments display.

function crossT(f: (t: number) => number, target: number) {
	let lo = 0;
	let hi = QUIET_AT;
	if (f(hi) < target) return Number.POSITIVE_INFINITY; // never crosses
	for (let i = 0; i < 48; i++) {
		const m = (lo + hi) / 2;
		if (f(m) >= target) hi = m;
		else lo = m;
	}
	return hi;
}

const viewsRaw = (t: number) =>
	Object.values(VIEW_RATES).reduce((s, segs) => s + integRaw(segs, t), 0);
const waitRaw = (t: number) => integRaw(WAITLIST_RATE, t);

type Milestone = {
	id: string;
	at: number; // metric crossing
	celAt: number; // celebration start (staggered so windows never overlap)
	celEnd: number; // celebration end (may be cut short by an incident)
	etch: string; // metric family, etched
	big: string; // headline
	sub: string;
};

const CEL_LEN = 2.6; // seconds a celebration holds

const MILESTONE_DEFS: Omit<Milestone, "celAt" | "celEnd">[] = [
	{
		id: "v100",
		at: crossT(viewsRaw, 100),
		etch: "TRAFFIC",
		big: "100th visitor",
		sub: "counted across every project",
	},
	{
		id: "p3",
		at: CH[2].liveAt,
		etch: "PROJECTS",
		big: "3 projects live",
		sub: "one HQ watching all of them",
	},
	{
		id: "wl50",
		at: crossT(waitRaw, 50),
		etch: "WAITLIST",
		big: "50 on the waitlist",
		sub: "shipnote keeps signing them up",
	},
	{
		id: "eur1",
		at: PAYMENTS[0].at,
		etch: "REVENUE",
		big: "First € earned",
		sub: "snapkit · checkout completed",
	},
	{
		id: "wl100",
		at: crossT(waitRaw, 100),
		etch: "WAITLIST",
		big: "100 on the waitlist",
		sub: "the hundredth signup, counted live",
	},
];

const MILESTONES: Milestone[] = MILESTONE_DEFS.filter((m) =>
	Number.isFinite(m.at),
)
	.sort((a, b) => a.at - b.at)
	.map((m) => ({ ...m, celAt: m.at, celEnd: m.at + CEL_LEN }));

// #47 rule: incident spots preempt milestone celebrations. No celebration
// window may overlap the DOWN→RECOVERED drama; one already running gets
// CUT when the incident lands (the incident visibly steals the spotlight —
// deliberate), one that would start inside it waits the incident out.
const BLACKOUT: [number, number] = [DOWN[0] - 0.15, DOWN[1] + 0.8];

// stagger: a milestone landing inside the previous celebration queues up
{
	let prevEnd = Number.NEGATIVE_INFINITY;
	for (const m of MILESTONES) {
		let s = Math.max(m.at, prevEnd + 0.15);
		if (s >= BLACKOUT[0] && s < BLACKOUT[1]) s = BLACKOUT[1];
		let e = s + CEL_LEN;
		if (s < BLACKOUT[0] && e > BLACKOUT[0]) e = BLACKOUT[0];
		m.celAt = s;
		m.celEnd = e;
		prevEnd = e;
	}
}

function milestoneAt(t: number): Milestone | null {
	return MILESTONES.find((m) => t >= m.celAt && t < m.celEnd) ?? null;
}

// which reading a record moved, so the ping fires on the number that changed
// (#86). `p3` moves no reading — the project card going live already carries
// its own green ripple, and a second ping on the same beat would double it.
// #102 keeps these three names: traffic and the waitlist are now two readings
// of one instrument, and PING_AT below maps each to the figure it punches.
const MS_TILE: Record<string, "waitlist" | "traffic" | "mrr" | null> = {
	v100: "traffic",
	p3: null,
	wl50: "waitlist",
	eur1: "mrr",
	wl100: "waitlist",
};

/* ------------------------------------------------------------- the warp -- */
// #86 — slow motion on the record moments, at zero cost to the loop.
//
// The clock the rAF loop advances is NOT story time. This warp maps one to
// the other: story time decelerates into each record, then accelerates back
// out, repaying the borrowed seconds before the celebration window closes.
// Every window is time-neutral by construction, so CLOCK_TOTAL === TOTAL and
// no beat downstream of a record shifts by a millisecond.
//
// Self-financing matters because the timeline has no slack to spend. #86's
// scope proposed paying for the warp by halving the CAST dwells, on the
// reading that 23.2s of dwell is "dead air by construction". It is not: the
// dwells are the windows every story beat is scheduled inside. Chapter 1's
// 5.4s carries SIGNUPS, the landing-page spike and the `100th visitor`
// record; chapter 2's 6.8s carries the multi-project surge, `3 projects
// live`, the DOWN incident and its recovery, and `50 on the waitlist`;
// chapter 3's 8.6s carries RETIRED, VIRAL, all three payments and both
// closing records. Halving them drops `100 on the waitlist` off the loop
// outright — the waitlist stops crossing 100 before QUIET_AT — and lands the
// incident on top of snapkit's deploy form. The largest real gap anywhere is
// 2.42s.

const WARP_SLOW = 0.5; // story seconds per clock second at the record
const WARP_PRE = 0.3; // deceleration starts this early
const WARP_HOLD = 0.4; // ...and holds this long past the crossing
const WARP_CATCH_MAX = 1.9; // ceiling on the catch-up, so numbers never race
// The approach is spent before the record card appears and repaid while it is
// up, so a pre-roll costs the card that much screen time. `3 projects live` is
// already cut short by the incident blackout, so a short window keeps its card
// and takes its slow motion entirely from the far side of the crossing.
const WARP_MIN_CARD = 2.2;

type WarpSeg = {
	s0: number; // story time in
	s1: number; // story time out
	k: number; // story seconds per clock second
	c0: number; // clock time in
	c1: number; // clock time out
};

const WARP: WarpSeg[] = (() => {
	// rate changes in story time, before the clock offsets are accumulated
	const rates: { s0: number; s1: number; k: number }[] = [];
	let prevEnd = 0;
	for (const m of MILESTONES) {
		const win = m.celEnd - m.celAt;
		const pre = Math.min(
			WARP_PRE,
			Math.max(0, m.celAt - prevEnd),
			Math.max(0, win - WARP_MIN_CARD),
		);
		const hold = Math.min(WARP_HOLD, win * 0.5);
		const slowLen = pre + hold;
		const catchLen = win - hold;
		// borrow what the catch-up window can repay without racing
		const borrow = Math.min(
			slowLen * (1 / WARP_SLOW - 1),
			catchLen * (1 - 1 / WARP_CATCH_MAX),
		);
		if (slowLen <= 0 || catchLen <= 0 || borrow <= 0) continue;
		rates.push({
			s0: m.celAt - pre,
			s1: m.celAt + hold,
			k: slowLen / (slowLen + borrow),
		});
		rates.push({
			s0: m.celAt + hold,
			s1: m.celEnd,
			k: catchLen / (catchLen - borrow),
		});
		prevEnd = m.celEnd;
	}
	// fill the gaps at 1x and accumulate the clock
	const segs: WarpSeg[] = [];
	let s = 0;
	let c = 0;
	const push = (s0: number, s1: number, k: number) => {
		if (s1 <= s0) return;
		const c1 = c + (s1 - s0) / k;
		segs.push({ s0, s1, k, c0: c, c1 });
		c = c1;
	};
	for (const r of rates) {
		push(s, r.s0, 1);
		push(r.s0, r.s1, r.k);
		s = r.s1;
	}
	push(s, TOTAL, 1);
	return segs;
})();

const CLOCK_TOTAL = WARP[WARP.length - 1].c1;

/** clock seconds → story seconds */
function storyAt(c: number) {
	for (const seg of WARP)
		if (c < seg.c1) return seg.s0 + Math.max(0, c - seg.c0) * seg.k;
	return TOTAL;
}

/** story seconds → clock seconds */
function clockAt(s: number) {
	for (const seg of WARP)
		if (s < seg.s1) return seg.c0 + Math.max(0, s - seg.s0) / seg.k;
	return CLOCK_TOTAL;
}

// exported for hero-demo-warp.test.ts, which holds the invariants the warp
// only earns its place by keeping: neutral, monotonic, records unmoved
export const __warp = {
	storyAt,
	clockAt,
	MILESTONES,
	TOTAL,
	CLOCK_TOTAL,
	WARP,
	WARP_SLOW,
};

/* --------------------------------------------------------- worldAt(t) -- */

type ProjStatus = "prov" | "live" | "down" | "off" | "out";

// status → shared square-chip variant (#76); "out" keeps green while the
// teardown animation plays, matching the LED behavior it replaced
const STATUS_SQ: Record<ProjStatus, string> = {
	prov: "lp-sq-partial",
	live: "lp-sq-up",
	down: "lp-sq-down",
	off: "lp-sq-off",
	out: "lp-sq-up",
};

type Spot =
	| { kind: "empty" }
	| { kind: "quiet" }
	| {
			kind: "wiring" | "live" | "trickle" | "signups" | "retired";
			proj: string;
	  }
	| { kind: "spike" | "viral"; proj: string }
	| { kind: "multispike" }
	| { kind: "down" | "recovered"; proj: string }
	| { kind: "payments"; proj: string };

const SPOTS: [number, Spot][] = (
	[
		[0, { kind: "empty" }],
		...CH.flatMap<[number, Spot]>((ch) => [
			[ch.wireAt, { kind: "wiring", proj: ch.name }],
			[ch.liveAt, { kind: "live", proj: ch.name }],
		]),
		[CH[0].liveAt + 1.2, { kind: "trickle", proj: CH[0].name }],
		[SIGNUPS_AT, { kind: "signups", proj: CH[1].name }],
		[LP_SPIKE[0], { kind: "spike", proj: CH[0].name }],
		[MULTI[0], { kind: "multispike" }],
		[DOWN[0], { kind: "down", proj: CH[1].name }],
		[DOWN[1], { kind: "recovered", proj: CH[1].name }],
		[RETIRE_AT, { kind: "retired", proj: CH[0].name }],
		[VIRAL_AT, { kind: "viral", proj: CH[3].name }],
		[PAYMENTS[0].at, { kind: "payments", proj: CH[3].name }],
		[QUIET_AT, { kind: "quiet" }],
		[EMPTY_AT, { kind: "empty" }],
	] as [number, Spot][]
).sort((a, b) => a[0] - b[0]);

function spotAt(t: number): Spot {
	let cur: Spot = { kind: "empty" };
	for (const [at, s] of SPOTS) {
		if (at <= t) cur = s;
		else break;
	}
	return cur;
}

type World = {
	t: number;
	projects: {
		name: string;
		picks: number[];
		status: ProjStatus;
		lit: number;
		ripple: { key: string; color: "green" | "red" } | null;
	}[];
	form: {
		visible: boolean;
		phase: "open" | "filling" | "ready" | "sent";
		name: string;
		typed: number;
		picks: number[];
		checked: Set<number>;
		ring: number; // integration index, -1 none
	} | null;
	spot: Spot;
	toasts: { id: number; amt: number; label: string }[];
	waitlist: number;
	mrr: number;
	rate: number;
	trend: number[];
	plusRing: boolean;
	plusActive: boolean;
	chapter: number; // -1 outside chapters
	milestone: Milestone | null;
	instruments: Instrument[];
};

function inWin(t: number, from: number, len = 0.9) {
	return t >= from && t < from + len;
}

/* ------------------------------------------------------- the instruments -- */
// One per integration tray, five, every slot present from t=0 (#101). Two
// states, wired and unwired (#104): a still number is self-evidently a wired
// tray, so only a dash means not wired. Three states would dim and brighten
// five instruments independently as their tables go quiet, which is flicker on
// a rail whose first invariant is a structure that holds still.

const TRAYS: { tray: number; etch: string; reading: string }[] = [
	{ tray: 0, etch: "ANALYTICS", reading: "TRAFFIC" },
	{ tray: 1, etch: "EMAIL", reading: "SENT" },
	{ tray: 2, etch: "DATABASE", reading: "CONNECTIONS" },
	{ tray: 3, etch: "AUTH", reading: "LAST SIGN-IN" },
	{ tray: 4, etch: "PAYMENTS", reading: "MRR" },
];

// A project feeds a tray from the moment it is past WIRING…. A retired project
// keeps feeding, because its numbers are still inside the total; its pip goes
// to the off state rather than leaving the row.
function feedersOf(projects: World["projects"], tray: number) {
	return projects.filter(
		(p) => p.status !== "prov" && p.status !== "out" && p.picks.includes(tray),
	);
}

// Four fixed slots in cast order, so a pip lighting is the only thing that
// moves. The cast is four, which is why a row works here; a real HQ would need
// a count.
function pipsOf(projects: World["projects"], tray: number) {
	const fed = new Map(feedersOf(projects, tray).map((p) => [p.name, p]));
	return CH.map((ch) => {
		const p = fed.get(ch.name);
		if (!p) return { name: ch.name, cls: "lp-sq-none" };
		if (p.status === "down") return { name: p.name, cls: "lp-sq-down" };
		if (p.status === "off") return { name: p.name, cls: "lp-sq-off" };
		return { name: p.name, cls: "lp-sq-up" };
	});
}

function readingOf(
	tray: number,
	t: number,
	fed: World["projects"],
	w: Pick<World, "rate" | "trend" | "waitlist" | "mrr">,
): Reading {
	if (tray === 0)
		return { kind: "rate", n: Math.round(w.rate * 60), waitlist: w.waitlist };
	if (tray === 1)
		return {
			kind: "count",
			n: fed.reduce((s, p) => s + integ(SENT_RATES[p.name] ?? [], t), 0),
		};
	if (tray === 2)
		return {
			kind: "ratio",
			used: fed.reduce((s, p) => s + rateAt(CONN_LEVELS[p.name] ?? [], t), 0),
			cap: fed.length * CONN_CAP,
		};
	if (tray === 3) {
		const last = fed.reduce<number | null>((newest, p) => {
			const at = lastEventAt(SIGNIN_RATES[p.name] ?? [], t);
			return at !== null && (newest === null || at > newest) ? at : newest;
		}, null);
		return { kind: "age", secs: last === null ? null : t - last };
	}
	return { kind: "money", n: w.mrr };
}

function instrumentsAt(
	t: number,
	projects: World["projects"],
	w: Pick<World, "rate" | "trend" | "waitlist" | "mrr">,
): Instrument[] {
	return TRAYS.map(({ tray, etch, reading }) => {
		const fed = feedersOf(projects, tray);
		return {
			tray,
			etch,
			reading,
			wired: fed.length > 0,
			pips: pipsOf(projects, tray),
			value: readingOf(tray, t, fed, w),
			trend: tray === 0 ? w.trend : null,
		};
	});
}

function worldAt(t: number): World {
	/* projects */
	const projects: World["projects"] = [];
	CH.forEach((ch, i) => {
		if (t < ch.wireAt || t >= ch.outAt + 0.5) return;
		let status: ProjStatus =
			t >= ch.outAt ? "out" : t < ch.liveAt ? "prov" : "live";
		if (status === "live" && i === 1 && t >= DOWN[0] && t < DOWN[1])
			status = "down";
		if (status === "live" && i === 0 && t >= RETIRE_AT) status = "off";
		const lit =
			t < ch.liveAt
				? Math.max(0, Math.floor((t - ch.wireAt - 0.35) / 0.22))
				: ch.picks.length;
		// ripple windows: birth, down, recovery
		let ripple: World["projects"][number]["ripple"] = null;
		if (inWin(t, ch.liveAt)) ripple = { key: "live", color: "green" };
		if (i === 1 && inWin(t, DOWN[0])) ripple = { key: "down", color: "red" };
		if (i === 1 && inWin(t, DOWN[1])) ripple = { key: "up", color: "green" };
		projects.push({
			name: ch.name,
			picks: ch.picks,
			status,
			lit: Math.min(lit, ch.picks.length),
			ripple,
		});
	});

	/* chapter: last one started, until the outro — youtube-style persistence */
	let chapter = -1;
	if (t < QUIET_AT)
		for (const [i, ch] of CH.entries()) if (t >= ch.plusAt) chapter = i;

	/* form */
	let form: World["form"] = null;
	for (const ch of CH) {
		if (t >= ch.plusAt && t < ch.hideAt) {
			if (t >= ch.formAt) {
				const typed = Math.max(
					0,
					Math.min(ch.name.length, Math.floor((t - ch.typeAt) / 0.045)),
				);
				const checked = new Set<number>([0]); // analytics: always on
				for (const r of ch.rings) if (t >= r.at + 0.2) checked.add(r.pick);
				const ring = ch.rings.find((r) => t >= r.at && t < r.at + 0.45);
				form = {
					visible: true,
					phase:
						t >= ch.pressAt
							? "sent"
							: t >= ch.readyAt
								? "ready"
								: t >= ch.typeAt
									? "filling"
									: "open",
					name: ch.name,
					typed,
					picks: ch.picks,
					checked,
					ring: ring ? ring.pick : -1,
				};
			}
			break;
		}
	}

	const trend = Array.from({ length: 16 }, (_, i) =>
		totalRate(t - (15 - i) * 0.45),
	);

	const metrics = {
		waitlist: integ(WAITLIST_RATE, t),
		mrr: PAYMENTS.filter((p) => p.at <= t).reduce((s, p) => s + p.amt, 0),
		rate: totalRate(t),
		trend,
	};

	return {
		t,
		projects,
		form,
		spot: spotAt(t),
		toasts: PAYMENTS.filter((p) => p.at <= t).map((p, i) => ({
			id: i,
			amt: p.amt,
			label: p.label,
		})),
		...metrics,
		plusRing: CH.some((ch) => t >= ch.plusAt && t < ch.plusAt + 0.5),
		plusActive: form !== null,
		chapter,
		milestone: milestoneAt(t),
		instruments: instrumentsAt(t, projects, metrics),
	};
}

/* progress bar chapter segments — widths in clock seconds, so a chapter that
   contains a warped record reads as wide as it actually plays (#86) */
const BAR_SEGS = [
	{ from: 0, to: CH[0].plusAt, label: "" },
	...CH.map((ch, i) => ({
		from: ch.plusAt,
		to: i < CH.length - 1 ? CH[i + 1].plusAt : QUIET_AT,
		label: ch.name,
	})),
	{ from: QUIET_AT, to: TOTAL, label: "" },
].map((seg) => ({ ...seg, from: clockAt(seg.from), to: clockAt(seg.to) }));

/* ---------------------------------------------------- the demo engine -- */

export function HeroDemo() {
	const [now, setNow] = useState(0);
	const origin = useRef(0);
	// #53: the visitor's real wall clock on the bezel, and a glow multiplier
	// that brightens the LEDs after dark.
	const { hhmm, glow } = useLocalTime();

	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			// static composed frame: mid-story, three projects, surge visible;
			// the scrubber still works — each seek is a discrete jump
			setNow(clockAt(MULTI[0] + 0.8));
			return;
		}
		origin.current = performance.now() / 1000;
		let raf = 0;
		const tick = () => {
			setNow((performance.now() / 1000 - origin.current) % CLOCK_TOTAL);
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, []);

	const seek = (t: number) => {
		const clamped = Math.max(0, Math.min(CLOCK_TOTAL - 0.01, t));
		origin.current = performance.now() / 1000 - clamped;
		setNow(clamped);
	};

	// `now` is clock time; everything the story derives from is warped time
	const w = worldAt(storyAt(now));

	return (
		<section
			className="hd-bezel"
			aria-label="Alfredo HQ demo: a simulated stretch of indie projects deploying and running on one dashboard"
			style={{ ...consoleCssVars, "--tod-glow": glow } as CSSProperties}
		>
			{/* browser chrome: window dots, the HQ's address, and the #53 wall
			    clock, which stays on the bar as a menu-bar clock */}
			<div className="hd-btop" aria-hidden="true">
				<span className="hd-btop-dots">
					<span className="hd-btop-dot hd-dot-close" />
					<span className="hd-btop-dot hd-dot-min" />
					<span className="hd-btop-dot hd-dot-zoom" />
				</span>
				<span className="hd-btop-address">
					<svg
						className="hd-btop-lock"
						width="8"
						height="10"
						viewBox="0 0 8 10"
						fill="currentColor"
					>
						<path d="M1.6 4V3a2.4 2.4 0 0 1 4.8 0v1h.9c.4 0 .7.3.7.7v4.6c0 .4-.3.7-.7.7H.7a.7.7 0 0 1-.7-.7V4.7c0-.4.3-.7.7-.7h.9Zm1.1 0h2.6V3a1.3 1.3 0 0 0-2.6 0v1Z" />
					</svg>
					<span className="hd-btop-url">getalfredo.com</span>
				</span>
				<span className="hd-etch hd-btop-clock">{hhmm ?? "--:--"}</span>
			</div>

			{/* the simulated screen: pure theater, hidden from the tree */}
			<div className="hd-glass" aria-hidden="true">
				<div className="hd-full">
					<Dash w={w} />
					<div className={`hd-sheet${w.form ? " hd-sheet-in" : ""}`}>
						{w.form && <DeployForm form={w.form} />}
					</div>
				</div>
			</div>

			{/* the bottom cap: full-width scrubber, chapter titles underneath */}
			<ProgressBar now={now} onSeek={seek} chapter={w.chapter} />
		</section>
	);
}

/* -------------------------------------------------------- progress bar -- */

function ProgressBar({
	now,
	onSeek,
	chapter,
}: {
	now: number;
	onSeek: (t: number) => void;
	chapter: number;
}) {
	const trackRef = useRef<HTMLDivElement>(null);

	const seekFromPointer = (clientX: number) => {
		const rect = trackRef.current?.getBoundingClientRect();
		if (!rect) return;
		onSeek(((clientX - rect.left) / rect.width) * CLOCK_TOTAL);
	};

	const onPointerDown = (e: React.PointerEvent) => {
		seekFromPointer(e.clientX);
		const move = (ev: PointerEvent) => seekFromPointer(ev.clientX);
		const up = () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", up);
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", up);
		e.preventDefault();
	};

	const onKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "ArrowRight") onSeek(now + 2);
		else if (e.key === "ArrowLeft") onSeek(now - 2);
		else if (e.key === "Home") onSeek(0);
		else if (e.key === "End") onSeek(CLOCK_TOTAL - 0.01);
		else return;
		e.preventDefault();
	};

	const active = chapter >= 0 ? CH[chapter].name : null;

	return (
		<div className="hd-progress">
			<div
				className="hd-track"
				ref={trackRef}
				onPointerDown={onPointerDown}
				onKeyDown={onKeyDown}
				role="slider"
				tabIndex={0}
				aria-label="Demo timeline"
				aria-valuemin={0}
				aria-valuemax={Math.round(CLOCK_TOTAL)}
				aria-valuenow={Math.round(now)}
				aria-valuetext={`${Math.round(now)} of ${Math.round(CLOCK_TOTAL)} seconds${
					active ? `, chapter ${active}` : ""
				}`}
			>
				{BAR_SEGS.map((seg) => {
					const segLen = seg.to - seg.from;
					const fill =
						now <= seg.from
							? 0
							: now >= seg.to
								? 100
								: ((now - seg.from) / segLen) * 100;
					return (
						<div
							className="hd-seg-wrap"
							key={`${seg.from}`}
							style={{ flexGrow: segLen }}
						>
							<div className="hd-seg-track">
								<div className="hd-seg-fill" style={{ width: `${fill}%` }} />
							</div>
							<span
								className={`hd-seg-title hd-etch${
									seg.label && seg.label === active ? " hd-seg-title-on" : ""
								}`}
							>
								{seg.label}
							</span>
						</div>
					);
				})}
				{/* record markers, youtube key-moment style (#46) — placed and lit
				    in clock time, so a diamond sits where seeking to it lands */}
				{MILESTONES.map((m) => {
					const at = clockAt(m.at);
					return (
						<span
							className={`hd-ms-mark${now >= at ? " hd-ms-mark-hit" : ""}`}
							key={m.id}
							title={m.big}
							aria-hidden="true"
							style={{ left: `${(at / CLOCK_TOTAL) * 100}%` }}
						/>
					);
				})}
			</div>
		</div>
	);
}

/* --------------------------------------------------------- the form ---- */

function DeployForm({ form }: { form: NonNullable<World["form"]> }) {
	return (
		<div className={`hd-form hd-form-${form.phase}`}>
			<div className="hd-form-head">
				<span className="hd-etch">NEW PROJECT</span>
				<span
					className={`lp-sq ${form.phase === "sent" ? "lp-sq-partial" : "lp-sq-up"}`}
				/>
			</div>

			<div className="hd-field">
				<span className="hd-field-label">Project name</span>
				<span className="hd-input">
					{form.name.slice(0, form.typed)}
					{form.phase === "filling" && form.typed < form.name.length && (
						<span className="hd-caret" />
					)}
				</span>
			</div>

			<span className="hd-field-label">Integrations</span>
			<div className="hd-intcards">
				{INTEGRATIONS.map((it, i) => {
					const on = form.checked.has(i);
					return (
						<div
							className={`hd-intcard${on ? " hd-intcard-on" : ""}`}
							key={it.id}
						>
							<span className="hd-intbox">{on ? "✓" : ""}</span>
							<span className="hd-intname">{it.label}</span>
							<span className="hd-intspec">
								{i === 0 ? "always on" : it.spec}
							</span>
							{form.ring === i && <span className="hd-ring" />}
						</div>
					);
				})}
			</div>

			<button
				type="button"
				tabIndex={-1}
				className={`lp-btn ${form.phase === "ready" ? "lp-btn-next" : "lp-btn-keycap"}`}
			>
				{form.phase === "sent" ? "Deploying…" : "Deploy"}
			</button>
		</div>
	);
}

/* ---------------------------------------------------------- dashboard -- */

// #86's record ping lands on the instrument whose number moved. Traffic and
// the waitlist are both readings of the analytics tray now, so they ring the
// same instrument and punch different numbers inside it.
const PING_AT: Record<
	NonNullable<(typeof MS_TILE)[string]>,
	{ tray: number; field: "main" | "waitlist" }
> = {
	traffic: { tray: 0, field: "main" },
	waitlist: { tray: 0, field: "waitlist" },
	mrr: { tray: 4, field: "main" },
};

function Dash({ w }: { w: World }) {
	// #47 legibility: the project card the spotlight is talking about lights
	// a focus link, so the eye connects card ↔ story; suppressed during
	// milestone beats and never fighting the red DOWN state.
	const focus = !w.milestone && "proj" in w.spot ? w.spot.proj : null;
	// #86: the record pings the instrument whose number moved. Keyed by
	// milestone id so each record remounts the rings and replays them.
	const ms = w.milestone;
	const pinged = ms ? MS_TILE[ms.id] : null;
	const ping = ms && pinged ? { key: ms.id, ...PING_AT[pinged] } : null;
	return (
		<div className="hd-dash">
			<Instruments
				instruments={w.instruments}
				ping={ping}
				ripple={
					w.spot.kind === "signups"
						? 0
						: w.spot.kind === "payments" && w.toasts.length > 0
							? 4
							: null
				}
			/>

			{/* thin fixed top row: every project + the add-new control. Below 640px
			    the width goes where the story is (#103): the project the spotlight
			    names keeps its card, the others stand as squares, and every card
			    gets its four-letter stub back the moment nothing is focused. */}
			<div className={`hd-toprow${focus ? "" : " hd-toprow-nofocus"}`}>
				{w.projects.map((p) => (
					<div
						className={`hd-proj hd-proj-${p.status}${
							p.name === focus ? " hd-proj-focus" : ""
						}`}
						key={p.name}
					>
						{p.ripple && (
							<span
								className={`hd-ripple hd-ripple-${p.ripple.color}`}
								key={p.ripple.key}
							/>
						)}
						<span className="hd-proj-head">
							<span className={`lp-sq ${STATUS_SQ[p.status]}`} />
							<span className="hd-proj-name">{p.name}</span>
							{/* the stub is a rule rather than a table, so a fifth project
							    needs no decision, and four letters keep shipnote and
							    snapkit apart where two would not */}
							<span className="hd-proj-stub">
								{p.name.slice(0, 4).toUpperCase()}
							</span>
						</span>
						<span className="hd-proj-chips">
							{p.picks.map((pk, i) => (
								<span
									className={`hd-chip${i < p.lit ? " hd-chip-lit" : ""}`}
									key={INTEGRATIONS[pk].id}
								>
									{INTEGRATIONS[pk].chip}
								</span>
							))}
						</span>
						<span className="hd-proj-state hd-etch">
							{p.status === "prov"
								? "WIRING…"
								: p.status === "down"
									? "DOWN"
									: p.status === "off"
										? "RETIRED"
										: "LIVE"}
						</span>
					</div>
				))}
				<div
					className={`hd-proj hd-plus${w.plusActive ? " hd-plus-active" : ""}`}
				>
					{w.plusRing && <span className="hd-ripple hd-ripple-green" />}
					<span className="hd-plus-sign">+</span>
					<span className="hd-plus-label">new project</span>
				</div>
			</div>

			{w.milestone ? <MilestoneSpot m={w.milestone} /> : <Spotlight w={w} />}
		</div>
	);
}

/* the milestone takes the spotlight as a story beat (#46) */
function MilestoneSpot({ m }: { m: Milestone }) {
	return (
		<div className="hd-spot hd-ms-spot" key={m.id}>
			<div className="hd-spot-head">
				<span className="hd-etch">MILESTONE · {m.etch}</span>
				<span className="hd-tag-amber">RECORD</span>
			</div>
			<span className="hd-ms-spot-big">
				<span className="hd-ms-star hd-ms-star-big">★</span>
				{m.big}
			</span>
			<span className="hd-spot-sub">{m.sub}</span>
		</div>
	);
}

function Spark({ trend }: { trend: number[] }) {
	const max = Math.max(...trend, 1);
	return (
		<div className="hd-spark">
			{trend.map((r, i) => (
				<span
					className="hd-spark-bar"
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length sample strip
					key={i}
					style={{ height: `${Math.max(4, (r / max) * 100)}%` }}
				/>
			))}
		</div>
	);
}

/* quiet state (#47): instead of an empty void, an ambient overview — every
   project humming, nothing demanding attention */
function QuietAmbient({ w }: { w: World }) {
	return (
		<div className="hd-spot hd-quiet" key="quiet">
			<div className="hd-spot-head">
				<span className="hd-etch">ALL QUIET</span>
				<span className="hd-tag-green">HEALTHY</span>
			</div>
			<div className="hd-qrows">
				{w.projects
					.filter((p) => p.status !== "out")
					.map((p) => (
						<div className="hd-qrow" key={p.name}>
							<span className={`lp-sq ${STATUS_SQ[p.status]}`} />
							<span className="hd-qrow-name">{p.name}</span>
							<span className="hd-qrow-val hd-num">
								{fmt(integ(VIEW_RATES[p.name] ?? [], w.t))} views
							</span>
							<span className="hd-qrow-state hd-etch">
								{p.status === "off" ? "ARCHIVED" : "OK"}
							</span>
						</div>
					))}
			</div>
			<span className="hd-spot-sub">nothing needs you, go build</span>
		</div>
	);
}

function Spotlight({ w }: { w: World }) {
	const s = w.spot;
	const nm = "proj" in s ? s.proj : "";

	if (s.kind === "empty") {
		return (
			<div className="hd-spot hd-spot-idle">
				<span className="lp-sq lp-sq-off hd-empty-sq" />
				<span className="hd-spot-big">No projects yet</span>
				<span className="hd-spot-sub">
					one deploy wires analytics, email, database and auth
				</span>
			</div>
		);
	}
	if (s.kind === "quiet") {
		return <QuietAmbient w={w} />;
	}
	if (s.kind === "wiring") {
		const picks = CH.find((c) => c.name === s.proj)?.picks ?? [];
		return (
			<div className="hd-spot hd-spot-mid" key={`w-${s.proj}`}>
				<div className="hd-spot-head">
					<span className="hd-etch">DEPLOYING</span>
					<span className="hd-tag-amber">WIRING</span>
				</div>
				<span className="hd-spot-big">{nm}</span>
				<span className="hd-spot-sub">
					{picks.map((i) => INTEGRATIONS[i].label.toLowerCase()).join(" · ")},
					wired in one step
				</span>
			</div>
		);
	}
	if (s.kind === "live") {
		return (
			<div className="hd-spot hd-spot-mid" key={`l-${s.proj}`}>
				<div className="hd-spot-head">
					<span className="hd-etch">DEPLOYED</span>
					<span className="hd-tag-green">LIVE</span>
				</div>
				<span className="hd-spot-big">{nm}</span>
				<span className="hd-spot-sub">
					watched from this screen from here on
				</span>
			</div>
		);
	}
	if (s.kind === "trickle") {
		return (
			<div className="hd-spot" key="trickle">
				<div className="hd-spot-head">
					<span className="hd-etch">TRAFFIC</span>
					<span className="hd-tag-green">FIRST VISITORS</span>
				</div>
				<span className="hd-spot-big hd-num">
					{fmt(integ(VIEW_RATES["landing-page"], w.t))}
				</span>
				<Spark trend={w.trend} />
				<span className="hd-spot-sub">someone is out there reading {nm}</span>
			</div>
		);
	}
	if (s.kind === "signups") {
		return (
			<div className="hd-spot hd-spot-mid" key="signups">
				<div className="hd-spot-head">
					<span className="hd-etch">WAITLIST</span>
					<span className="hd-tag-green">GROWING</span>
				</div>
				<span className="hd-spot-big hd-num">{fmt(w.waitlist)}</span>
				{/* #95 caught this crediting email: shipnote wires analytics,
				    database and auth, and never email. The waitlist is a custom
				    analytics property, so the line names the project people signed up
				    on rather than a tray it does not have. */}
				<span className="hd-spot-sub">strangers signing up on {nm}</span>
			</div>
		);
	}
	if (s.kind === "spike" || s.kind === "viral") {
		return (
			<div className="hd-spot hd-spot-viral" key={`${s.kind}-${s.proj}`}>
				<div className="hd-spot-head">
					<span className="hd-etch">
						{s.kind === "viral" ? "TRAFFIC · VIRAL" : "TRAFFIC · SPIKE"}
					</span>
					<span className="hd-tag-amber">SURGING</span>
				</div>
				<span className="hd-spot-big hd-num">
					{fmt(Math.round(w.rate * 60))}/min
				</span>
				<Spark trend={w.trend} />
				<span className="hd-spot-sub">
					{s.kind === "viral"
						? `the launch tweet for ${nm} is everywhere`
						: `your post about ${nm} landed`}
				</span>
			</div>
		);
	}
	if (s.kind === "multispike") {
		return (
			<div className="hd-spot hd-spot-viral" key="multi">
				<div className="hd-spot-head">
					<span className="hd-etch">TRAFFIC · ALL PROJECTS</span>
					<span className="hd-tag-amber">CLIMBING</span>
				</div>
				<span className="hd-spot-big hd-num">
					{fmt(Math.round(w.rate * 60))}/min
				</span>
				<Spark trend={w.trend} />
				<span className="hd-spot-sub">
					three projects surging on one screen
				</span>
			</div>
		);
	}
	if (s.kind === "down") {
		return (
			<div className="hd-spot hd-spot-down hd-spot-mid" key="down">
				<div className="hd-spot-head">
					<span className="hd-etch">HEALTH</span>
					<span className="hd-tag-red">DOWN</span>
				</div>
				<span className="hd-spot-big">{nm} not responding</span>
				<span className="hd-spot-sub">caught in 3s by the uptime check</span>
			</div>
		);
	}
	if (s.kind === "recovered") {
		return (
			<div className="hd-spot hd-spot-mid" key="recovered">
				<div className="hd-spot-head">
					<span className="hd-etch">HEALTH</span>
					<span className="hd-tag-green">RECOVERED</span>
				</div>
				<span className="hd-spot-big">{nm} is back</span>
				<span className="hd-spot-sub">downtime was 2 seconds</span>
			</div>
		);
	}
	if (s.kind === "retired") {
		return (
			<div className="hd-spot hd-spot-idle hd-spot-mid" key="retired">
				<div className="hd-spot-head">
					{/* #84: `FLEET` was retired by CONTEXT.md, demo etches included.
					    Plain English replaces it rather than leaving the head with one
					    child, which space-between would push to the left. */}
					<span className="hd-etch">PROJECTS</span>
					<span className="hd-tag-dim">RETIRED</span>
				</div>
				<span className="hd-spot-big">{nm} archived</span>
				<span className="hd-spot-sub">
					its integrations keep running for the other projects
				</span>
			</div>
		);
	}
	// payments
	return (
		<div className="hd-spot" key="payments">
			<div className="hd-spot-head">
				<span className="hd-etch">PAYMENTS</span>
				<span className="hd-tag-green">+€ {fmt(w.mrr)}</span>
			</div>
			<div className="hd-toasts">
				{w.toasts.map((toast) => (
					<div className="hd-toast" key={toast.id}>
						<span className="hd-toast-amt">€ {toast.amt}</span>
						<span className="hd-toast-proj">{nm}</span>
						<span className="hd-toast-label">{toast.label}</span>
					</div>
				))}
			</div>
			<span className="hd-spot-sub">the first € on your own server</span>
		</div>
	);
}
