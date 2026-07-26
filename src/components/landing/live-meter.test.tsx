// @vitest-environment jsdom
//
// #91 guard: the LIVE meter is the page's honesty instrument, so the failure
// this file exists to catch is the one it used to ship with. When /api/live
// failed, the strip filled in with STUB_COUNT = 12 and a 41-day uptime, so a
// page whose database was unreachable told the reader that 12 people had
// joined. A stub is one line to reintroduce and invisible in review, because
// the strip looks perfectly healthy either way. The rule these cases hold is
// that a reading with no measurement behind it dashes, per cell.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Footer } from "#/components/landing/footer";

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

function serve(payload: unknown) {
	vi.stubGlobal(
		"fetch",
		vi.fn(() => Promise.resolve(Response.json(payload))),
	);
}

function meterText(): string {
	return screen.getByLabelText("Live page telemetry").textContent ?? "";
}

describe("the LIVE meter", () => {
	it("reads the real telemetry, including a waitlist of 0", async () => {
		serve({
			uptimeSeconds: 3 * 86400 + 8 * 3600 + 30 * 60 + 5,
			waitlistCount: 0,
			// 21h40m: the commit age is the reading #91 added.
			lastCommitAgeSeconds: 78_000,
		});
		render(<Footer />);

		expect(await screen.findByText("21H AGO")).toBeTruthy();
		expect(screen.getByText("0")).toBeTruthy();
		// The seconds tick forward on a local interval, so only the shape and the
		// leading fields are stable within a test.
		expect(screen.getByText(/^\d+D \d{2}:\d{2}:\d{2}$/).textContent).toMatch(
			/^3D 08:30:/,
		);
	});

	it("dashes every cell when the fetch fails, inventing nothing", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => Promise.reject(new Error("offline"))),
		);
		render(<Footer />);
		await Promise.resolve();

		// Not "no fabricated 12" but no digit at all: the labels and the LIVE cap
		// carry none, so any digit here is a number nobody measured.
		expect(meterText()).not.toMatch(/[0-9]/);
		expect(screen.getByText("--D --:--:--")).toBeTruthy();
		expect(screen.getAllByText("--")).toHaveLength(2);
	});

	it("dashes only the cells that are missing", async () => {
		// The live shape of a deploy with no DATABASE_URL: the host still knows
		// its uptime and GitHub still answers, so one cell degrades and the other
		// two keep reading.
		serve({
			uptimeSeconds: 900,
			waitlistCount: null,
			lastCommitAgeSeconds: 120,
		});
		render(<Footer />);

		expect(await screen.findByText("2M AGO")).toBeTruthy();
		expect(screen.getByText("--")).toBeTruthy();
		expect(screen.queryByText("--D --:--:--")).toBeNull();
	});

	it("marks a dashed reading as unlit rather than styling it as a value", async () => {
		serve({
			uptimeSeconds: null,
			waitlistCount: 3,
			lastCommitAgeSeconds: null,
		});
		render(<Footer />);

		expect(await screen.findByText("3")).toBeTruthy();
		expect(screen.getByText("3").className).not.toContain("lp-meter-nosignal");
		for (const dead of ["--D --:--:--", "--"]) {
			expect(screen.getByText(dead).className).toContain("lp-meter-nosignal");
		}
	});

	it("no longer claims SERVED FROM ONE VPS, which was never telemetry", () => {
		serve({ uptimeSeconds: 1, waitlistCount: 1, lastCommitAgeSeconds: 1 });
		render(<Footer />);

		expect(meterText()).not.toContain("ONE VPS");
	});
});
