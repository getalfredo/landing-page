// The "but can't what I already use do this?" section (wayfinder #74),
// placed between the showcase and the founder note (#41 decision 3) as
// waypoint 03 KEEP. Design locked as variant E "Comparison table" (#43):
// pick ONE competitor from the COMPARE AGAINST selector and see Alfredo
// against just that one, inverted — the seven #63 capability axes are the
// columns, the two products are the rows, Alfredo the highlighted row.
//
// Status is EFFORT, not presence (operator round 5): green = automatic,
// amber = manual, neutral outline = not possible; never a bare ✓/✗, every
// cell keeps a short qualifier (#41 anti-strawman) and every competitor
// keeps its real green (automatic) wins so no row is all-grey. Statuses
// render as the shared square chip (.lp-sq, #76/#77); manual is half-filled
// here (comparison-scoped rule in comparison.css) and "none" is an outline,
// so all three states differ by shape, and every cell carries qualifier
// text plus an aria-label, so meaning never rides on hue alone. Cast =
// Alfredo + the seven on-page products; Railway / Better-T-Stack stay
// subpage-only links.
//
// AEO (#39 §4): every competitor's row is rendered in the DOM; CSS hides the
// unselected ones, so all 56 cells stay in the server HTML. `VERIFIED JULY
// 2026` stamp sits over the #64-sourced cells.
//
// Coolify amendment (map note, 2026-07-19): Coolify/Dokploy are ordinary
// competitors and Alfredo's deploy is "Built in" — no "runs on top of
// Coolify" framing anywhere here.
//
// Copy is a #14 proposal distilled from docs/research/64-landscape-scoring.md
// (pricing stamped 2026-07-18). No SIMULATED etch: this is prose, not a
// product-looking screenshot (honesty rule scoped per #15).
//
// #84 deleted the section-level `NOT FOR YOU IF` block that #63 §5.4 put here.
// It was the credibility counterweight to a table where Alfredo is green in
// all seven cells, and the only place the page called itself an early
// prototype; both are accepted losses, because it stalled the page at its
// midpoint. The per-cell qualifiers and every competitor's real green wins
// remain the anti-strawman guard (#41), so that job is not unowned.
// #92: below 900px the same table transposes — capabilities become the rows
// and the two products the columns — because the inverted layout needs 760px
// and a 390px phone rendered its axis heads as `Wi... / pro... / bi...`, then
// hid the fix behind an unsignalled horizontal scroll that put Alfredo's
// answer and the competitor's on different screens. The transpose is CSS
// only: `display: grid` on the table with `display: contents` on the rows,
// and every axis-indexed cell carrying `--axis-row` so it can be placed. The
// DOM order never changes, so the #39 §4 AEO constraint is untouched — all
// 56 cells are still in the server HTML — and so is the semantic table.
//
// #93 (voice sweep): three cells on the "sees your business" axis carried a
// bare em-dash as their qualifier, which broke the voice rule and left the
// #41 anti-strawman guard with a hole — a cell with no qualifier states a
// verdict without evidence. Vercel and Cloudflare now read "Traffic only" and
// Supabase "Database only", which is what #64 recorded for all three. The
// intro lost its "what you keep, what Alfredo adds, and when to stay"
// rule-of-three; that triple described the /compare subpages' structure, not
// this table's seven capability cells.
import { type CSSProperties, useState } from "react";
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/comparison.css";

// A single head-to-head (Alfredo vs one selected product), laid out
// inverted — capabilities are columns, the two products are rows.
//   auto   (green)      — the tool does it for you, no manual setup
//   manual (half amber) — achievable, but you wire/build/maintain it
//   none   (grey ring)  — the tool genuinely cannot do it
type CellStatus = "auto" | "manual" | "none";
type Cell = { s: CellStatus; q: string };
type Column = {
	name: string;
	slug: string | null;
	alfredo?: boolean;
	cells: Cell[];
};

// Capability order shared by every column's `cells` array.
const AXES = [
	"Runs on your servers",
	"Deploys your projects",
	"Wires each project at birth",
	"One dashboard across projects",
	"Sees your business, not just CPU",
	"Works without assembly",
	"Flat cost for many projects",
];

