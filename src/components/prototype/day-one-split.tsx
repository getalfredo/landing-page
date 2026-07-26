// PROTOTYPE — throwaway (wayfinder #88). Three takes on Day one, switchable
// on the real page with ?dayone=split|rows|merged (dev builds only). No param
// mounts the live section unchanged, so the baseline is one keypress away.
//
// The question: the same five things are stated twice in the tallest
// non-hero section on the page (prose bullets, then the flip strip), stacked
// vertically, with nothing making the correspondence visible. Does a
// two-column split make it visible, and does the section get shorter?
//
// Two facts found while building this, both of which the ticket assumed
// otherwise:
//  1. The three lists are in three different orders. Hero is Analytics,
//     Email, Database, Auth, Payments; the strip is AUTH EMAIL DATABASE
//     ANALYTICS PAYMENTS; the prose is Email, Auth, database, Analytics,
//     Payments. The "mirrors the hero checklist" comment on day-one.tsx:21 is
//     true about membership, not order. So order is free, and every variant
//     here puts both lists in prose order. Side by side in the shipped orders,
//     no bullet sits at the eye-height of its instrument.
//  2. The bullets and the strip rows are not the same content. A bullet says
//     what the thing is FOR; a row says the thing is due AGAIN. Juxtaposing
//     them (split) keeps both. Merging them (rows, merged) deletes one.
//
// All three rest on AGAIN per the ticket, so the columns agree and the
// reader's click on WITH ALFREDO is the moment the payoff is demonstrated.
// Copy is verbatim from day-one.tsx; nothing new is written here.
// Remove with day-one-split.css.
import { useEffect, useState } from "react";
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/day-one.css";
import "#/components/prototype/day-one-split.css";

export type DayOneVariant = "split" | "rows" | "merged";

const ORDER: (DayOneVariant | null)[] = [null, "split", "rows", "merged"];
const NAMES: Record<DayOneVariant, string> = {
	split: "Ledger split",
	rows: "Aligned rows",
	merged: "One instrument",
};

// Prose order, not strip order (see the header note). `why` is the tail of
// the matching bullet in day-one.tsx, verbatim.
const ROWS = [
	{ name: "EMAIL", lead: "Email", why: "for waitlist confirmations" },
	{ name: "AUTH", lead: "Auth", why: "for sign-ups" },
	{ name: "DATABASE", lead: "A database", why: "for Auth" },
	{ name: "ANALYTICS", lead: "Analytics", why: "for visitor stats" },
	{ name: "PAYMENTS", lead: "Payments", why: "to get paid" },
];

/* ------------------------------------------------------------- shared --- */

function Toggle({
	wired,
	setWired,
}: {
	wired: boolean;
	setWired: (v: boolean) => void;
}) {
	return (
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
	);
}

function State({ wired }: { wired: boolean }) {
	return (
		<span className={`lp-etch ${wired ? "ldg-etch-green" : "ldg-again"}`}>
			{wired ? "WIRED" : "AGAIN"}
		</span>
	);
}

function Chip({ wired }: { wired: boolean }) {
	return (
		<span
			className={`lp-sq ${wired ? "lp-sq-up" : "lp-sq-off"} ldg-flip-sq`}
			aria-hidden="true"
		/>
	);
}

function Due({ wired }: { wired: boolean }) {
	return (
		<div className="dop-due">
			<span className="lp-etch ldg-flip-counter-label">SETUPS DUE</span>
			<span
				className={`ldg-flip-counter-value${wired ? " ldg-flip-counter-zero" : ""}`}
			>
				{wired ? "0" : "5"}
			</span>
		</div>
	);
}

function Payoff() {
	return (
		<p className="lp-payoff">
			<strong>
				<span className="lp-accent">Alfredo</span> wires all of it once, on your
				own server.
			</strong>{" "}
			Your next project is live in minutes.
		</p>
	);
}

function Anchor() {
	return (
		<LoopAnchor
			src="/generated/wiring-patchbay.mp4"
			poster="/generated/wiring-patchbay-poster.jpg"
			reducedSrc="/generated/wiring-patchbay-reduced-motion.jpg"
			label="Alfredo wiring loop: services are wired at deploy, reused across projects"
		/>
	);
}

/* ------------------------------------------- A — split: prose | strip --- */
// The ticket's shape. Both lists survive; the split only puts them side by
// side. Prose keeps its own voice on the left, the strip restacks vertically
// on the right so five rows read as a column rather than a wide row.

