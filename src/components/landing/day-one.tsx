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
// to change on the click. #85 removed the 3s auto-switch, so the ledger is
// click-only and rests on the setup cost the reader clears themselves.
// Slot state renders as the shared square chip (.lp-sq up/off, #76/#77).
// No SIMULATED etch — this is a diagram, not a product-looking screenshot
// (honesty rule scoped per #15).
import { useState } from "react";
import { LoopAnchor } from "#/components/landing/loop-anchor";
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

function SetupTaxLedger() {
	// Rests on the setup cost; only a cap click moves it.
	const [wired, setWired] = useState(false);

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
						onClick={() => setWired(false)}
					>
						EVERY NEW PROJECT
					</button>
					{/* The invitation: clicking it is the moment the payoff below is
					    demonstrated, so unpressed it reads as an offer rather than as
					    the dim half of a segmented control. Affordance only, no
					    motion (#85). */}
					<button
						type="button"
						className={`lp-etch ldg-cap${wired ? "" : " ldg-cap-invite"}`}
						aria-pressed={wired}
						onClick={() => setWired(true)}
					>
						WITH ALFREDO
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