const COLUMNS: Column[] = [
	{
		name: "Alfredo",
		slug: null,
		alfredo: true,
		cells: [
			{ s: "auto", q: "Your servers" },
			{ s: "auto", q: "Built in" },
			{ s: "auto", q: "The core" },
			{ s: "auto", q: "All projects" },
			{ s: "auto", q: "Included" },
			{ s: "auto", q: "Zero setup" },
			{ s: "auto", q: "MIT, your box" },
		],
	},
	{
		name: "Coolify",
		slug: "coolify",
		cells: [
			{ s: "auto", q: "Free OSS" },
			{ s: "auto", q: "Multi-server" },
			{ s: "manual", q: "You connect it" },
			{ s: "none", q: "Per project" },
			{ s: "none", q: "Infra only" },
			{ s: "manual", q: "Ops side is DIY" },
			{ s: "auto", q: "Free self-host" },
		],
	},
	{
		name: "Dokploy",
		slug: "dokploy",
		cells: [
			{ s: "auto", q: "Apache-2.0" },
			{ s: "auto", q: "Compose native" },
			{ s: "manual", q: "Do it yourself" },
			{ s: "none", q: "Per resource" },
			{ s: "none", q: "Infra only" },
			{ s: "manual", q: "Ops side is DIY" },
			{ s: "auto", q: "Free self-host" },
		],
	},
	{
		name: "Grafana",
		slug: "grafana",
		cells: [
			{ s: "auto", q: "AGPL OSS" },
			{ s: "none", q: "Never deploys" },
			{ s: "none", q: "Not its job" },
			{ s: "manual", q: "You build it" },
			{ s: "manual", q: "DIY data sources" },
			{ s: "manual", q: "Construction kit" },
			{ s: "auto", q: "Free OSS" },
		],
	},
	{
		name: "Datadog",
		slug: "datadog",
		cells: [
			{ s: "none", q: "SaaS only" },
			{ s: "none", q: "Never deploys" },
			{ s: "manual", q: "Per-account setup" },
			{ s: "auto", q: "Strongest today" },
			{ s: "manual", q: "Opt-in integrations" },
			{ s: "manual", q: "Agent + setup" },
			{ s: "none", q: "Per host, stacks" },
		],
	},
	{
		name: "Vercel",
		slug: "vercel",
		cells: [
			{ s: "none", q: "Not self-host" },
			{ s: "auto", q: "Great DX" },
			{ s: "manual", q: "Add-ons per project" },
			{ s: "none", q: "Own metrics only" },
			{ s: "none", q: "Traffic only" },
			{ s: "auto", q: "Deploy just works" },
			{ s: "manual", q: "Scales with use" },
		],
	},
	{
		name: "Cloudflare",
		slug: "cloudflare",
		cells: [
			{ s: "none", q: "Their edge" },
			{ s: "auto", q: "Workers / Pages" },
			{ s: "manual", q: "Per-project bindings" },
			{ s: "none", q: "Own analytics only" },
			{ s: "none", q: "Traffic only" },
			{ s: "auto", q: "Deploy just works" },
			{ s: "manual", q: "Generous free tier" },
		],
	},
	{
		name: "Supabase",
		slug: "supabase",
		cells: [
			{ s: "manual", q: "Docker, with gaps" },
			{ s: "manual", q: "Backend only" },
			// Supabase's real win: its bundle is provisioned for you (#64 §2.5).
			{ s: "auto", q: "Auth, DB, storage" },
			{ s: "none", q: "One backend" },
			{ s: "none", q: "Database only" },
			{ s: "manual", q: "Managed or Docker" },
			{ s: "manual", q: "$0–599/mo" },
		],
	},
];

const STATUS_LABEL: Record<CellStatus, string> = {
	auto: "automatic",
	manual: "manual",
	none: "not possible",
};

const HEAD = {
	kicker: "BUT CAN'T WHAT I ALREADY USE DO THIS?",
	h2: "You probably already use something that does a piece of this.",
	intro:
		"Fair question. Most of these are tools we like and use ourselves. The table below is the honest version, including the things each of them already does for you today.",
};

/** The one place the /compare slug scheme lives, so a change is one edit.
    Canonical scheme is `/compare/alfredo-vs-<name>` (#65, map destination);
    the #75 subpage routes live there. */
const subpageHref = (slug: string) => `/compare/alfredo-vs-${slug}`;

const ALFREDO = COLUMNS[0];
const COMPETITORS = COLUMNS.slice(1);

// Railway and Better-T-Stack are subpage-only cast (#65): not table columns
// (Railway demotes below the on-page 15+ cut; Better-T-Stack is the protected
// "use both" piece), but they have full /compare deep-dives (#75), so they get
// links here — otherwise those two pages are orphaned from the page.
const SUBPAGE_ONLY: { name: string; slug: string }[] = [
	{ name: "Railway", slug: "railway" },
	{ name: "Better-T-Stack", slug: "better-t-stack" },
];

// cell status → shared square-chip variant (#76): effort vocabulary maps
// onto the status vocabulary as auto=up, manual=partial (half-filled in
// this table via comparison.css), none=none
const STATUS_SQ: Record<CellStatus, string> = {
	auto: "lp-sq-up",
	manual: "lp-sq-partial",
	none: "lp-sq-none",
};

// Grid line for the transposed layout: row 1 holds the product names, so
// capability i sits on row i + 2. Carried by every cell that belongs to an
// axis — the axis head and both products' answers to it — which is what lets
// the grid place three DOM-scattered cells on one visual line.
const axisRow = (i: number) => ({ "--axis-row": i + 2 }) as CSSProperties;

