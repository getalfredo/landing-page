// @vitest-environment jsdom
//
// #85 guard: the page has one thing moving on its own. These tests hold the
// three surfaces that used to auto-advance — the wiring loops, the setup-tax
// flip strip and the intent switchboard — to a resting state that only a
// reader's click or keypress moves.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

describe("the setup-tax flip strip", () => {
	it("stays on the setup cost until a cap is clicked", () => {
		render(<DayOne />);
		expect(screen.getAllByText("AGAIN")).toHaveLength(5);
		expect(screen.getByText("5")).toBeDefined();

		vi.advanceTimersByTime(30_000);
		expect(screen.getAllByText("AGAIN")).toHaveLength(5);

		fireEvent.click(screen.getByRole("button", { name: "WITH ALFREDO" }));
		expect(screen.getAllByText("WIRED")).toHaveLength(5);
		expect(screen.getByText("0")).toBeDefined();
	});
});

describe("the intent switchboard", () => {
	it("stays on the selected view until the reader picks another", () => {
		render(<Showcase />);
		const health = screen.getByRole("tab", { name: /Health/ });
		expect(health.getAttribute("aria-selected")).toBe("true");

		vi.advanceTimersByTime(30_000);
		expect(health.getAttribute("aria-selected")).toBe("true");

		fireEvent.click(screen.getByRole("tab", { name: /Money/ }));
		expect(
			screen.getByRole("tab", { name: /Money/ }).getAttribute("aria-selected"),
		).toBe("true");
		expect(health.getAttribute("aria-selected")).toBe("false");
	});

	it("has no pause control, because nothing rotates", () => {
		render(<Showcase />);
		expect(screen.queryByRole("button", { name: /rotation/i })).toBeNull();
	});
});
