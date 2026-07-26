// Day one (issue-27, formerly Act 1): setup tax → wired-once payoff, anchored
// by the WiringPatchBay loop (issue-15/18).
//
// Setup-tax ledger (wayfinder #89, the shape #88 prototyped and chose). The
// five things used to be stated twice — once as prose bullets, once as a strip
// of slots below them — with nothing making the correspondence visible. There
// is now one table: each bullet IS the left cell of its instrument's row, so
// the correspondence is structural rather than a coincidence of eye height.
// #88 built the two-column split the ticket asked for and it lost: putting
// both lists side by side keeps both and asks the reader to do the matching.
//
// SETUPS DUE leads the panel from the head's top left rather than trailing it
// as a footer total, so it is the first thing in the panel and the first thing
// to change when the ledger flips.
//
// The ledger auto-switches every 3s (wayfinder #98, variant c "Inside the
// cap"). #85 had removed that switch and the progress bar with it, on a
// one-thing-moves-at-a-time rule; #98 reverses that for this surface only —
// the wiring loops still rest on their posters and the intent switchboard
// still waits to be clicked. The bar has no track of its own: it sweeps
// inside the pressed cap of the toggle, so the countdown runs in the control
// it drives and the panel gains no element and no height. #98 prototyped it
// against a track on the head seam and a bar across the panel base.
//
// Slot state renders as the shared square chip (.lp-sq up/off, #76/#77).
// No SIMULATED etch — this is a diagram, not a product-looking screenshot
// (honesty rule scoped per #15).
import { useEffect, useState } from "react";
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { usePrefersReducedMotion } from "#/components/landing/use-prefers-reduced-motion";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/day-one.css";

// Prose order. The hero deploy checklist, the old strip and the prose were in
// three different orders (#88): they share their five members, and nothing
// binds the ordering, so the row order is the reader's reading order.
const ROWS = [
	{ name: "EMAIL", lead: "Email", why: "for waitlist confirmations" },
	{ name: "AUTH", lead: "Auth", why: "for sign-ups" },
	{ name: "DATABASE", lead: "A database", why: "for Auth" },
	{ name: "ANALYTICS", lead: "Analytics", why: "for visitor stats" },
	{ name: "PAYMENTS", lead: "Payments", why: "to get paid" },
];

const FLIP_MS = 3000;

function SetupTaxLedger() {
	const reduced = usePrefersReducedMotion();
	// Reduced motion starts (and stays, absent clicks) on the payoff state.
	const [wired, setWired] = useState(false);
	// Counts every flip, auto or manual: keys the cap fill so its animation
	// restarts in sync with each switch.
	const [cycle, setCycle] = useState(0);
	// Bumped on manual picks so the interval restarts from that moment and a
	// reader who clicks gets a full cycle rather than whatever was left.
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

	// The countdown, sized to the cap it fills. Only the pressed cap carries a
	// running one; two would read as two clocks disagreeing.
	const fill = reduced ? null : (
		<span
			key={cycle}
			className="ldg-cap-fill"
			style={{ animationDuration: `${FLIP_MS}ms` }}
			aria-hidden="true"
		/>
	);

	return (
		<div className="ldg-ledger">
			<div className="ldg-ledger-head">
				<div className="ldg-due">
					<span className="lp-etch ldg-due-label">SETUPS DUE</span>
					<span className={`ldg-due-value${wired ? " ldg-due-clear" : ""}`}>
						{wired ? "0" : "5"}
					</span>
				</div>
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
						{fill}
						<span className="ldg-cap-text">EVERY NEW PROJECT</span>
					</button>
					<button
						type="button"
						className="lp-etch ldg-cap"
						aria-pressed={wired}
						onClick={() => pick(true)}
					>
						{fill}
						<span className="ldg-cap-text">WITH ALFREDO</span>
					</button>
				</fieldset>
			</div>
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
		</div>
	);
}

export function DayOne() {
	return (
		<section className="lp-section" id="wp-deploy">
			<Waypoint index="01" label="DEPLOY" />
			<h2 className="lp-h2">
				Every new project makes you set up the same boilerplate again.
			</h2>
			<p className="lp-body">You have an idea. Then the setup starts.</p>
			<SetupTaxLedger />
			<p className="lp-body">
				You have built all of this before, and you will build it again. Or you
				rent it from five managed services and pay five bills for something you
				do not own.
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