function Pip({ status }: { status: CellStatus }) {
	return (
		<span
			className={`lp-sq ${STATUS_SQ[status]} cmp-tbl-pip`}
			role="img"
			aria-label={STATUS_LABEL[status]}
		/>
	);
}

function TableRow({ col, rowType }: { col: Column; rowType: string }) {
	return (
		<tr className={`cmp-tbl-row cmp-tbl-row-${rowType}`}>
			<th scope="row" className="cmp-tbl-rowhead">
				{col.name}
			</th>
			{col.cells.map((cell, i) => (
				<td
					key={AXES[i]}
					className={`cmp-tbl-cell cmp-tbl-cell-${cell.s}`}
					style={axisRow(i)}
				>
					<Pip status={cell.s} />
					<span className="cmp-tbl-q">{cell.q}</span>
				</td>
			))}
		</tr>
	);
}

function CompareTable() {
	const [pick, setPick] = useState(COMPETITORS[0].name);

	return (
		<div className="cmp-tbl">
			{/* #92: seven buttons wrap to three rows before the table starts on a
			    phone. Both controls render and CSS shows one — a `display: none`
			    control is out of the accessibility tree and out of the tab order,
			    so the reader is never offered two ways to set the same state. The
			    tablist role wraps only the tabs, so the select is not inside it. */}
			<div className="cmp-tbl-picker">
				<span className="lp-etch cmp-tbl-picker-label" id="cmp-picker-label">
					COMPARE AGAINST
				</span>
				<div
					className="cmp-tbl-picker-opts"
					role="tablist"
					aria-label="Compare against"
				>
					{COMPETITORS.map((c) => (
						<button
							key={c.name}
							type="button"
							role="tab"
							aria-selected={pick === c.name}
							className={`lp-etch cmp-tbl-opt${pick === c.name ? " cmp-tbl-opt-on" : ""}`}
							onClick={() => setPick(c.name)}
						>
							{c.name}
						</button>
					))}
				</div>
				<select
					className="cmp-tbl-select"
					aria-labelledby="cmp-picker-label"
					value={pick}
					onChange={(e) => setPick(e.target.value)}
				>
					{COMPETITORS.map((c) => (
						<option key={c.name} value={c.name}>
							{c.name}
						</option>
					))}
				</select>
			</div>

			<div className="cmp-tbl-scroll">
				<table className="cmp-tbl-table">
					<caption className="lp-visually-hidden">
						Alfredo versus {pick} across seven capabilities: whether each is
						automatic, manual, or not possible.
					</caption>
					<thead>
						<tr>
							<th className="cmp-tbl-corner" scope="col">
								{/* The corner names whatever the first column holds, and
								    the transpose swaps that. Both labels ship and CSS
								    picks one, so no viewport query runs in JS. */}
								<span className="lp-etch cmp-tbl-corner-wide">PRODUCT</span>
								<span className="lp-etch cmp-tbl-corner-narrow">
									CAPABILITY
								</span>
							</th>
							{AXES.map((axis, i) => (
								<th
									key={axis}
									scope="col"
									className="cmp-tbl-colhead"
									style={axisRow(i)}
								>
									{axis}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						<TableRow col={ALFREDO} rowType="alf" />
						{/* All competitor rows stay in the DOM (AEO); the row class
						    below hides all but the picked one via CSS. */}
						{COMPETITORS.map((c) => (
							<TableRow
								key={c.name}
								col={c}
								rowType={pick === c.name ? "on" : "off"}
							/>
						))}
					</tbody>
				</table>
			</div>

			<div className="cmp-tbl-foot">
				<span className="cmp-tbl-legend">
					<span className="lp-sq lp-sq-up cmp-tbl-pip" /> automatic
					<span className="lp-sq lp-sq-partial cmp-tbl-pip" /> manual
					<span className="lp-sq lp-sq-none cmp-tbl-pip" /> not possible
				</span>
				<span className="lp-etch cmp-tbl-stamp">VERIFIED JULY 2026</span>
			</div>

			<div className="cmp-tbl-links">
				{COMPETITORS.filter((c) => c.slug).map((c) => (
					<a
						key={c.slug}
						className="lp-etch cmp-link"
						href={subpageHref(c.slug as string)}
					>
						vs {c.name} →
					</a>
				))}
				{SUBPAGE_ONLY.map((c) => (
					<a
						key={c.slug}
						className="lp-etch cmp-link"
						href={subpageHref(c.slug)}
					>
						vs {c.name} →
					</a>
				))}
			</div>
		</div>
	);
}

export function Comparison() {
	return (
		<section className="lp-section cmp-section" id="wp-compare">
			<Waypoint index="03" label="KEEP" />
			<p className="lp-etch cmp-kicker">{HEAD.kicker}</p>
			<h2 className="lp-h2">{HEAD.h2}</h2>
			<p className="lp-body">{HEAD.intro}</p>
			<CompareTable />
		</section>
	);
}
