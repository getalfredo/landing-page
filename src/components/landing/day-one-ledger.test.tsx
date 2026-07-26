// @vitest-environment jsdom
//
// #89 guard: Day one states the five setup jobs once. #88 found that the
// duplication — prose bullets above, a strip of the same five below — was the
// problem, and that arranging it side by side only rehouses it. The shape that
// won deletes it: each prose bullet is the left cell of its instrument's row.
// A later edit could reintroduce the bullet list without touching anything
// that fails, so the structure is held here.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DayOne } from "#/components/landing/day-one";

const INSTRUMENTS = [
	["EMAIL", "waitlist confirmations"],
	["AUTH", "sign-ups"],
	["DATABASE", "for Auth"],
	["ANALYTICS", "visitor stats"],
	["PAYMENTS", "to get paid"],
];

// jsdom ships no matchMedia. Timers are faked so the ledger's 3s auto-switch
// (#98) cannot fire mid-assertion — these tests are about structure, and the
// flip itself is held in motion-hierarchy.test.tsx.
beforeEach(() => {
	vi.stubGlobal(
		"matchMedia",
		vi.fn().mockImplementation((query: string) => ({
			matches: false,
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
	vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	cleanup();
});

describe("the setup-tax ledger", () => {
	it("carries each prose reason in the row of its own instrument", () => {
		const { container } = render(<DayOne />);
		const rows = container.querySelectorAll(".ldg-row");
		expect(rows).toHaveLength(INSTRUMENTS.length);

		INSTRUMENTS.forEach(([name, reason], i) => {
			const row = within(rows[i] as HTMLElement);
			expect(row.getByText(name)).toBeDefined();
			expect(row.getByText(new RegExp(reason))).toBeDefined();
		});
	});

	it("states the five jobs once, with no bullet list beside the rows", () => {
		const { container } = render(<DayOne />);
		expect(container.querySelector(".lp-body-list")).toBeNull();
		expect(screen.getAllByText(/waitlist confirmations/)).toHaveLength(1);
	});

	it("leads the panel with SETUPS DUE, ahead of the rows it counts", () => {
		const { container } = render(<DayOne />);
		const due = container.querySelector(".ldg-due");
		const rows = container.querySelector(".ldg-rows");
		if (!due || !rows) throw new Error("ledger head or rows missing");
		expect(
			due.compareDocumentPosition(rows) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});
});
