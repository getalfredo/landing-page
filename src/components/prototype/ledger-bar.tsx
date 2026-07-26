// PROTOTYPE — throwaway (wayfinder #98). Three placements for the progress
// bar that counts down to the Day one ledger's 3s auto-switch, switchable on
// the real page with ?bar=seam|base|cap (dev builds only). No param mounts the
// live section unchanged, so the click-only baseline is one keypress away.
//
// The question: #85 removed the auto-switch and took the progress bar with it;
// the dev wants both back. #89 then rebuilt the head the bar used to sit under
// — it is now a SETUPS DUE readout on the left and the toggle on the right —
// so the old spot (a short bar beneath the toggle, in a column) no longer
// exists. Where does the clock go?
//
// All three restore the same mechanism, verbatim from the pre-#85 code
// (776839a): a 3s interval, a manual pick that restarts the interval from that
// moment, a fill keyed to the flip count so it resets in sync, and reduced
// motion pinning to the wired state with no bar. Only the placement differs,
// so the variants are judged on placement alone.
//
// Copy and structure are #89's, verbatim; nothing new is written here.
// Remove with ledger-bar.css.
import { useEffect, useState } from "react";
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { usePrefersReducedMotion } from "#/components/landing/use-prefers-reduced-motion";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/day-one.css";
import "#/components/prototype/ledger-bar.css";

export type BarVariant = "seam" | "base" | "cap";

const ORDER: (BarVariant | null)[] = [null, "seam", "base", "cap"];
const NAMES: Record<BarVariant, string> = {
	seam: "Head seam",
	base: "Panel base",
	cap: "Inside the cap",
};

const FLIP_MS = 3000;

const ROWS = [
	{ name: "EMAIL", lead: "Email", why: "for waitlist confirmations" },
	{ name: "AUTH", lead: "Auth", why: "for sign-ups" },
	{ name: "DATABASE", lead: "A database", why: "for Auth" },
	{ name: "ANALYTICS", lead: "Analytics", why: "for visitor stats" },
	{ name: "PAYMENTS", lead: "Payments", why: "to get paid" },
];

/* ------------------------------------------------------------- shared --- */

// The restored mechanism, identical in all three variants. `cycle` keys the
// fill so its animation restarts on every flip; `resetKey` restarts the
// interval so a manual pick gets a full 3s rather than whatever was left.
function useAutoFlip() {
	const reduced = usePrefersReducedMotion();
	const [wired, setWired] = useState(false);
	const [cycle, setCycle] = useState(0);
	const [resetKey, setResetKey] = useState(0);

	// biome-ignore lint/correctness/useExhaustiveDependencies(resetKey): resetKey restarts the interval so a manual pick gets a full cycle before the next auto-switch.
	useEffect(() => {
		if (reduced) {
			setWired(true);
			return;
		}
		const id = setInterval(() => {
			setWired((w) => !w);
			setCycle((c) => c + 1);
		}, FLIP_MS);
		return () => clearInterval(id);
	}, [reduced, resetKey]);

	const pick = (w: boolean) => {
		setWired(w);
		setCycle((c) => c + 1);
		setResetKey((k) => k + 1);
	};

	return { reduced, wired, cycle, pick };
}

function Rows({ wired }: { wired: boolean }) {
	return (
		<ul className="ldg-rows">
			{ROWS.map((r) => (
				<li key={r.name} className="ldg-row">
					<span className="ldg-row-prose">
						<strong>{r.lead}</strong> {r.why}
					</span>
					<span
						className={`ldg-row-instrument${wired ? " ldg-row-instrument-wired" : ""}`}
					>
						<span
							className={`lp-sq ${wired ? "lp-sq-up" : "lp-sq-off"} ldg-row-sq`}
							aria-hidden="true"
						/>
						<span className="lp-etch ldg-row-name">{r.name}</span>
						<span className={`lp-etch ${wired ? "ldg-wired" : "ldg-again"}`}>
							{wired ? "WIRED" : "AGAIN"}
						</span>
					</span>
				</li>
			))}
		</ul>
	);
}

function Due({ wired }: { wired: boolean }) {
	return (
		<div className="ldg-due">
			<span className="lp-etch ldg-due-label">SETUPS DUE</span>
			<span className={`ldg-due-value${wired ? " ldg-due-clear" : ""}`}>
				{wired ? "0" : "5"}
			</span>
		</div>
	);
}

function Toggle({
	wired,
	pick,
	children,
}: {
	wired: boolean;
	pick: (w: boolean) => void;
	children?: React.ReactNode;
}) {
	return (
		<fieldset
			className="ldg-toggle"
			aria-label="Setup cost, before and after Alfredo"
		>
			<button
				type="button"
				className="lp-etch ldg-cap"
				aria-pressed={!wired}
				onClick={() => pick(false)}
			>
				{children}
				<span className="lbr-cap-text">EVERY NEW PROJECT</span>
			</button>
			<button
				type="button"
				className="lp-etch ldg-cap"
				aria-pressed={wired}
				onClick={() => pick(true)}
			>
				{children}
				<span className="lbr-cap-text">WITH ALFREDO</span>
			</button>
		</fieldset>
	);
}

