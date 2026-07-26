// @vitest-environment jsdom
//
// #90 guard: the founder note is the page's credibility asset, and what it
// asserts is checkable. Its signature used to be plain text in a <p>, so the
// name pointed at nobody — the failure this file exists to catch is a return to
// that: a signature with no destinations, or an avatar whose file is not in
// public/ (a broken src is silent in the browser and invisible in review).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FounderNote } from "#/components/landing/founder-note";

afterEach(cleanup);

describe("the founder note", () => {
	it("signs with two real destinations", () => {
		render(<FounderNote />);
		// The first link's text is a label rather than its domain now; what
		// this guard is about is where it goes, not what it reads.
		expect(screen.getByRole("link", { name: "Website" })).toHaveProperty(
			"href",
			"https://alperortac.com/",
		);
		expect(screen.getByRole("link", { name: "@alperortac" })).toHaveProperty(
			"href",
			"https://x.com/alperortac",
		);
	});

	it("shows a face whose file is actually in public/", () => {
		render(<FounderNote />);
		const img = screen.getByRole("img", { name: "Alper Ortac" });
		const src = img.getAttribute("src") as string;
		expect(src).toBe("/alper-avatar.webp");
		const onDisk = join(import.meta.dirname, "../../../public", src);
		expect(existsSync(onDisk), onDisk).toBe(true);
	});

	it("keeps the one sanctioned voice-rule exception verbatim", () => {
		const { container } = render(<FounderNote />);
		// The sentence opens on an accented <span> and so no longer sits in one
		// text node; read the rendered text instead of querying for a node.
		const text = (container.textContent ?? "").replace(/\s+/g, " ");
		expect(text).toContain("Alfredo is me refusing to do that ever again.");
	});
});
