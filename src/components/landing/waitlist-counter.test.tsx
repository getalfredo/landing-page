// @vitest-environment jsdom
//
// #91 guard, carried over from the retired LIVE meter: the failure this file
// exists to catch is a fabricated reading. When /api/live failed, the old
// strip filled in with STUB_COUNT = 12, so a page whose database was
// unreachable told the reader that 12 people had joined. A stub is one line
// to reintroduce and invisible in review. The rule these cases hold is that a
// count with no measurement behind it dashes.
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

function counterText(): string {
	return screen.getByText(/WAITLIST/).textContent ?? "";
}

describe("the waitlist counter", () => {
	it("reads the real count, including a waitlist of 0", async () => {
		serve({ waitlistCount: 0 });
		render(<Footer />);

		expect(await screen.findByText("0")).toBeTruthy();
		expect(counterText()).toContain("WAITLIST");
		expect(counterText()).toContain("ABOARD");
	});

	it("dashes when the fetch fails, inventing nothing", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => Promise.reject(new Error("offline"))),
		);
		render(<Footer />);
		await Promise.resolve();

		// Not "no fabricated 12" but no digit at all: any digit here is a number
		// nobody measured.
		expect(counterText()).not.toMatch(/[0-9]/);
		expect(screen.getByText("--")).toBeTruthy();
	});

	it("marks a dashed reading as unlit rather than styling it as a value", async () => {
		serve({ waitlistCount: null });
		render(<Footer />);
		await Promise.resolve();

		expect(screen.getByText("--").className).toContain("lp-waitlist-nosignal");
	});

	it("lights a real count as a value, not as unlit ink", async () => {
		serve({ waitlistCount: 3 });
		render(<Footer />);

		const value = await screen.findByText("3");
		expect(value.className).toContain("lp-waitlist-count");
		expect(value.className).not.toContain("lp-waitlist-nosignal");
	});
});
