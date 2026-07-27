// #93 guard: the machine-checkable half of the voice rule.
//
// The rule is "plain declarative sentences, no em-dashes, no punchy cadence,
// no antithesis snaps, no rule-of-three rhythm, no cute nouns". Only the
// em-dash clause can be held by a test; cadence and cute nouns need a reader,
// and #93 swept those by hand. This holds the clause a machine can hold, on
// the two directories #93 swept, because a single em-dash typed into new copy
// is invisible in review and reads as machine-written on sight.
//
// It reads source rather than rendering, so a string that only appears in one
// branch of a story beat is still covered — the hero demo's spotlight copy is
// fourteen such branches, and rendering would have to drive 47.59s of loop to
// see them all. The cost is that comments have to be stripped, and comments on
// this page use em-dashes freely.
//
// #100 swept src/components/compare/ and widened this check onto it. That
// directory holds its copy in a .ts file, so the filter reads .ts as well as
// .tsx; no .ts file under the first two directories carried a violation when
// the filter widened, so the widening only adds coverage.
//
// The semicolon half of #100's sweep is not held here. A semicolon in a .ts
// file is syntax far more often than punctuation, so the check would fire on
// every type literal. Same shape as #93's spaced-hyphen call.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SWEPT = ["components/landing", "components/compare", "routes"];

// An em-dash is always punctuation here. An en-dash is only a violation when
// it stands in for one: between two numbers it is a range, which is what
// Supabase's "$0–599/mo" price cell is, and correct.
const DASH_AS_PUNCTUATION = /—|(?<!\d)–|–(?!\d)/;

function sourceFilesUnder(dir: string): string[] {
	return readdirSync(join(SRC, dir), { recursive: true, encoding: "utf8" })
		.filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
		.map((f) => join(dir, f));
}

// Comments carry em-dashes on purpose here (they are prose for the next
// author, not copy for the reader), so they come out before the check. The
// line-comment pattern refuses to fire on the `//` of a URL, which would
// otherwise swallow the rest of a line that has a real violation on it.
function stripComments(source: string): string {
	return source
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

describe("the voice rule", () => {
	const files = SWEPT.flatMap(sourceFilesUnder);

	it("covers every swept file, so a new section cannot slip the check", () => {
		expect(files.length).toBeGreaterThan(10);
		expect(files).toContain(join("components/landing", "faq.tsx"));
		expect(files).toContain(join("routes", "privacy.tsx"));
		// #100: the /compare copy is data, not markup, so the .ts half of the
		// filter is load-bearing rather than incidental.
		expect(files).toContain(join("components/compare", "compare-data.ts"));
	});

	it.each(files)("has no dash punctuation in %s", (file) => {
		const code = stripComments(readFileSync(join(SRC, file), "utf8"));
		const offenders = code
			.split("\n")
			.map((line, i) => ({ line: line.trim(), n: i + 1 }))
			.filter((l) => DASH_AS_PUNCTUATION.test(l.line))
			.map((l) => `${file}:${l.n}  ${l.line}`);
		expect(offenders).toEqual([]);
	});
});
