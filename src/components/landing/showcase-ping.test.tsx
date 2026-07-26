// @vitest-environment jsdom
//
// #94 guard: the Money panel's foot counter. #94 kept every auto-advancing
// surface on the page, and isolating this one to judge it exposed a defect the
// motion itself hid. The counter padded a raw second count, so it read
// PINGED YOU 00:60 AGO after a minute on screen, then 00:99, then 00:120.
//
// This is invisible in review and almost invisible in the browser: the first
// wrong frame is 46 seconds after the Money panel mounts, which is longer than
// anyone spends checking a change. So the minute boundary and the cap are held
// here instead.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MoneyPanel } from "#/components/landing/showcase-intents";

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
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
	cleanup();
	vi.unstubAllGlobals();
});

function ping(): string {
	return screen.getByText(/^PINGED YOU/).textContent ?? "";
}

/** Advance the panel's 1s interval by `seconds`. */
function tick(seconds: number) {
	act(() => {
		vi.advanceTimersByTime(seconds * 1000);
	});
}

describe("the Money panel ping counter", () => {
	it("starts at 00:14, the reading the panel ships with", () => {
		render(<MoneyPanel />);
		expect(ping()).toBe("PINGED YOU 00:14 AGO");
	});

	it("rolls the minute instead of counting past 00:59", () => {
		render(<MoneyPanel />);
		tick(45);
		expect(ping()).toBe("PINGED YOU 00:59 AGO");
		// The bug: one more second used to read 00:60.
		tick(1);
		expect(ping()).toBe("PINGED YOU 01:00 AGO");
		tick(60);
		expect(ping()).toBe("PINGED YOU 02:00 AGO");
	});

	it("stops at 59:59 rather than growing a sixth digit", () => {
		render(<MoneyPanel />);
		tick(3600);
		expect(ping()).toBe("PINGED YOU 59:59 AGO");
		tick(600);
		expect(ping()).toBe("PINGED YOU 59:59 AGO");
	});

	it("holds its reading still when the reader prefers reduced motion", () => {
		vi.stubGlobal(
			"matchMedia",
			vi.fn().mockImplementation((query: string) => ({
				matches: true,
				media: query,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
		render(<MoneyPanel />);
		tick(300);
		expect(ping()).toBe("PINGED YOU 00:14 AGO");
	});
});
