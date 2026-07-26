// @vitest-environment jsdom
//
// #92 guard. Two of this ticket's three pieces are invisible to jsdom, which
// has no layout: whether the comparison actually transposes, and whether the
// labels clear the content column, were both settled in a real browser. What
// this file holds is the wiring underneath them, which is where a later edit
// would quietly break the layout without breaking anything visible in review:
//
//   - Every axis-indexed cell carries the `--axis-row` it places itself from.
//     Drop that style prop and the transposed grid silently stacks all seven
//     capabilities onto one row; nothing throws and the desktop table looks
//     untouched.
//   - All 56 cells stay in the DOM whatever is picked (#39 §4 AEO). The
//     transpose leans on `display: contents` per row, and the obvious way to
//     simplify that is to stop rendering the unpicked competitors.
//   - The select and the button row are twins driving one state, so a reader
//     on a phone and a reader on a desktop are choosing the same thing.
//   - The next-section control offers the section *below* the reader, not the
//     one they are standing in. It shipped once offering the hero at scroll 0,
//     because the hero rests 67px down and the threshold was 60px.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Comparison } from "#/components/landing/comparison";
import { Minimap } from "#/components/landing/minimap";

const AXES = 7;
const COMPETITORS = 7;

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
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	cleanup();
});

describe("the comparison on a narrow viewport", () => {
	it("gives every axis-indexed cell the grid row it places itself from", () => {
		const { container } = render(<Comparison />);

		// The axis heads are one per capability, numbered from row 2 because
		// row 1 holds the two product names.
		const heads = [...container.querySelectorAll(".cmp-tbl-colhead")];
		expect(heads).toHaveLength(AXES);
		expect(heads.map((h) => h.getAttribute("style"))).toEqual(
			Array.from({ length: AXES }, (_, i) => `--axis-row: ${i + 2};`),
		);

		// And each product's answer to axis i sits on the same row as its head.
		for (const row of container.querySelectorAll(".cmp-tbl-row")) {
			const cells = [...row.querySelectorAll(".cmp-tbl-cell")];
			expect(cells).toHaveLength(AXES);
			expect(cells.map((c) => c.getAttribute("style"))).toEqual(
				Array.from({ length: AXES }, (_, i) => `--axis-row: ${i + 2};`),
			);
		}
	});

	it("keeps all 56 cells in the DOM whichever competitor is picked", () => {
		const { container } = render(<Comparison />);
		const count = () => container.querySelectorAll(".cmp-tbl-cell").length;
		expect(count()).toBe((COMPETITORS + 1) * AXES);

		fireEvent.change(screen.getByRole("combobox"), {
			target: { value: "Supabase" },
		});
		expect(count()).toBe((COMPETITORS + 1) * AXES);
		// exactly one competitor is on, the rest are hidden by class, not unmounted
		expect(container.querySelectorAll(".cmp-tbl-row-on")).toHaveLength(1);
		expect(container.querySelectorAll(".cmp-tbl-row-off")).toHaveLength(
			COMPETITORS - 1,
		);
	});

	it("drives one pick from either control", () => {
		const { container } = render(<Comparison />);
		const select = screen.getByRole("combobox") as HTMLSelectElement;
		const on = () =>
			container.querySelector(".cmp-tbl-row-on .cmp-tbl-rowhead")?.textContent;

		expect(on()).toBe("Coolify");
		expect(select.value).toBe("Coolify");

		// the select moves the table, and the tablist follows it
		fireEvent.change(select, { target: { value: "Vercel" } });
		expect(on()).toBe("Vercel");
		expect(
			screen.getByRole("tab", { name: "Vercel" }).getAttribute("aria-selected"),
		).toBe("true");

		// and the other way round
		fireEvent.click(screen.getByRole("tab", { name: "Grafana" }));
		expect(on()).toBe("Grafana");
		expect(select.value).toBe("Grafana");
	});

	it("labels the first column for whichever axis it is holding", () => {
		render(<Comparison />);
		// both twins ship; CSS picks one, so both must be present to pick from
		expect(screen.getByText("PRODUCT")).toBeTruthy();
		expect(screen.getByText("CAPABILITY")).toBeTruthy();
	});
});

// jsdom has no layout, so the sections' geometry is stated outright: the page
// scrolled such that the hero is the 67px-down resting position it has under
// the header at scroll 0, and everything else is below the fold.
let stubbed: HTMLElement[] = [];
function stubSections(tops: Record<string, number>) {
	for (const [id, top] of Object.entries(tops)) {
		const el = document.createElement("div");
		el.id = id;
		el.getBoundingClientRect = () =>
			({ top, bottom: top + 900, height: 900 }) as DOMRect;
		document.body.appendChild(el);
		stubbed.push(el);
	}
}

// The rail's nine nodes carry the same "Jump to section .." names as the
// control, so it is read by class rather than by role.
const control = () =>
	document.querySelector(".lp-next") as HTMLButtonElement | null;

describe("the next-section control", () => {
	beforeEach(() => {
		vi.stubGlobal("scrollTo", vi.fn());
	});

	afterEach(() => {
		for (const el of stubbed) el.remove();
		stubbed = [];
	});

	it("offers the section below the reader, not the one they are in", () => {
		stubSections({
			"wp-hero": 67,
			"wp-deploy": 1506,
			"wp-hq": 3318,
			"wp-compare": 4540,
			"wp-founder": 5909,
			"wp-payoff": 6708,
			"wp-questions": 7320,
			"wp-terms": 8488,
			"wp-get-in": 10211,
		});
		render(<Minimap />);

		const btn = control() as HTMLButtonElement;
		expect(btn.getAttribute("aria-label")).toBe("Jump to section 01 DEPLOY");
		expect(btn.textContent).toContain("DEPLOY");
		expect(btn.textContent).toContain("↓");

		fireEvent.click(btn);
		// 1506 above the viewport top, less the 40px landing offset
		expect(window.scrollTo).toHaveBeenCalledWith(
			expect.objectContaining({ top: 1466 }),
		);
	});

	it("turns into a back-to-top once no section is left below", () => {
		stubSections({
			"wp-hero": -9000,
			"wp-deploy": -8000,
			"wp-hq": -7000,
			"wp-compare": -6000,
			"wp-founder": -5000,
			"wp-payoff": -4000,
			"wp-questions": -3000,
			"wp-terms": -2000,
			"wp-get-in": -40,
		});
		render(<Minimap />);

		const btn = control() as HTMLButtonElement;
		expect(btn.getAttribute("aria-label")).toBe("Back to the top of the page");
		expect(btn.textContent).toContain("TOP");
		expect(btn.textContent).toContain("↑");

		fireEvent.click(btn);
		expect(window.scrollTo).toHaveBeenCalledWith(
			expect.objectContaining({ top: 0 }),
		);
	});
});
