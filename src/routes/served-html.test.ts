// #107 guard: what the production server actually puts in the response body.
//
// The nine /compare/alfredo-vs-* pages exist for answer-engine discovery
// (#63, #75, cast locked in #65), and #58 gives each one its own title,
// description, canonical and og:* tags. All of that is worth nothing unless it
// reaches a consumer that does not run JavaScript, and nothing held that.
//
// #107 opened on a report that none of it reached the response. The report was
// a measurement artifact. TanStack Router dehydrates its SSR match ids with
// `/` encoded as U+0000 (node_modules/@tanstack/router-core/dist/esm/ssr/
// ssr-match-id.js), so every response carries a handful of NUL bytes inside the
// trailing $_TSR bootstrap script. `file` calls the response "data" and plain
// `grep` treats it as binary, printing nothing for every pattern it is given.
// Read that as absence and a fully server-rendered page looks empty. The fix
// for a shell reader is `grep -a`; the fix for this repo is this file, which
// reads the response through `Response.text()` and never meets the trap.
//
// Two halves, and they hold different things:
//
//   1. The head builder. Pure, no build needed, always runs. Holds that every
//      slug in the cast still produces its five tags.
//   2. The served HTML. Boots .output/server/index.mjs and reads real
//      responses. Holds that the tags and the comparison prose survive the
//      trip. This is the half that catches an SSR regression, and it needs a
//      build, so it skips when .output is absent. Run `bun run build` first.
//
// The second half is the point. A config change that turns SSR off is
// invisible in every jsdom test in this repo, because jsdom tests mount
// components directly. Negative-tested by putting `ssr: false` on the vercel
// route and rebuilding, and that run also settled which assertion carries the
// weight: the head tags still render for a client-only route, so only the
// capability-row cases fail. Assert the prose, not just the meta.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AXES, PRODUCTS } from "#/components/compare/compare-data";
import { compareHead } from "#/components/compare/compare-layout";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SERVER = join(REPO, ".output/server/index.mjs");
const SLUGS = Object.keys(PRODUCTS);
const SITE = "https://getalfredo.com";

describe("the per-route head each /compare page builds", () => {
	it("covers the whole cast, so a new subpage cannot slip the check", () => {
		expect(SLUGS).toHaveLength(9);
	});

	it.each(SLUGS)("gives /compare/alfredo-vs-%s its own five tags", (slug) => {
		const { title, description } = PRODUCTS[slug];
		const canonical = `${SITE}/compare/alfredo-vs-${slug}`;
		const head = compareHead(slug);

		expect(head.meta).toEqual([
			{ title },
			{ name: "description", content: description },
			{ property: "og:title", content: title },
			{ property: "og:description", content: description },
			{ property: "og:url", content: canonical },
		]);
		expect(head.links).toEqual([{ rel: "canonical", href: canonical }]);
	});
});

// React escapes the same five characters in a text node and in an attribute
// value, so one helper covers a <title>, a meta content and a table cell.
const esc = (s: string) =>
	s
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#x27;");

async function freePort(): Promise<number> {
	return new Promise((res, rej) => {
		const s = createServer();
		s.on("error", rej);
		s.listen(0, "127.0.0.1", () => {
			const { port } = s.address() as { port: number };
			s.close(() => res(port));
		});
	});
}

// The built server is not part of `bun run test`. Skipping is deliberate and
// the message says so, because a silently absent check is how #107 happened.
const built = existsSync(SERVER);

describe.skipIf(!built)("the HTML the production server serves", () => {
	let child: ReturnType<typeof spawn>;
	let origin: string;
	const pages = new Map<string, string>();

	beforeAll(async () => {
		const port = await freePort();
		origin = `http://127.0.0.1:${port}`;
		child = spawn("node", [SERVER], {
			cwd: REPO,
			env: {
				...process.env,
				PORT: String(port),
				NODE_ENV: "production",
				// Its own file, so a test run never writes the dev database.
				DATABASE_URL: join(tmpdir(), `alfredo-ssr-test-${port}.db`),
			},
			stdio: "ignore",
		});

		const deadline = Date.now() + 20_000;
		for (;;) {
			try {
				const res = await fetch(`${origin}/`);
				if (res.ok) break;
			} catch {
				// not listening yet
			}
			if (Date.now() > deadline) throw new Error("built server did not start");
			await new Promise((r) => setTimeout(r, 200));
		}

		for (const path of ["/", ...SLUGS.map((s) => `/compare/alfredo-vs-${s}`)]) {
			const res = await fetch(`${origin}${path}`);
			expect(res.status).toBe(200);
			pages.set(path, await res.text());
		}
	}, 40_000);

	afterAll(() => child?.kill());

	it.each(SLUGS)("serves /compare/alfredo-vs-%s with its own head", (slug) => {
		const html = pages.get(`/compare/alfredo-vs-${slug}`) as string;
		const p = PRODUCTS[slug];
		const canonical = `${SITE}/compare/alfredo-vs-${slug}`;

		expect(html).toContain(`<title>${esc(p.title)}</title>`);
		expect(html).toContain(`<link rel="canonical" href="${canonical}"/>`);
		expect(html).toContain(
			`<meta name="description" content="${esc(p.description)}"/>`,
		);
		expect(html).toContain(
			`<meta property="og:title" content="${esc(p.title)}"/>`,
		);
		expect(html).toContain(`<meta property="og:url" content="${canonical}"/>`);
	});

	it.each(SLUGS)("serves the seven capability rows of %s", (slug) => {
		const html = pages.get(`/compare/alfredo-vs-${slug}`) as string;
		const p = PRODUCTS[slug];

		for (const axis of AXES) expect(html).toContain(esc(axis));
		// Two qualified cells a row, Alfredo and the product, as elements
		// rather than as a count of the class string, which also prefixes
		// cmp-sub-cell-q.
		expect(html.match(/class="cmp-sub-cell /g) ?? []).toHaveLength(
			AXES.length * 2,
		);
		// The product's own qualifiers, not only its name in the head.
		for (const cell of p.cells) expect(html).toContain(esc(cell.q));
	});

	it("serves the landing page's own head and every section", () => {
		const html = pages.get("/") as string;

		expect(html).toContain(
			"<title>Alfredo · Ship your next SaaS in minutes</title>",
		);
		expect(html).toContain(`<link rel="canonical" href="${SITE}"/>`);
		expect(html).toContain('<meta name="description"');
		// Eight waypoint sections, the count src/components/landing carries.
		// The hydrated document has the same eight, so nothing on this page is
		// client-only markup.
		expect(html.match(/class="lp-section/g) ?? []).toHaveLength(8);
		expect(html).toContain('id="wp-hero"');
		expect(html).toContain('id="wp-compare"');
	});
});
