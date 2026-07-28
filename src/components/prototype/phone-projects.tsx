// PROTOTYPE — throwaway (wayfinder #103, round 2). Three takes on the project
// row below 640px, switchable with ?proj=stubs|names|focus (dev builds only).
// The rail take won round 1, so ?proj= mounts the rail glass unless ?sheet=
// says otherwise, and every take is judged inside it.
//
// The question: on a phone the row wraps. Four project cards plus the add-new
// control need three lines at 390 and at 360, so the row grows from 76px to
// 159px and then to 219px as the cast arrives. It pushes everything under it
// down the glass twice per loop. The dev's rule is that the row stays one
// line.
//
// The arithmetic that shapes all three takes: the glass is 292px wide at a
// 390px viewport, so the row has 260px. Five slots at 8px gaps leave 52px
// each. A full name does not set in 52px — `landing-page` alone needs about
// 72px at the shipped 11px — so every take drops something, and the takes are
// three answers to what.
//
// One markup, three shapes. Each card carries the name, a four-letter stub,
// the integration chips and the state etch, and the take's CSS decides what
// shows below 640px. Above 640px every take renders the shipped row, so the
// desktop is out of scope here and cannot regress.
//
// Remove with phone-projects.css and the `cards` seam in hero-demo.tsx,
// hero.tsx and routes/index.tsx.
import { useEffect, useRef, useState } from "react";
import { __story, type World } from "#/components/landing/hero-demo";
import "#/components/prototype/phone-projects.css";

const { INTEGRATIONS, STATUS_SQ } = __story;

export type ProjTake = "stubs" | "scroll" | "focus";

const ORDER: (ProjTake | null)[] = [null, "stubs", "scroll", "focus"];
const NAMES: Record<ProjTake, string> = {
	stubs: "A · four-letter stubs, every project keeps a slot",
	scroll: "B · full cards, the row scrolls and follows the story",
	focus: "C · the story's project keeps its card, the rest are stubs",
};

// A fourth take was built and dropped: names kept, chips and the add-new
// control dropped. It holds one line, but the card is 59px wide at 390 and
// 52px at 360, so every name truncates to three characters and an ellipsis
// (`lan… shi… cro… sn…`). That is a worse stub than take A's stub, so it is
// reported rather than offered.

// The stub is the first four characters. It is a rule rather than a table, so
// a fifth project would not need a decision, and it keeps `shipnote` and
// `snapkit` apart, which two letters would not.
const stubOf = (name: string) => name.slice(0, 4).toUpperCase();

const STATE_ETCH: Record<string, string> = {
	prov: "WIRING…",
	down: "DOWN",
	off: "RETIRED",
};

export function PhoneProjects({
	w,
	focus,
	take,
}: {
	w: World;
	focus: string | null;
	take: ProjTake;
}) {
	const rowRef = useRef<HTMLDivElement>(null);

	// take B only: the row is longer than the glass, so the card the spotlight
	// is talking about is brought into view. Without this the reader is told
	// about a project that is off the right edge for most of the loop.
	useEffect(() => {
		if (take !== "scroll" || !focus) return;
		const row = rowRef.current;
		const card = row?.querySelector<HTMLElement>(".php-focused");
		if (!row || !card) return;
		row.scrollTo({
			left: Math.max(
				0,
				card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2,
			),
			behavior: "smooth",
		});
	}, [focus, take]);

	return (
		<div
			className={`hd-toprow php php-${take}${focus ? "" : " php-nofocus"}`}
			ref={rowRef}
		>
			{w.projects.map((p) => (
				<div
					className={`hd-proj hd-proj-${p.status}${
						p.name === focus ? " hd-proj-focus php-focused" : ""
					}`}
					key={p.name}
				>
					{p.ripple && (
						<span
							className={`hd-ripple hd-ripple-${p.ripple.color}`}
							key={p.ripple.key}
						/>
					)}
					<span className="hd-proj-head">
						<span className={`lp-sq ${STATUS_SQ[p.status]}`} />
						<span className="hd-proj-name">{p.name}</span>
						<span className="php-stub">{stubOf(p.name)}</span>
					</span>
					<span className="hd-proj-chips">
						{p.picks.map((pk, i) => (
							<span
								className={`hd-chip${i < p.lit ? " hd-chip-lit" : ""}`}
								key={INTEGRATIONS[pk].id}
							>
								{INTEGRATIONS[pk].chip}
							</span>
						))}
					</span>
					<span className="hd-proj-state hd-etch">
						{STATE_ETCH[p.status] ?? "LIVE"}
					</span>
				</div>
			))}
			<div
				className={`hd-proj hd-plus${w.plusActive ? " hd-plus-active" : ""}`}
			>
				{w.plusRing && <span className="hd-ripple hd-ripple-green" />}
				<span className="hd-plus-sign">+</span>
				<span className="hd-plus-label">new project</span>
			</div>
		</div>
	);
}

/* ---------------------------------------------------------- switcher --- */

export function useProjPass(): [
	ProjTake | null,
	(v: ProjTake | null) => void,
	boolean,
] {
	const [take, setTake] = useState<ProjTake | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		if (import.meta.env.PROD) return;
		const v = new URLSearchParams(window.location.search).get("proj");
		if (v === "stubs" || v === "scroll" || v === "focus") {
			setTake(v);
			setActive(true);
		} else if (v === "live") {
			setActive(true);
		}
	}, []);

	const update = (v: ProjTake | null) => {
		setTake(v);
		const q = new URLSearchParams(window.location.search);
		q.set("proj", v ?? "live");
		window.history.replaceState(null, "", `?${q.toString()}`);
	};

	return [take, update, active];
}

export function ProjSwitcher({
	current,
	onChange,
}: {
	current: ProjTake | null;
	onChange: (v: ProjTake | null) => void;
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
				aria-label="Previous project row take"
			>
				←
			</button>
			<span>
				{current === null
					? "PROJECTS: LIVE — the shipped row, three lines at 390"
					: `PROJECTS ${current.toUpperCase()} — ${NAMES[current]}`}
			</span>
			<button
				type="button"
				onClick={() => cycle(1)}
				aria-label="Next project row take"
			>
				→
			</button>
		</div>
	);
}
