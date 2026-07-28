// PROTOTYPE — throwaway (wayfinder #105, the console bezel below 940px).
// ?bezel=stack|swipe|card on the real page (dev builds only) puts one of three
// narrow-width shapes on the showcase panel. No flag renders HEAD.
//
// The three takes map onto the four directions #105 listed:
//   stack — reflow in place, nothing removed. The stat strip becomes a 2x2
//           grid of label-over-value cells, every head and row splits onto its
//           own lines, and the panel grows taller instead of clipping.
//           (#105 direction B.)
//   swipe — the readout keeps its desktop geometry and pans sideways behind a
//           drawn affordance: an edge fade, a console rail, and an etch.
//           Nothing reflows and nothing is lost. (#105 direction C.)
//   card  — a phone-native panel. The four-cell strip is dropped for one lead
//           metric over a label/value list, the tick strips fill their width
//           instead of truncating, and every row is two lines.
//           (#105 directions A and D: A's "drop the stat row" is the strip
//           going, D's "different phone panel" is what replaces it.)
//
// Every take is CSS only, so the seam in showcase.tsx is one class name on
// .wsi-bezel. Remove with bezel-pass.css and that class.
import { useEffect, useState } from "react";
import "#/components/prototype/bezel-pass.css";

export type BezelTake = "stack" | "swipe" | "card";

const ORDER: (BezelTake | null)[] = [null, "stack", "swipe", "card"];
const NAMES: Record<BezelTake, string> = {
	stack: "Stack",
	swipe: "Swipe",
	card: "Card",
};

export function useBezelPass(): [
	BezelTake | null,
	(v: BezelTake | null) => void,
] {
	const [take, setTake] = useState<BezelTake | null>(null);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const q = new URLSearchParams(window.location.search);
		const v = q.get("bezel");
		if (v === "stack" || v === "swipe" || v === "card") setTake(v);
	}, []);

	const update = (v: BezelTake | null) => {
		setTake(v);
		const q = new URLSearchParams(window.location.search);
		if (v === null) q.delete("bezel");
		else q.set("bezel", v);
		const qs = q.toString();
		window.history.replaceState(
			null,
			"",
			qs ? `?${qs}` : window.location.pathname,
		);
	};

	return [take, update];
}

export function bezelClass(take: BezelTake | null) {
	return take === null ? "" : ` bzp bzp-${take}`;
}

export function BezelSwitcher({
	current,
	onChange,
}: {
	current: BezelTake | null;
	onChange: (v: BezelTake | null) => void;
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
			if (e.key !== "[" && e.key !== "]") return;
			const i = ORDER.indexOf(current);
			const next =
				e.key === "]"
					? ORDER[(i + 1) % ORDER.length]
					: ORDER[(i - 1 + ORDER.length) % ORDER.length];
			onChange(next);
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
		<div className="bzp-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous bezel take"
			>
				←
			</button>
			<span>{current === null ? "HEAD" : NAMES[current]}</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next bezel take"
			>
				→
			</button>
		</div>
	);
}
