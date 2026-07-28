// PROTOTYPE — throwaway (wayfinder #103). Three takes on the collision between
// the deploy sheet and the five-instrument row #101 settled, switchable on the
// real page with ?sheet=lift|reserve|rail (dev builds only). No param mounts
// the row with the sheet exactly as it ships, which is the "accept it"
// direction and the baseline every take is judged against.
//
// The question (#103): the sheet is 316px of a 980px glass at 1440 and it is
// bottom-anchored, so it covers the right third of the instrument row for
// about 3.6s at the head of every chapter. On a phone the sheet is a bottom
// sheet at 78% height, so it covers the row completely. What gives: the sheet,
// the tray order, or the row?
//
// Every take mounts the same instruments (#101's `trays`, imported rather than
// re-drawn) so the only variable is where the row sits and where the sheet
// stops. The timeline is frozen (#95): nothing here reads or moves a beat.
//
// Remove with sheet-clearance.css and the `glassClass` seam in hero-demo.tsx,
// hero.tsx and routes/index.tsx.
import { useEffect, useRef, useState } from "react";
import type { World } from "#/components/landing/hero-demo";
import { HqInstruments } from "#/components/prototype/hq-instruments";
import "#/components/prototype/sheet-clearance.css";

export type SheetTake = "lift" | "reserve" | "rail";

const ORDER: (SheetTake | null)[] = [null, "lift", "reserve", "rail"];
const NAMES: Record<SheetTake, string> = {
	lift: "A · the sheet stops above the row",
	reserve: "B · the row keeps out of the sheet's zone, always",
	rail: "C · the instruments move to a rail beside the sheet",
};

export const sheetClass = (take: SheetTake) => `hds hds-${take}`;

/* ------------------------------------------------------------- the row --- */

// Where the row stands is what take A has to clear and take B has to keep out
// of, and it is not a constant: the row is 106px at 1440 and 185px at 390, and
// it sits at the glass floor in one take and under the project cards in
// another. So the row measures itself and publishes its top and bottom edge on
// the glass, where the sheet's own rules read them.
export function SheetRow({ w }: { w: World }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = ref.current;
		const glass = el?.closest(".hd-full") as HTMLElement | null;
		if (!el || !glass) return;
		const publish = () => {
			const box = el.getBoundingClientRect();
			const g = glass.getBoundingClientRect();
			glass.style.setProperty("--hds-rowh", `${Math.round(box.height)}px`);
			glass.style.setProperty(
				"--hds-rowtop",
				`${Math.round(box.top - g.top)}px`,
			);
			glass.style.setProperty(
				"--hds-rowbot",
				`${Math.round(box.bottom - g.top)}px`,
			);
		};
		publish();
		// the row also moves without changing size: on a phone the project cards
		// wrap to a second and third line as the cast arrives, and the row that
		// takes B and C put under them travels ~90px down the glass over the
		// loop. Observing the row alone reads a t=0 position that is wrong for
		// most of it.
		const ro = new ResizeObserver(publish);
		ro.observe(el);
		ro.observe(glass);
		const toprow = glass.querySelector(".hd-toprow");
		if (toprow) ro.observe(toprow);
		return () => ro.disconnect();
	}, []);

	return (
		<div className="hds-row" ref={ref}>
			<HqInstruments w={w} variant="trays" />
		</div>
	);
}

/* ---------------------------------------------------------- switcher --- */

// `active` stays true once ?sheet= has been seen, so cycling to the baseline
// keeps the bar on screen — the baseline is the comparison, so reaching it
// must not strand the reader in the URL bar.
export function useSheetPass(): [
	SheetTake | null,
	(v: SheetTake | null) => void,
	boolean,
] {
	const [take, setTake] = useState<SheetTake | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("sheet");
		if (v === "lift" || v === "reserve" || v === "rail") {
			setTake(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: SheetTake | null) => {
		setTake(v);
		const q = new URLSearchParams(window.location.search);
		q.set("sheet", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [take, update, active];
}

export function SheetSwitcher({
	current,
	onChange,
}: {
	current: SheetTake | null;
	onChange: (v: SheetTake | null) => void;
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
		<div className="hqi-switcher">
			<button
				type="button"
				onClick={() => cycle(-1)}
				aria-label="Previous sheet take"
			>
				←
			</button>
			<span>
				{current === null
					? "SHEET: LIVE — the row as #101 left it, sheet unchanged"
					: `SHEET ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next sheet take"
			>
				→
			</button>
		</div>
	);
}
