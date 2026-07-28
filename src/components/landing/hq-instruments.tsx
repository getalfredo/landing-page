// The HQ glass's instruments: one per integration tray, five of them, drawn
// as a rail down the left of the dashboard (#101 the shape, #103 the
// geometry, #104 the readings). This file draws; hero-demo.tsx owns the story
// and hands the numbers over already summed.
//
// The invariants the shape is held to, in the dev's words (#95):
//   1. a recognizable structure — things must not jump around too quickly
//   2. distinct styles for different kinds of insight or metric
//   3. it must be clear that readouts from different dashboards are
//      consolidated, across one project first and across several later
//
// So: every slot exists from t=0 and nothing ever appears or disappears
// mid-loop; five readings take five styles, a rate, a counter, a ratio, an
// age clock and money; and every instrument carries a four-slot pip row that
// fills in as projects wire that tray, which is where the ownership
// transition becomes visible.
//
// Two states, wired and unwired (#104). A still number is self-evidently a
// wired tray, so full ink holds even when the reading is quiet, and only a
// dash means not wired. Dashes carry the shape of the value they stand in
// for, the #91 convention. The state is named, never the color.
import { useEffect, useRef } from "react";

export type Reading =
	| { kind: "rate"; n: number; waitlist: number }
	| { kind: "count"; n: number }
	| { kind: "ratio"; used: number; cap: number }
	| { kind: "age"; secs: number | null }
	| { kind: "money"; n: number };

export type Instrument = {
	tray: number;
	etch: string; // the tray, as the deploy form names it
	reading: string; // what this instrument reads off it
	wired: boolean;
	pips: { name: string; cls: string }[];
	value: Reading;
	trend: number[] | null;
};

/** the instrument the record ping rings, and the number it punches */
export type Ping = {
	key: string;
	tray: number;
	field: "main" | "waitlist";
};

function fmt(n: number) {
	return n.toLocaleString("en-US");
}

// mm:ss, stopping at 59:59 rather than rolling into a third field. The Money
// panel's ping foot and the LIVE meter's LAST COMMIT already read recency this
// way, so the age clock is house vocabulary rather than a fifth decoration.
function clock(secs: number) {
	const whole = Math.max(0, Math.min(3599, Math.floor(secs)));
	const mm = Math.floor(whole / 60);
	const ss = whole % 60;
	return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function readout(r: Reading, wired: boolean) {
	if (!wired) {
		if (r.kind === "rate") return "----/min";
		if (r.kind === "ratio") return "--- / ---";
		if (r.kind === "age") return "--:-- AGO";
		if (r.kind === "money") return "€ ---";
		return "----";
	}
	if (r.kind === "rate") return `${fmt(r.n)}/min`;
	if (r.kind === "ratio") return `${fmt(r.used)} / ${fmt(r.cap)}`;
	// wired, but nobody has signed in yet: the clock has nothing to count from
	if (r.kind === "age")
		return r.secs === null ? "--:-- AGO" : `${clock(r.secs)} AGO`;
	if (r.kind === "money") return `€ ${fmt(r.n)}`;
	return fmt(r.n);
}

/* #86: two rings off the instrument that moved, the second trailing the
   first. Deliberately not a full-bezel flash — a whole-panel strobe is a
   photosensitivity concern, and reduced motion suppresses it anyway, so half
   the audience it was meant for would never see it. */
function Rings() {
	return (
		<>
			<span className="hd-ping" />
			<span className="hd-ping hd-ping-late" />
		</>
	);
}

function Trend({ trend }: { trend: number[] }) {
	const max = Math.max(...trend, 1);
	return (
		<span className="hd-trend">
			{trend.map((r, i) => (
				<span
					className="hd-trend-bar"
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length sample strip
					key={i}
					style={{ height: `${Math.max(8, (r / max) * 100)}%` }}
				/>
			))}
		</span>
	);
}

function Meter({ used, cap }: { used: number; cap: number }) {
	const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
	return (
		<span className="hd-meter">
			<span className="hd-meter-fill" style={{ width: `${pct}%` }} />
		</span>
	);
}

export function Instruments({
	instruments,
	ping,
	ripple,
}: {
	instruments: Instrument[];
	ping: Ping | null;
	ripple: number | null;
}) {
	const ref = useRef<HTMLDivElement>(null);

	// Below 640px the rail lies down and leads the glass, and the deploy sheet
	// is capped so it stops clear of it (#103). The block is 185px at 390 and
	// its height is not a literal anyone should write down, so it publishes its
	// own bottom edge and the sheet's rule reads that.
	useEffect(() => {
		const el = ref.current;
		const glass = el?.closest(".hd-full") as HTMLElement | null;
		if (!el || !glass) return;
		const publish = () => {
			const box = el.getBoundingClientRect();
			glass.style.setProperty(
				"--hd-rowbot",
				`${Math.round(box.bottom - glass.getBoundingClientRect().top)}px`,
			);
		};
		publish();
		// jsdom computes no layout and has no ResizeObserver, so the one-shot
		// publish above is the whole effect there
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(publish);
		ro.observe(el);
		ro.observe(glass);
		return () => ro.disconnect();
	}, []);

	return (
		<div className="hd-instr" ref={ref}>
			{instruments.map((it) => {
				const rings = ping?.tray === it.tray;
				return (
					<div
						className={`hd-tile hd-instr-cell hd-instr-${
							it.wired ? "wired" : "unwired"
						} hd-instr-tray-${it.tray}${rings ? " hd-tile-ping" : ""}`}
						key={it.etch}
					>
						{ripple === it.tray && (
							<span className="hd-ripple hd-ripple-green" />
						)}
						{rings && ping && <Rings key={ping.key} />}
						<span className="hd-instr-head">
							<span className="hd-etch">{it.etch}</span>
							{/* four fixed slots in cast order, one per project, filling in
							    as each wires this tray */}
							<span className="hd-pips">
								{it.pips.map((p) => (
									<span className={`lp-sq ${p.cls}`} key={p.name} />
								))}
							</span>
						</span>
						<span className="hd-etch hd-instr-reading">{it.reading}</span>

						<span className="hd-instr-row">
							<span
								className={`hd-tile-num${
									rings && ping?.field === "main" ? " hd-tile-punch" : ""
								}`}
							>
								{readout(it.value, it.wired)}
							</span>
							{it.trend && <Trend trend={it.trend} />}
						</span>

						{it.value.kind === "ratio" && it.wired && (
							<Meter used={it.value.used} cap={it.value.cap} />
						)}

						{/* the waitlist is a custom property of the analytics tray, not a
						    tray of its own (#95), so it reads under a rule inside this
						    instrument rather than standing as a sixth peer */}
						{it.value.kind === "rate" && (
							<span className="hd-instr-custom">
								<span className="hd-etch">WAITLIST</span>
								<span
									className={`hd-instr-sub${
										rings && ping?.field === "waitlist" ? " hd-tile-punch" : ""
									}`}
								>
									{it.wired ? fmt(it.value.waitlist) : "----"}
								</span>
							</span>
						)}
					</div>
				);
			})}
		</div>
	);
}
