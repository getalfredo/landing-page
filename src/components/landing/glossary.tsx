// "Under the hood" (#84, formerly the glossary of wayfinder #49): the three
// coined terms — HQ / Porter / Tray — as variant D "Vocabulary tree", now with
// the real architecture next to them, so the words and the tech explain each
// other.
//
// #84 breaks two locks that used to hold here. The section is no longer
// collapsed behind an opt-in pill (#49): a reader who never clicks never
// learns how Alfredo works, and how it works is the self-hoster's actual
// question. And the copy is no longer frozen by #34: each term now also states
// its technical counterpart. The #34 ripple rule still holds for Porter and
// Tray — they appear only inside this section. HQ is the page-wide brand
// noun (#17) and appears above freely.
//
// Slot is unchanged: last before "Get in" (the final CTA). This is waypoint
// `07 UNDER THE HOOD`, with the final CTA at `08 GET IN` (minimap + final-cta
// match).
//
// #96 trimmed the prose. This was the only section on the page carrying a wall
// of it (156 words, the largest single block on a phone), and it said the same
// thing twice: the lead paragraph named Docker Compose stacks and a third
// bullet named them again. The two lead paragraphs are now one, and the "one
// HQ, one porter, trays" list is gone from the copy because the tree under it
// draws exactly that.
import { useState } from "react";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/glossary.css";

type Term = {
	key: string; // node face + readout etch
	lede: string; // opening sentence (the "what")
	body: string; // the rest of the one-liner (the "how")
	tech: string; // the same thing named in implementation terms (#84)
};

// Order descends familiar -> internal (the reader earns each word).
const TERMS: Term[] = [
	{
		key: "HQ",
		lede: "Your headquarters.",
		body: "The one dashboard every project reports to: traffic, email, payments, errors, uptime.",
		tech: "In the code it is the binary plus the dashboard it serves.",
	},
	{
		key: "PORTER",
		lede: "Alfredo's worker on each of your servers.",
		body: "Each server runs one porter. It deploys your projects, sets out trays, and reports back to the HQ.",
		tech: "In the code it is the same binary, running once on every server you add.",
	},
	{
		key: "TRAY",
		lede: "One integration, ready to use: analytics, email, payments, auth.",
		body: "Alfredo sets each tray out once. Every project that needs it is served from the same tray.",
		tech: "In the code it is a service in your Docker Compose setup.",
	},
];

// Real shape, not a tidy three: HQ over TWO porters (one per server) with
// FIVE trays fanned across them (3 on server 01, 2 on server 02) — the
// multi-server fact made literal. Every node maps to its coined term:
// HQ -> HQ, either porter -> Porter, any tray -> Tray.
type NodeRef = { key: string; term: number };

const HQ_NODE: NodeRef = { key: "hq", term: 0 };
const PORTERS: { key: string; sub: string; trays: string[] }[] = [
	{ key: "p1", sub: "SERVER 01", trays: ["ANALYTICS", "DATABASE", "EMAIL"] },
	{ key: "p2", sub: "SERVER 02", trays: ["PAYMENTS", "UPTIME"] },
];

export function Glossary() {
	const [active, setActive] = useState<NodeRef>(HQ_NODE);
	const term = TERMS[active.term];

	const nodeCls = (key: string, base: string) =>
		`${base}${active.key === key ? ` ${base}-active` : ""}`;

	return (
		<section
			className="lp-section lp-band glp-tree-sec"
			id="wp-terms"
			aria-label="Under the hood"
		>
			<Waypoint index="07" label="UNDER THE HOOD" />

			<h2 className="lp-h2">Under the hood.</h2>
			<p className="lp-body">
				Alfredo is one program on one server. You point it at a plain Ubuntu
				24.04 VPS, and it runs each project as a Docker Compose stack you can
				read. Alfredo uses three words for the pieces of that setup, and the
				tree below is the real shape.
			</p>
			<ul className="lp-body-list">
				<li>
					It ships as a single binary compiled with Bun. Installing it is one
					curl command that pulls the release from GitHub.
				</li>
				<li>
					Before anything else happens, alfredo first-run hardens the server. It
					installs your SSH keys, turns off root login, enables the firewall,
					sets up fail2ban, and switches on automatic security updates.
				</li>
			</ul>
			<p className="lp-etch glp-tree-hint" aria-hidden="true">
				TAP A NODE TO READ IT
			</p>

			<div className="glp-tree">
				{/* HQ */}
				<button
					type="button"
					className={nodeCls("hq", "glp-tnode glp-tnode-hq")}
					onClick={() => setActive(HQ_NODE)}
				>
					<span className="glp-tnode-dash" aria-hidden="true" />
					<span className="glp-tnode-face">HQ</span>
				</button>
				<div className="glp-trunk" aria-hidden="true" />

				{/* two porters, each fanning to its trays */}
				<div className="glp-porter-row">
					{PORTERS.map((p) => (
						<div className="glp-porter-col" key={p.key}>
							<button
								type="button"
								className={nodeCls(p.key, "glp-tnode glp-tnode-porter")}
								onClick={() => setActive({ key: p.key, term: 1 })}
							>
								<span className="glp-tnode-dash" aria-hidden="true" />
								<span className="glp-tnode-face">PORTER</span>
								<span className="lp-etch glp-tnode-sub">{p.sub}</span>
							</button>
							<div className="glp-tray-row">
								{p.trays.map((label) => {
									const key = `t:${label}`;
									return (
										<div className="glp-tray-col" key={label}>
											<button
												type="button"
												className={nodeCls(key, "glp-tnode glp-tnode-tray")}
												onClick={() => setActive({ key, term: 2 })}
											>
												<span className="glp-tnode-face">TRAY</span>
												<span className="lp-etch glp-tnode-sub">{label}</span>
											</button>
										</div>
									);
								})}
							</div>
						</div>
					))}
				</div>
			</div>

			<div className="glp-readout" aria-live="polite">
				<span className="lp-etch glp-readout-etch">{term.key}</span>
				<p className="glp-readout-def">
					<span className="glp-readout-lede">{term.lede}</span> {term.body}{" "}
					{term.tech}
				</p>
			</div>
		</section>
	);
}