function Shell({ children }: { children: React.ReactNode }) {
	return (
		<section className="lp-section" id="wp-deploy">
			<Waypoint index="01" label="DEPLOY" />
			<h2 className="lp-h2">
				Every new project makes you set up the same boilerplate again.
			</h2>
			<p className="lp-body">You have an idea. Then the setup starts.</p>
			{children}
			<p className="lp-body">
				You have built all of this before, and you will build it again. Or you
				rent it: five managed services, five bills, none of it yours.
			</p>
			<p className="lp-payoff">
				<strong>
					<span className="lp-accent">Alfredo</span> wires all of it once, on
					your own server.
				</strong>{" "}
				Your next project is live in minutes.
			</p>
			<LoopAnchor
				src="/generated/wiring-patchbay.mp4"
				poster="/generated/wiring-patchbay-poster.jpg"
				reducedSrc="/generated/wiring-patchbay-reduced-motion.jpg"
				label="Alfredo wiring loop: services are wired at deploy, reused across projects"
			/>
		</section>
	);
}

/* ------------------------------------------------ A — seam: head rule --- */
// The rule the rows already hang from becomes the track. Nothing is added to
// the layout and the head keeps its height; the fill sweeps the full panel
// width directly under SETUPS DUE and the toggle. The bar and the boundary it
// draws are the same 1px line, so the clock is part of the panel's furniture
// rather than an extra readout.

function VariantSeam() {
	const { reduced, wired, cycle, pick } = useAutoFlip();

	return (
		<Shell>
			<div className="ldg-ledger">
				<div className="ldg-ledger-head lbr-seam-head">
					<Due wired={wired} />
					<Toggle wired={wired} pick={pick} />
					{!reduced && (
						<span className="lbr-seam-track" aria-hidden="true">
							<span
								key={cycle}
								className="lbr-fill"
								style={{ animationDuration: `${FLIP_MS}ms` }}
							/>
						</span>
					)}
				</div>
				<Rows wired={wired} />
			</div>
		</Shell>
	);
}

/* --------------------------------------------- B — base: panel bottom --- */
// The clock moves to the far end of the panel, under all five rows, so it
// times the whole ledger rather than the control at the top. It reads as the
// panel's own footer instrument: the eye starts at SETUPS DUE, travels the
// rows, and lands on the bar. Costs a little height and puts the bar as far
// from the toggle as the panel allows.

function VariantBase() {
	const { reduced, wired, cycle, pick } = useAutoFlip();

	return (
		<Shell>
			<div className="ldg-ledger lbr-base-ledger">
				<div className="ldg-ledger-head">
					<Due wired={wired} />
					<Toggle wired={wired} pick={pick} />
				</div>
				<Rows wired={wired} />
				{!reduced && (
					<span className="lbr-base-track" aria-hidden="true">
						<span
							key={cycle}
							className="lbr-fill"
							style={{ animationDuration: `${FLIP_MS}ms` }}
						/>
					</span>
				)}
			</div>
		</Shell>
	);
}

/* ------------------------------------------- C — cap: inside the pill --- */
// No track at all. The fill sweeps behind the pressed cap of the toggle, so
// the countdown happens inside the control it drives and the panel gains no
// new element and no height. The trade is that the clock is only as wide as a
// cap, and it tints the segmented control while it runs.

function VariantCap() {
	const { reduced, wired, cycle, pick } = useAutoFlip();

	return (
		<Shell>
			<div className="ldg-ledger lbr-cap-ledger">
				<div className="ldg-ledger-head">
					<Due wired={wired} />
					<Toggle wired={wired} pick={pick}>
						{!reduced && (
							<span
								key={cycle}
								className="lbr-cap-fill"
								style={{ animationDuration: `${FLIP_MS}ms` }}
								aria-hidden="true"
							/>
						)}
					</Toggle>
				</div>
				<Rows wired={wired} />
			</div>
		</Shell>
	);
}

export function LedgerBarPass({ variant }: { variant: BarVariant }) {
	if (variant === "seam") return <VariantSeam />;
	if (variant === "base") return <VariantBase />;
	return <VariantCap />;
}

/* ---------------------------------------------------------- switcher --- */

// `active` stays true once ?bar= has been seen, so cycling to the live
// baseline keeps the bar on screen. The click-only baseline is the comparison
// here, so reaching it must not strand the reader in the URL bar.
export function useLedgerBarPass(): [
	BarVariant | null,
	(v: BarVariant | null) => void,
	boolean,
] {
	const [variant, setVariant] = useState<BarVariant | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("bar");
		if (v === "seam" || v === "base" || v === "cap") {
			setVariant(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: BarVariant | null) => {
		setVariant(v);
		const q = new URLSearchParams(window.location.search);
		q.set("bar", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [variant, update, active];
}

export function LedgerBarSwitcher({
	current,
	onChange,
}: {
	current: BarVariant | null;
	onChange: (v: BarVariant | null) => void;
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
		<div className="lbr-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous progress bar placement"
			>
				←
			</button>
			<span>
				{current === null
					? "BAR: LIVE — click-only, no bar"
					: `BAR ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next progress bar placement"
			>
				→
			</button>
		</div>
	);
}