function VariantSplit() {
	const [wired, setWired] = useState(false);

	return (
		<section className="lp-section dop-section" id="wp-deploy">
			<Waypoint index="01" label="DEPLOY" />
			<h2 className="lp-h2">
				Every new project makes you set up the same boilerplate again.
			</h2>
			{/* The lead stays full width so both columns start on the same line.
			    A plain two-column grid does NOT put a bullet at the eye-height of
			    its instrument: the bullets run on an 18px/1.75 text rhythm and the
			    rows on a 13px-padded box rhythm, so they drift apart by the third
			    item. Alignment is the ticket's whole claim, so it is built here
			    rather than hoped for: both lists share --dop-row. */}
			<p className="lp-body">You have an idea. Then the setup starts.</p>
			<div className="dop-split">
				<div className="dop-prose">
					<ul className="dop-bullets">
						{ROWS.map((r) => (
							<li key={r.name}>
								<span>
									<strong>{r.lead}</strong> {r.why}
								</span>
							</li>
						))}
					</ul>
					{/* Sits under the bullets rather than full width: it needs no
					    alignment, and in the left column it balances the panel
					    instead of adding its own band of height below the split. */}
					<p className="dop-p">
						You have built all of this before, and you will build it again. Or
						you rent it: five managed services, five bills, none of it yours.
					</p>
				</div>
				<div className="ldg-flip dop-panel">
					<div className="ldg-flip-head dop-panel-head">
						<Toggle wired={wired} setWired={setWired} />
					</div>
					<ul className="dop-stack">
						{ROWS.map((r) => (
							<li
								key={r.name}
								className={`dop-stack-row${wired ? " ldg-flip-slot-wired" : ""}`}
							>
								<Chip wired={wired} />
								<span className="lp-etch ldg-flip-name dop-stack-name">
									{r.name}
								</span>
								<State wired={wired} />
							</li>
						))}
					</ul>
					<Due wired={wired} />
				</div>
			</div>
			<Payoff />
			<Anchor />
		</section>
	);
}

/* ------------------------------------------ B — rows: one table, once --- */
// Deletes the duplication instead of arranging it. There is no separate
// bullet list: each bullet IS the left cell of its instrument's row, so the
// correspondence is structural rather than a coincidence of eye height.

function VariantRows() {
	const [wired, setWired] = useState(false);

	return (
		<section className="lp-section dop-section" id="wp-deploy">
			<Waypoint index="01" label="DEPLOY" />
			<h2 className="lp-h2">
				Every new project makes you set up the same boilerplate again.
			</h2>
			<p className="lp-body">You have an idea. Then the setup starts.</p>
			{/* SETUPS DUE leads the panel from the top left rather than trailing
			    it: the counter is the number the section is about, and the head
			    was otherwise an empty half-width of nothing. */}
			<div className="ldg-flip dop-ledger">
				<div className="dop-ledger-head">
					<Due wired={wired} />
					<Toggle wired={wired} setWired={setWired} />
				</div>
				<ul className="dop-ledger-rows">
					{ROWS.map((r) => (
						<li key={r.name} className="dop-ledger-row">
							<span className="dop-ledger-prose">
								<strong>{r.lead}</strong> {r.why}
							</span>
							<span className="dop-ledger-instrument">
								<Chip wired={wired} />
								<span className="lp-etch ldg-flip-name dop-stack-name">
									{r.name}
								</span>
								<State wired={wired} />
							</span>
						</li>
					))}
				</ul>
			</div>
			<p className="lp-body">
				You have built all of this before, and you will build it again. Or you
				rent it: five managed services, five bills, none of it yours.
			</p>
			<Payoff />
			<Anchor />
		</section>
	);
}

/* ------------------------------- C — merged: no split, one instrument --- */
// Tests whether a split is needed at all. One centered instrument carries
// the reason inside each slot, so the prose is annotation on the diagram
// rather than a block above it. The shortest of the three.

function VariantMerged() {
	const [wired, setWired] = useState(false);

	return (
		<section className="lp-section dop-section" id="wp-deploy">
			<Waypoint index="01" label="DEPLOY" />
			<h2 className="lp-h2">
				Every new project makes you set up the same boilerplate again.
			</h2>
			<p className="lp-body">
				You have an idea. Then the setup starts. You have built all of this
				before, and you will build it again. Or you rent it: five managed
				services, five bills, none of it yours.
			</p>
			<div className="ldg-flip dop-merged">
				<div className="dop-merged-head">
					<Toggle wired={wired} setWired={setWired} />
					<Due wired={wired} />
				</div>
				<ul className="dop-merged-rows">
					{ROWS.map((r) => (
						<li key={r.name} className="dop-merged-row">
							<Chip wired={wired} />
							<span className="lp-etch ldg-flip-name dop-stack-name">
								{r.name}
							</span>
							<span className="dop-merged-why">{r.why}</span>
							<State wired={wired} />
						</li>
					))}
				</ul>
			</div>
			<Payoff />
			<Anchor />
		</section>
	);
}

export function DayOnePass({ variant }: { variant: DayOneVariant }) {
	if (variant === "split") return <VariantSplit />;
	if (variant === "rows") return <VariantRows />;
	return <VariantMerged />;
}

/* ---------------------------------------------------------- switcher --- */

// `active` stays true once ?dayone= has been seen, so cycling to the live
// baseline keeps the bar on screen. The baseline is the comparison, so
// reaching it must not strand the reader in the URL bar.
export function useDayOnePass(): [
	DayOneVariant | null,
	(v: DayOneVariant | null) => void,
	boolean,
] {
	const [variant, setVariant] = useState<DayOneVariant | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("dayone");
		if (v === "split" || v === "rows" || v === "merged") {
			setVariant(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: DayOneVariant | null) => {
		setVariant(v);
		const q = new URLSearchParams(window.location.search);
		q.set("dayone", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [variant, update, active];
}

export function DayOneSwitcher({
	current,
	onChange,
}: {
	current: DayOneVariant | null;
	onChange: (v: DayOneVariant | null) => void;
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
		<div className="dop-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous Day one variant"
			>
				←
			</button>
			<span>
				{current === null
					? "DAY ONE: LIVE — current page"
					: `DAY ONE ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next Day one variant"
			>
				→
			</button>
		</div>
	);
}
