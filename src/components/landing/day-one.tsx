// Day one (issue-27, formerly Act 1): setup tax → wired-once payoff (copy
// verbatim from issue-14), anchored by the WiringPatchBay loop (issue-15/18).
//
// Setup-tax ledger strip (wayfinder #54, variant c "Flip strip"): between the
// pain paragraph and the payoff, a two-cap toggle re-lights five slots and a
// SETUPS DUE counter (5 → 0). #85 removed the 3s auto-switch and the progress
// bar that counted down to it: the strip is click-only and rests on the setup
// cost, which the reader clears themselves. That resting state is what the
// two-column build (#89) needs.
// Slot state renders as the shared square chip (.lp-sq up/off, #76/#77).
// The five slots mirror the hero deploy checklist (Auth/Email/Database/
// Analytics/Payments); at this fold-in the pain paragraph's Secrets sentence
// was swapped for Payments so the prose five match the strip five (#14
// amendment). No SIMULATED etch — this is a diagram, not a product-looking
// screenshot (honesty rule scoped per #15).
import { useState } from "react";
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/day-one.css";

// Mirrors the hero deploy checklist (hero-demo.tsx ALL_SERVICES).
const ROWS = ["AUTH", "EMAIL", "DATABASE", "ANALYTICS", "PAYMENTS"];

function SetupTaxStrip() {
	// Rests on the setup cost; only a cap click moves it.
	const [wired, setWired] = useState(false);

	return (
		<div className="ldg-flip">
			<div className="ldg-flip-head">
				<fieldset
					className="ldg-flip-toggle"
					aria-label="Setup cost, before and after Alfredo"
				>
					<button
						type="button"
						className="lp-etch ldg-flip-cap"
						aria-pressed={!wired}
						onClick={() => setWired(false)}
					>
						EVERY NEW PROJECT
					</button>
					<button
						type="button"
						className="lp-etch ldg-flip-cap"
						aria-pressed={wired}
						onClick={() => setWired(true)}
					>
						WITH ALFREDO
					</button>
				</fieldset>
			</div>
			<div className="ldg-flip-row">
				<ul className="ldg-flip-slots">
					{ROWS.map((r) => (
						<li
							key={r}
							className={`ldg-flip-slot${wired ? " ldg-flip-slot-wired" : ""}`}
						>
							<span
								className={`lp-sq ${wired ? "lp-sq-up" : "lp-sq-off"} ldg-flip-sq`}
								aria-hidden="true"
							/>
							<span className="lp-etch ldg-flip-name">{r}</span>
							<span
								className={`lp-etch ${wired ? "ldg-etch-green" : "ldg-again"}`}
							>
								{wired ? "WIRED" : "AGAIN"}
							</span>
						</li>
					))}
				</ul>
				<div className="ldg-flip-counter">
					<span className="lp-etch ldg-flip-counter-label">SETUPS DUE</span>
					<span
						className={`ldg-flip-counter-value${wired ? " ldg-flip-counter-zero" : ""}`}
					>
						{wired ? "0" : "5"}
					</span>
				</div>
			</div>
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
			<ul className="lp-body-list">
				<li>
					<strong>Email</strong> for waitlist confirmations
				</li>
				<li>
					<strong>Auth</strong> for sign-ups
				</li>
				<li>
					<strong>A database</strong> for Auth
				</li>
				<li>
					<strong>Analytics</strong> for visitor stats
				</li>
				<li>
					<strong>Payments</strong> to get paid
				</li>
			</ul>
			<p className="lp-body">
				You have built all of this before, and you will build it again. Or you
				rent it: five managed services, five bills, none of it yours.
			</p>
			<SetupTaxStrip />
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
