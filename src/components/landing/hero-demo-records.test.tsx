// @vitest-environment jsdom
//
// #86 guard: the hero demo's five records play in slow motion, ping the tile
// whose number moved, and cost the loop nothing. The warp invariants are the
// load-bearing ones — a later tweak to WARP_SLOW, or a celebration length
// that quietly breaks neutrality, would push the revenue moment later, which
// is the one thing #86 set out to avoid.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __warp, HeroDemo } from "#/components/landing/hero-demo";

const { storyAt, clockAt, MILESTONES, TOTAL, CLOCK_TOTAL, WARP, WARP_SLOW } =
	__warp;

const rateAt = (s: number) =>
	WARP.find((seg) => s >= seg.s0 && s < seg.s1)?.k ?? 1;

describe("the record warp", () => {
	it("costs the loop nothing", () => {
		expect(CLOCK_TOTAL).toBeCloseTo(TOTAL, 6);
	});

	it("repays each record inside its own window", () => {
		// every beat downstream of a record therefore sits where it always did
		for (const m of MILESTONES) {
			expect(clockAt(m.celEnd)).toBeCloseTo(m.celEnd, 6);
		}
	});

	it("runs slow at each record and catches back up", () => {
		for (const m of MILESTONES) {
			expect(rateAt(m.celAt + 0.05)).toBeLessThanOrEqual(WARP_SLOW + 1e-9);
			expect(rateAt(m.celEnd - 0.05)).toBeGreaterThan(1);
		}
	});

	it("keeps a record card on screen roughly as long as before", () => {
		// the approach is borrowed before the card appears; `3 projects live` is
		// already clipped by the incident blackout and gives up nothing
		for (const m of MILESTONES) {
			const onScreen = clockAt(m.celEnd) - clockAt(m.celAt);
			expect(onScreen).toBeGreaterThanOrEqual(1.9);
		}
	});

	it("never runs backwards, and round-trips", () => {
		let prev = -1;
		for (let c = 0; c < CLOCK_TOTAL; c += 0.05) {
			const s = storyAt(c);
			expect(s).toBeGreaterThanOrEqual(prev);
			expect(clockAt(s)).toBeCloseTo(c, 6);
			prev = s;
		}
	});

	it("plays the rest of the loop at wall speed", () => {
		const inWindow = (s: number) =>
			MILESTONES.some((m) => s >= m.celAt - 0.35 && s < m.celEnd);
		for (let s = 0; s < TOTAL; s += 0.05) {
			if (inWindow(s)) continue;
			expect(rateAt(s)).toBe(1);
		}
	});
});

describe("the record ping", () => {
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

	/** drag the scrubber to a clock second, the way a reader would */
	function seekTo(clock: number) {
		const track = screen.getByRole("slider");
		vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
			left: 0,
			width: 1000,
		} as DOMRect);
		fireEvent.pointerDown(track, { clientX: (clock / CLOCK_TOTAL) * 1000 });
	}

	it("seeks to the revenue record and pings the MRR tile", () => {
		const eur1 = MILESTONES.find((m) => m.id === "eur1");
		if (!eur1) throw new Error("the revenue record left the loop");
		const { container } = render(<HeroDemo />);

		seekTo(clockAt(eur1.celAt) + 0.4);

		expect(screen.getByText("First € earned")).toBeDefined();
		const punched = container.querySelector(".hd-tile-punch");
		expect(punched?.textContent).toBe("€ 49");
		const tile = punched?.closest(".hd-tile");
		expect(tile?.classList.contains("hd-tile-ping")).toBe(true);
		expect(tile?.querySelectorAll(".hd-ping")).toHaveLength(2);
	});

	it("pings the waitlist tile on a waitlist record, and nothing else", () => {
		const wl50 = MILESTONES.find((m) => m.id === "wl50");
		if (!wl50) throw new Error("the 50-signup record left the loop");
		const { container } = render(<HeroDemo />);

		seekTo(clockAt(wl50.celAt) + 0.4);

		expect(screen.getByText("50 on the waitlist")).toBeDefined();
		expect(container.querySelectorAll(".hd-tile-ping")).toHaveLength(1);
		// the count reads past 50 here: the incident holds this record back, so
		// signups keep landing between the crossing and the card
		const punched = container.querySelector(".hd-tile-punch");
		// #102 moved the waitlist inside the analytics instrument, because it is a
		// custom property of that tray rather than a tray of its own (#95). So the
		// ring lands on ANALYTICS and the punch lands on the waitlist figure under
		// its rule, which is a sharper assertion than the tile's etch was.
		expect(punched?.classList.contains("hd-instr-sub")).toBe(true);
		const tile = punched?.closest(".hd-tile");
		expect(tile?.querySelector(".hd-etch")?.textContent).toBe("ANALYTICS");
		expect(tile?.querySelector(".hd-instr-custom .hd-etch")?.textContent).toBe(
			"WAITLIST",
		);
	});

	it("leaves the tiles alone away from a record", () => {
		const { container } = render(<HeroDemo />);

		seekTo(clockAt(MILESTONES[0].celAt) - 2);

		expect(container.querySelector(".hd-ping")).toBeNull();
		expect(container.querySelector(".hd-tile-punch")).toBeNull();
	});

	it("never flashes the whole bezel", () => {
		// a full-panel strobe is a photosensitivity concern, and reduced motion
		// would suppress it anyway — so the emphasis stays on the tile
		const { container } = render(<HeroDemo />);

		seekTo(clockAt(MILESTONES[0].celAt) + 0.4);

		const ping = container.querySelector(".hd-ping");
		expect(ping).not.toBeNull();
		expect(ping?.closest(".hd-bezel")).not.toBe(ping?.parentElement);
		expect(ping?.parentElement?.classList.contains("hd-tile")).toBe(true);
	});
});
