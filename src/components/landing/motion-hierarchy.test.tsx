// @vitest-environment jsdom
//
// #85 guard: the three surfaces #85 stopped, held at rest.
//
// This file used to open by claiming the page has one thing moving on its own.
// That was #85's rule, and #94 deleted it: the dev looked at all twelve
// auto-advancing surfaces in isolation and kept every one, so no page-wide
// rule replaces it and a future animation gets judged on the page as it
// stands. What survives is what #85 removed, which is what these tests hold.
// The wiring loops rest on their posters and the intent switchboard waits to
// be clicked, both by click rather than by rule. A deleted `setInterval` is
// invisible to later review, which is why they need a test at all.
//
// The setup-tax ledger is no longer one of them. #98 reversed #85 for that
// surface by the dev's decision, so its auto-switch is held here as the
// behaviour it now is rather than as the absence it was: it flips on its own,
// a manual pick buys a full cycle, and reduced motion still pins it. The
// wiring loops and the intent switchboard are unchanged by that reversal, and
// this file is what would catch it if they drifted.
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DayOne } from "#/components/landing/day-one";
import { Showcase } from "#/components/landing/showcase";

// jsdom ships neither matchMedia nor media playback.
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
	vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
		this: HTMLMediaElement,
	) {
		Object.defineProperty(this, "paused", { value: false, configurable: true });
		this.dispatchEvent(new Event("play"));
		return Promise.resolve();
	});
	vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
		this: HTMLMediaElement,
	) {
		Object.defineProperty(this, "paused", { value: true, configurable: true });
		this.dispatchEvent(new Event("pause"));
	});
	vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	cleanup();
});

describe("the wiring loop", () => {
	it("rests on its poster until the reader presses play", () => {
		render(<DayOne />);
		const video = document.querySelector("video");
		expect(video).not.toBeNull();
		expect(video?.autoplay).toBe(false);
		expect(video?.getAttribute("poster")).toBe(
			"/generated/wiring-patchbay-poster.jpg",
		);
		expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();

		const play = screen.getByRole("button", { name: /^Play:/ });
		fireEvent.click(play);
		expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
		expect(screen.getByRole("button", { name: /^Pause:/ })).toBeDefined();
	});
});

describe("the setup-tax ledger", () => {
	it("opens on the setup cost and flips itself every 3s (#98)", () => {
		render(<DayOne />);
		expect(screen.getAllByText("AGAIN")).toHaveLength(5);
		expect(screen.getByText("5")).toBeDefined();

		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(screen.getAllByText("WIRED")).toHaveLength(5);
		expect(screen.getByText("0")).toBeDefined();

		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(screen.getAllByText("AGAIN")).toHaveLength(5);
	});

	it("gives a manual pick a full cycle before the next auto-switch", () => {
		render(<DayOne />);

		// 2s into the current cycle, the reader picks the wired side.
		act(() => {
			vi.advanceTimersByTime(2000);
		});
		fireEvent.click(screen.getByRole("button", { name: "WITH ALFREDO" }));
		expect(screen.getAllByText("WIRED")).toHaveLength(5);

		// The old cycle's remaining 1s must not flip it back out from under them.
		act(() => {
			vi.advanceTimersByTime(1500);
		});
		expect(screen.getAllByText("WIRED")).toHaveLength(5);

		// A full 3s from the pick does.
		act(() => {
			vi.advanceTimersByTime(1600);
		});
		expect(screen.getAllByText("AGAIN")).toHaveLength(5);
	});

	it("pins to the payoff state and runs no fill under reduced motion", () => {
		vi.stubGlobal(
			"matchMedia",
			vi.fn().mockImplementation((query: string) => ({
				matches: query.includes("prefers-reduced-motion"),
				media: query,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
			})),
		);
		const { container } = render(<DayOne />);

		expect(screen.getAllByText("WIRED")).toHaveLength(5);
		expect(container.querySelector(".ldg-cap-fill")).toBeNull();

		act(() => {
			vi.advanceTimersByTime(30_000);
		});
		expect(screen.getAllByText("WIRED")).toHaveLength(5);
	});
});

describe("the intent switchboard", () => {
	it("stays on the selected view until the reader picks another", () => {
		render(<Showcase />);
		const health = screen.getByRole("tab", { name: /Health/ });
		expect(health.getAttribute("aria-selected")).toBe("true");

		vi.advanceTimersByTime(30_000);
		expect(health.getAttribute("aria-selected")).toBe("true");

		fireEvent.click(screen.getByRole("tab", { name: /Revenue/ }));
		expect(
			screen
				.getByRole("tab", { name: /Revenue/ })
				.getAttribute("aria-selected"),
		).toBe("true");
		expect(health.getAttribute("aria-selected")).toBe("false");
	});

	it("has no pause control, because nothing rotates", () => {
		render(<Showcase />);
		expect(screen.queryByRole("button", { name: /rotation/i })).toBeNull();
	});
});
