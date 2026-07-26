// PROTOTYPE — throwaway (wayfinder #97). Three answers to "does anything
// belong in the 280px between sections", switchable on the real page with
// ?gap=rail|chassis|tight (dev builds only). No param mounts the page
// unchanged, so the empty baseline is one keypress away.
//
// The question: #87 made every section boundary one token, so the nine of them
// are now 280px of flat background on the desktop and 160px on a phone, 2,520px
// of the 11,643px page. #96 ruled the page is not too long, which takes the
// pressure off, and leaves the boundaries as a surface rather than a cost.
//
// What the takes are, and why these three:
//
//   rail     a hairline down the center line, joining each block to the next.
//            The page is centered and the map keeps two deliberate breaks in
//            that axis, so drawing the axis is the cheapest way to make the
//            emptiness read as structure.
//   chassis  two hairlines at the widest panel's edges, running the full gap
//            so the sections read as panels bolted to uprights that show
//            between them.
//   tight    nothing drawn, the token down to 200/120. This is the ticket's
//            own third answer, "leave them empty and make them smaller", and
//            it is the only take that changes the page's height.
//
// Three constraints from the ticket, and how the takes meet them. Nothing
// moves, so nothing competes with the CTA pulse. Nothing carries copy, so
// nothing restates the argument. All three are one token deep, so 160px on a
// phone costs no extra rule.
//
// Remove with section-gap.css.
import { useEffect, useState } from "react";
import "#/components/prototype/section-gap.css";

export type GapVariant = "rail" | "chassis" | "tight";

const ORDER: (GapVariant | null)[] = [null, "rail", "chassis", "tight"];
const NAMES: Record<GapVariant, string> = {
	rail: "Center spine",
	chassis: "Two uprights",
	tight: "Empty, 200px",
};

// The class the root carries for each take. `gp` alone is the shared
// position: relative the pseudo-elements need.
export function gapClass(variant: GapVariant | null): string {
	return variant === null ? "" : ` gp gp-${variant}`;
}

export function useGapPass(): [
	GapVariant | null,
	(v: GapVariant | null) => void,
	boolean,
] {
	const [variant, setVariant] = useState<GapVariant | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("gap");
		if (v === "rail" || v === "chassis" || v === "tight") {
			setVariant(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: GapVariant | null) => {
		setVariant(v);
		const q = new URLSearchParams(window.location.search);
		q.set("gap", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [variant, update, active];
}

export function GapSwitcher({
	current,
	onChange,
}: {
	current: GapVariant | null;
	onChange: (v: GapVariant | null) => void;
}) {
	useEffect(() => {
		if (import.meta.env.PROD) return;
		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement | null;
			if (
				t &&
				(t.tagName === "INPUT" ||
					t.tagName === "TEXTAREA" ||
					t.isContentEditable)
			)
				return;
			if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
			const i = ORDER.indexOf(current);
			onChange(
				e.key === "ArrowRight"
					? ORDER[(i + 1) % ORDER.length]
					: ORDER[(i - 1 + ORDER.length) % ORDER.length],
			);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [current, onChange]);

	if (import.meta.env.PROD) return null;

	const cycle = (dir: 1 | -1) => {
		const i = ORDER.indexOf(current);
		onChange(ORDER[(i + dir + ORDER.length) % ORDER.length]);
	};

	return (
		<div className="gp-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous boundary take"
			>
				←
			</button>
			<span>
				{current === null
					? "GAP: LIVE — 280px empty"
					: `GAP ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next boundary take"
			>
				→
			</button>
		</div>
	);
}
