// @vitest-environment jsdom
//
// The #91 guard for the hero fill grid: a lit cell is a person, so the grid
// must not invent one. With no measurement behind it, every cell stays unlit.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WaitlistCells } from "#/components/landing/waitlist-cells";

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

function litCells(): number {
	return document.querySelectorAll(".lp-cell-lit").length;
}

describe("the waitlist fill grid", () => {
	it("lights one cell per signup out of 100", async () => {
		serve({ waitlistCount: 33 });
		render(<WaitlistCells />);

		await screen.findByLabelText("33 of 100 spots claimed");
		// The same reading rides the hover tooltip.
		expect(screen.getByTitle("33 of 100 spots claimed")).toBeTruthy();
		expect(document.querySelectorAll(".lp-cell")).toHaveLength(100);
		expect(litCells()).toBe(33);
	});

	it("caps at 100 when the count runs past capacity", async () => {
		serve({ waitlistCount: 250 });
		render(<WaitlistCells />);

		await screen.findByLabelText("100 of 100 spots claimed");
		expect(litCells()).toBe(100);
	});

	it("lights nothing when the fetch fails, inventing nobody", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => Promise.reject(new Error("offline"))),
		);
		render(<WaitlistCells />);
		await Promise.resolve();

		expect(screen.getByLabelText("No reading")).toBeTruthy();
		expect(litCells()).toBe(0);
	});
});
