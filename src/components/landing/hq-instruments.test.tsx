// @vitest-environment jsdom
//
// #102 guard: the HQ glass draws one instrument per integration tray, and each
// one reads a real figure or says it is not wired. The cases below are the
// ones a later change breaks silently — a readout state that is only correct
// today is invisible to review, because the demo is 47 seconds long and
// nobody scrubs it after a refactor.
//
// Held here: the structure never jumps, the two states hold, the eight seconds
// carry two reporting instruments rather than one, the teardown falls, and the
// two defects #95 left on the table stay fixed.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __warp, HeroDemo } from "#/components/landing/hero-demo";

const { clockAt, CLOCK_TOTAL } = __warp;

type Cell = {
	etch: string;
	reading: string;
	value: string;
	wired: boolean;
	pips: number;
};

function cells(container: HTMLElement): Cell[] {
	return [...container.querySelectorAll(".hd-instr-cell")].map((el) => ({
		etch: el.querySelector(".hd-etch")?.textContent ?? "",
		reading: el.querySelector(".hd-instr-reading")?.textContent ?? "",
		value: el.querySelector(".hd-tile-num")?.textContent ?? "",
		wired: el.classList.contains("hd-instr-wired"),
		pips: el.querySelectorAll(".hd-pips .lp-sq").length,
	}));
}

const by = (cs: Cell[], etch: string) => {
	const c = cs.find((x) => x.etch === etch);
	if (!c) throw new Error(`no ${etch} instrument on the glass`);
	return c;
};

describe("the HQ instruments", () => {
	beforeEach(() => {
		// reduced motion holds the clock still, so a seek is the whole story and
		// no rAF tick races the assertion
		vi.stubGlobal(
			"matchMedia",
			vi.fn().mockImplementation((query: string) => ({
				matches: true,
				media: query,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		cleanup();
	});

	/** drag the scrubber to a story second, the way a reader would */
	function seek(story: number) {
		const track = screen.getByRole("slider");
		vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
			left: 0,
			width: 1000,
		} as DOMRect);
		fireEvent.pointerDown(track, {
			clientX: (clockAt(story) / CLOCK_TOTAL) * 1000,
		});
	}

	function at(story: number) {
		const { container } = render(<HeroDemo />);
		seek(story);
		return { container, cells: cells(container) };
	}

	it("draws five instruments, one per tray, from the first frame", () => {
		// the structure is the first invariant: nothing appears or disappears
		// mid-loop, so an empty HQ and a full one have the same five slots
		for (const t of [0, 8, 22, 38, 46]) {
			const c = at(t).cells;
			expect(c.map((x) => x.etch)).toEqual([
				"ANALYTICS",
				"EMAIL",
				"DATABASE",
				"AUTH",
				"PAYMENTS",
			]);
			expect(c.map((x) => x.reading)).toEqual([
				"TRAFFIC",
				"SENT",
				"CONNECTIONS",
				"LAST SIGN-IN",
				"MRR",
			]);
			// four fixed pip slots, one per cast member, on every instrument
			expect(c.map((x) => x.pips)).toEqual([4, 4, 4, 4, 4]);
			cleanup();
		}
	});

	it("has two states and no third", () => {
		// #104 retired the idle state: a still number is self-evidently a wired
		// tray, and dimming five instruments independently as their tables go
		// quiet is flicker on a rail whose first invariant is a stable structure
		for (const t of [0, 8, 22, 38]) {
			const { container } = at(t);
			for (const el of container.querySelectorAll(".hd-instr-cell")) {
				const states = [...el.classList].filter(
					(c) => c.startsWith("hd-instr-") && /wired$/.test(c),
				);
				expect(states).toHaveLength(1);
			}
			cleanup();
		}
	});

	it("dashes an unwired tray at the shape of the value it stands in for", () => {
		// #91's convention: a null reading holds the figure's own shape, so the
		// reader sees a missing measurement rather than a missing instrument
		const c = at(0).cells;
		expect(c.map((x) => x.value)).toEqual([
			"----/min",
			"----",
			"--- / ---",
			"--:-- AGO",
			"€ ---",
		]);
		expect(c.every((x) => !x.wired)).toBe(true);
	});

	it("shows two reporting instruments in the first eight seconds", () => {
		// this is the whole point of #102. landing-page wires analytics and email
		// only, so those two are the plural a reader can be shown at eight
		// seconds: several dashboards of one project, in one frame.
		const c = at(8).cells;
		expect(by(c, "ANALYTICS").wired).toBe(true);
		expect(by(c, "EMAIL").wired).toBe(true);
		expect(by(c, "DATABASE").wired).toBe(false);
		expect(by(c, "AUTH").wired).toBe(false);
		expect(by(c, "PAYMENTS").wired).toBe(false);

		// SENT stays small and honest here. The only legitimate source of
		// transactional mail this early is the deploy notification, and the
		// waitlist confirmations do not start until 11.83s. A figure sized for
		// legibility rather than realism was ruled out (#104).
		const sent = Number(by(c, "EMAIL").value);
		expect(sent).toBeGreaterThan(0);
		expect(sent).toBeLessThan(10);
	});

	it("never reads a zero it did not measure", () => {
		// #95 left this on the table: MRR read `€ 0` for the first 28.92s, when
		// no project had wired payments at all. It is not zero, it is not wired.
		expect(by(at(8).cells, "PAYMENTS").value).toBe("€ ---");
		cleanup();
		expect(by(at(22).cells, "PAYMENTS").value).toBe("€ ---");
		cleanup();
		// snapkit wires payments at 34.44 and the first checkout lands at 38.44,
		// so the zero between them is measured and stays
		expect(by(at(36).cells, "PAYMENTS").value).toBe("€ 0");
		cleanup();
		expect(by(at(39).cells, "PAYMENTS").value).toBe("€ 49");
	});

	it("grows the connection pool with the project count", () => {
		// the only reading on the glass whose denominator grows with the feeders,
		// so it draws the sum being assembled instead of asserting it
		const cap = (t: number) => {
			const v = by(at(t).cells, "DATABASE").value;
			cleanup();
			return v.split(" / ")[1];
		};
		expect(cap(15)).toBe("100"); // shipnote
		expect(cap(23)).toBe("200"); // + cronpilot
		expect(cap(36)).toBe("300"); // + snapkit
	});

	it("reads recency as a clock, and dashes before the first sign-in", () => {
		expect(by(at(8).cells, "AUTH").value).toBe("--:-- AGO");
		cleanup();
		expect(by(at(18).cells, "AUTH").value).toMatch(/^\d\d:\d\d AGO$/);
	});

	it("falls in the teardown, when a feeder leaves", () => {
		// every invented reading is a flow noun summed over the live projects, so
		// the number drops exactly when a project stops feeding it. That fall is
		// the consolidation proving itself rather than a case to survive (#104).
		const sent = (t: number) => {
			const v = Number(by(at(t).cells, "EMAIL").value.replace(/,/g, ""));
			cleanup();
			return v;
		};
		const before = sent(43.5); // all four projects still standing
		const after = sent(44); // landing-page has gone
		expect(after).toBeLessThan(before);
		expect(after).toBeGreaterThan(0);
	});

	it("does not credit shipnote with an email tray it never wired", () => {
		// #95's second defect: the waitlist is a custom analytics property, and
		// shipnote picks analytics, database and auth
		render(<HeroDemo />);
		seek(12.2);

		expect(screen.getByText(/strangers signing up on shipnote/)).toBeDefined();
		expect(document.body.textContent).not.toMatch(
			/trusting shipnote with their email/,
		);
	});
});
