// "Under the hood" (#108, formerly the vocabulary tree of #84/#49): the
// section is a printed `alfredo status` — the "you can read it" claim made
// literal. Ten prototype takes were compared on the live page (branch
// claude/wayfinder-108-s07-prototype); take H won: a static output on a
// character grid, real names leading, coined terms as an amber type column,
// and the PROJECTS in the tree — they run on the servers too and the old
// tree omitted them.
//
// What #108 removed from #84's form: the tap-to-read interaction and its
// aria-live readout box (definitions now sit in a plain legend), the lead
// bullets (install + first-run hardening moved to the FAQ), the green glow
// on names, and the per-node type words that repeated TRAY five times.
//
// The #34 ripple rule still holds: Porter and Tray appear only inside this
// section. HQ is the page-wide brand noun (#17). PROJECT is plain English,
// not a coined term, but the reader meets it in the output so the legend
// gives it a line.
//
// Alignment is a true character grid: mono font + white-space: pre, columns
// made with padEnd. Every real name starts at one column, every tray
// category at another. Names in the output are invented placeholders until
// the copy pass (#108 follow-up).
//
// Slot is unchanged: last before "Get in" (the final CTA). This is waypoint
// `07 UNDER THE HOOD`, with the final CTA at `08 GET IN` (minimap +
// final-cta match).
import { Waypoint } from "#/components/landing/waypoint";
import "#/components/landing/glossary.css";

type Row = {
	glyph: string; // box-drawing lead-in (dim)
	term: string; // type word (amber)
	name: string; // real name (display green)
	cat?: string; // tray rows only: the category column (dim)
};

const NAME_COL = 17; // glyph + term pad out to here
const CAT_COL = 20; // name pads out to here on tray rows

const ROWS: Row[] = [
	{ glyph: "", term: "HQ", name: "hq.yourdomain.dev" },
	{ glyph: "├─ ", term: "PORTER", name: "server 01" },
	{ glyph: "│  ├─ ", term: "PROJECT", name: "taskflow.app" },
	{ glyph: "│  ├─ ", term: "PROJECT", name: "blog.alper.dev" },
	{ glyph: "│  ├─ ", term: "TRAY", name: "umami", cat: "analytics" },
	{ glyph: "│  ├─ ", term: "TRAY", name: "convex", cat: "database" },
	{ glyph: "│  └─ ", term: "TRAY", name: "postmark", cat: "email" },
	{ glyph: "└─ ", term: "PORTER", name: "server 02" },
	{ glyph: "   ├─ ", term: "PROJECT", name: "shoplist.dev" },
	{ glyph: "   ├─ ", term: "TRAY", name: "creem", cat: "payments" },
	{ glyph: "   └─ ", term: "TRAY", name: "uptime kuma", cat: "uptime" },
];

const LEGEND = [
	{
		key: "HQ",
		def: "The one dashboard every project reports to.",
	},
	{
		key: "PORTER",
		def: "One per server. It deploys projects, sets out trays, and reports to the HQ.",
	},
	{
		key: "PROJECT",
		def: "Your app. Alfredo deploys it and wires it to the trays it needs.",
	},
	{
		key: "TRAY",
		def: "One integration, set up once, shared by every project.",
	},
];

export function Glossary() {
	return (
		<section
			className="lp-section lp-band"
			id="wp-terms"
			aria-label="Under the hood"
		>
			<Waypoint index="07" label="UNDER THE HOOD" />

			<h2 className="lp-h2">Under the hood.</h2>
			<p className="lp-body">
				Alfredo runs on your server and manages your projects and 
				the integrations they require. Docker containers run the apps,
				and make sure they talk to each other.
			</p>

			<div className="glp-out">
				<div className="glp-cmd">$ alfredo status</div>
				{ROWS.map((r) => (
					<div className="glp-line" key={r.name}>
						<span className="glp-glyph" aria-hidden="true">
							{r.glyph}
						</span>
						<span className="glp-word">{r.term}</span>
						<span>
							{" ".repeat(Math.max(1, NAME_COL - r.glyph.length - r.term.length))}
						</span>
						<span className="glp-name">
							{r.cat ? r.name.padEnd(CAT_COL) : r.name}
						</span>
						{r.cat && <span className="glp-cat">{r.cat}</span>}
					</div>
				))}
			</div>

			<dl className="glp-legend">
				{LEGEND.map((t) => (
					<div className="glp-legend-row" key={t.key}>
						<dt className="glp-legend-term">{t.key}</dt>
						<dd className="glp-legend-def">{t.def}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
