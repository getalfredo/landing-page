// PROTOTYPE — throwaway (wayfinder #99). Three answers to "where should the
// porter row go between 641px and 941px", switchable on the real page with
// ?porter=spine|compact|fans (dev builds only). No param mounts the page
// unchanged, so the broken baseline is one keypress away.
//
// The question: `.glp-porter-row` measures 942px from 641px up, because the
// two porter columns lay out side by side at 561px and 381px. It is centered,
// so across a 300px band of widths it hangs off both edges of the viewport and
// nothing scrolls to reveal either end. Every tablet and every phone held
// sideways sees a clipped diagram.
//
// What the takes are, and what each one trades:
//
//   spine    the phone form promoted. The two porters stack into a vertical
//            spine and the horizontal bus goes, exactly as below 640px, but
//            the tray nodes keep their desktop size because a stacked fan of
//            three is 517px and the band has at least 545px. Trades the pair:
//            two servers no longer read as two servers side by side.
//   compact  the porters stay side by side across the whole band and the tray
//            nodes take the phone form instead (TRAY over its integration
//            name, smaller type). Trades node size. A horizontal tray node
//            cannot fit here at any type size: five of them plus the column
//            padding needs 91px each at 641px, and the word TRAY plus an
//            integration name does not set that short.
//   fans     the porters stay side by side at full node size, and each
//            porter's tray fan turns 90 degrees to hang under it as a
//            vertical list. Trades the fan direction: the trays stop reading
//            as siblings on one bus and start reading as a list.
//
// All three fit at 641px with no horizontal scroll. Nothing here changes the
// desktop, and nothing here changes what any node says. Remove with
// porter-band.css.
import { useEffect, useState } from "react";
import "#/components/prototype/porter-band.css";

export type PorterVariant = "spine" | "compact" | "fans";

const ORDER: (PorterVariant | null)[] = [null, "spine", "compact", "fans"];
const NAMES: Record<PorterVariant, string> = {
	spine: "Porters stacked",
	compact: "Small tray nodes",
	fans: "Trays hang vertically",
};

// The class the root carries for each take. Every rule behind it is scoped to
// 641px..940px, so no take touches the phone form or the desktop.
export function porterClass(variant: PorterVariant | null): string {
	return variant === null ? "" : ` pb-${variant}`;
}

export function usePorterPass(): [
	PorterVariant | null,
	(v: PorterVariant | null) => void,
	boolean,
] {
	const [variant, setVariant] = useState<PorterVariant | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("porter");
		if (v === "spine" || v === "compact" || v === "fans") {
			setVariant(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: PorterVariant | null) => {
		setVariant(v);
		const q = new URLSearchParams(window.location.search);
		q.set("porter", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [variant, update, active];
}

export function PorterSwitcher({
	current,
	onChange,
}: {
	current: PorterVariant | null;
	onChange: (v: PorterVariant | null) => void;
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
		<div className="pb-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous porter take"
			>
				←
			</button>
			<span>
				{current === null
					? "PORTER: LIVE — 942px, clipped"
					: `PORTER ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next porter take"
			>
				→
			</button>
		</div>
	);
}
