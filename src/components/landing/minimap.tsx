// Timeline minimap per issue-29 (desktop ≥1280px): a fixed left-margin rail
// that doubles as a scrollbar. One evenly spaced node per section (hero
// included); states are continuous, never binary — intensity I ramps with
// the section's viewport overlap (ramp = 30% of viewport height, so several
// dots can be active at once), doneness D lerps a dot from active amber to
// passed paper-soft as the section exits above. Amber, not green: these
// dots mean "you are here", not live status (#79/#80) — round glowing
// green stays reserved for the wordmark, waitlist-open, and LIVE meter. A 2px tick marks the exact
// scroll fraction, a fill runs to it, and the viewport bleed maps the
// screen 1:1 onto the rail. Click the rail to jump, drag to scrub, click a
// node to land at its section; node styling is written imperatively from
// one rAF-throttled scroll handler so scrolling never re-renders React.
//
// #92 gives this file the whole page's navigation, not just the rail:
//   - The nodes were 7px dots in 8px of padding, a 23px target; they are 9px
//     in 11px now, a 31px one. And the labels no longer sit at opacity 0
//     until a section is nearly on screen: from 1440px up they stand at a
//     readable floor and brighten with proximity, and below that hovering or
//     focusing anywhere on the rail reveals all nine at once.
//     1440px is where they stop printing over the page, and it is measured,
//     not guessed. The rail is fixed at left: 30px, so the widest label
//     ("UNDER THE HOOD") always ends 175px in whatever the viewport; what
//     moves is the content, whose leftmost edge is 124px in at 1280px, 159px
//     at 1350px, 184px at 1400px and 204px at 1440px. Only the last of those
//     clears 175px by a margin worth having.
//   - Below 1280px the rail does not render at all, which left a 12-viewport
//     page with no navigation on the viewport where its length hurts most.
//     It gets one next-section control, fixed at the bottom right. Static:
//     it never moves and never animates, so it spends none of the motion
//     budget #85 bought. It names the section it goes to, and turns into a
//     back-to-top once there is no section below.
import { useEffect, useRef } from "react";
import { ink } from "#/lib/console-tokens";

// Nine sections after #84 deleted "Every day after" (which held 03 OPERATE).
// The `wp-terms` id is kept for the renamed "Under the hood" section so no
// in-page anchor breaks; only its number and label move.
const SECTIONS = [
	{ id: "wp-hero", index: "00", label: "START" },
	{ id: "wp-deploy", index: "01", label: "DEPLOY" },
	{ id: "wp-hq", index: "02", label: "THE HQ" },
	{ id: "wp-compare", index: "03", label: "COMPARE" },
	{ id: "wp-founder", index: "04", label: "FOUNDER" },
	{ id: "wp-payoff", index: "05", label: "SELF HOSTED" },
	{ id: "wp-questions", index: "06", label: "QUESTIONS" },
	{ id: "wp-terms", index: "07", label: "UNDER THE HOOD" },
	{ id: "wp-get-in", index: "08", label: "GET IN" },
];

const ACTIVE = ink.amberRgb.split(",").map(Number);
const PASSED = [
	Number.parseInt(ink.paperSoft.slice(1, 3), 16),
	Number.parseInt(ink.paperSoft.slice(3, 5), 16),
	Number.parseInt(ink.paperSoft.slice(5, 7), 16),
];

// The next-section control's target when nothing is left below.
const TOP = { id: null, index: "00", label: "TOP" };

// A section counts as still ahead while its top sits below this line, which
// has to clear two things at once. The hero rests 67px down under the header
// at scroll 0, and at 60px the control opened the page offering to jump to
// the hero the reader was already looking at. A section the control has just
// jumped to lands at 40px. Above both, and far below the shortest gap
// between two sections on a phone (612px), so it can never skip one.
const AHEAD_PX = 140;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number[], b: number[], t: number) =>
	`rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

export function Minimap() {
	const rootRef = useRef<HTMLElement>(null);
	const railRef = useRef<HTMLDivElement>(null);
	const fillRef = useRef<HTMLDivElement>(null);
	const tickRef = useRef<HTMLDivElement>(null);
	const bleedRef = useRef<HTMLDivElement>(null);
	const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
	const nextRef = useRef<HTMLButtonElement>(null);
	// What the next-section control currently points at. Read by its click
	// handler; written by the scroll handler, which must not re-render.
	const nextTargetRef = useRef<string | null>(SECTIONS[1].id);

	useEffect(() => {
		const root = rootRef.current;
		const rail = railRef.current;
		if (!root || !rail) return;

		const wide = window.matchMedia("(min-width: 1280px)");
		// Where the label column clears the content column, so nine labels can
		// stand permanently without printing over the page.
		const roomy = window.matchMedia("(min-width: 1440px)");
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		let raf = 0;
		let nextShown = "";

		// The next-section control runs below 1280px, where the rail does not,
		// so it is updated outside the rail's width gate.
		const updateNext = () => {
			const btn = nextRef.current;
			if (!btn) return;
			const ahead = SECTIONS.find((s) => {
				const el = document.getElementById(s.id);
				return el ? el.getBoundingClientRect().top > AHEAD_PX : false;
			});
			const target = ahead ?? TOP;
			nextTargetRef.current = target.id;
			if (nextShown === target.index) return;
			nextShown = target.index;

			const index = btn.querySelector<HTMLElement>(".lp-next-index");
			const label = btn.querySelector<HTMLElement>(".lp-next-label");
			const arrow = btn.querySelector<HTMLElement>(".lp-next-arrow");
			if (index) index.textContent = target.index;
			if (label) label.textContent = target.label;
			if (arrow) arrow.textContent = target.id ? "↓" : "↑";
			btn.setAttribute(
				"aria-label",
				target.id
					? `Jump to section ${target.index} ${target.label}`
					: "Back to the top of the page",
			);
		};

		const update = () => {
			raf = 0;
			updateNext();
			if (!wide.matches) return;
			const vh = window.innerHeight;
			const docH = document.documentElement.scrollHeight;
			const maxScroll = Math.max(1, docH - vh);
			const railH = rail.clientHeight;
			const ramp = vh * 0.3;

			const fraction = clamp01(window.scrollY / maxScroll);
			const tickY = fraction * railH;
			if (fillRef.current) fillRef.current.style.height = `${tickY}px`;
			if (tickRef.current)
				tickRef.current.style.transform = `translateY(${tickY}px)`;
			if (bleedRef.current) {
				const top = clamp01(window.scrollY / docH) * railH;
				const h = Math.max(24, (vh / docH) * railH);
				bleedRef.current.style.transform = `translateY(${top}px)`;
				bleedRef.current.style.height = `${h}px`;
			}

			SECTIONS.forEach((s, i) => {
				const node = nodeRefs.current[i];
				const el = document.getElementById(s.id);
				if (!node || !el) return;
				const r = el.getBoundingClientRect();
				// I: edge-ramp overlap — fades in entering, plateaus, fades out
				// leaving. D: 0→1 as the section's bottom exits above the viewport.
				const I = clamp01(Math.min((vh - r.top) / ramp, r.bottom / ramp));
				const D = clamp01(1 - r.bottom / ramp);
				const dot = node.querySelector<HTMLElement>(".lp-mm-dot");
				const label = node.querySelector<HTMLElement>(".lp-mm-label");
				if (dot) {
					const solid = Math.max(I, D);
					dot.style.background =
						solid > 0.02 ? lerp(ACTIVE, PASSED, D) : "transparent";
					dot.style.opacity = String(0.35 + 0.65 * solid);
					dot.style.boxShadow = `0 0 ${12 * I + 5 * D}px rgba(${ink.amberRgb}, ${0.7 * I})`;
					dot.style.transform = `scale(${1 + 0.35 * I})`;
				}
				// Wide enough to spare the room, the label stands at a readable
				// floor and brightens with proximity; narrower, it still fades to
				// nothing and the rail's hover reveal is what surfaces it.
				if (label)
					label.style.opacity = String(roomy.matches ? 0.34 + 0.66 * I : I);
			});
		};
		const schedule = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};

		// Rail scrub: pointer travel ≤3px counts as a click (smooth jump to
		// that fraction); anything longer is a drag with instant scrubbing.
		let downY: number | null = null;
		let dragged = false;
		const railFraction = (clientY: number) => {
			const r = rail.getBoundingClientRect();
			return clamp01((clientY - r.top) / r.height);
		};
		const scrollToFraction = (f: number, smooth: boolean) => {
			const maxScroll =
				document.documentElement.scrollHeight - window.innerHeight;
			window.scrollTo({
				top: f * maxScroll,
				behavior: smooth && !reduced.matches ? "smooth" : "auto",
			});
		};
		const onPointerDown = (e: PointerEvent) => {
			downY = e.clientY;
			dragged = false;
			rail.setPointerCapture(e.pointerId);
		};
		const onPointerMove = (e: PointerEvent) => {
			if (downY === null) return;
			if (Math.abs(e.clientY - downY) > 3) dragged = true;
			if (dragged) scrollToFraction(railFraction(e.clientY), false);
		};
		const onPointerUp = (e: PointerEvent) => {
			if (downY === null) return;
			if (!dragged) scrollToFraction(railFraction(e.clientY), true);
			downY = null;
		};

		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule);
		wide.addEventListener("change", schedule);
		roomy.addEventListener("change", schedule);
		rail.addEventListener("pointerdown", onPointerDown);
		rail.addEventListener("pointermove", onPointerMove);
		rail.addEventListener("pointerup", onPointerUp);
		update();
		return () => {
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
			wide.removeEventListener("change", schedule);
			roomy.removeEventListener("change", schedule);
			rail.removeEventListener("pointerdown", onPointerDown);
			rail.removeEventListener("pointermove", onPointerMove);
			rail.removeEventListener("pointerup", onPointerUp);
			if (raf) cancelAnimationFrame(raf);
		};
	}, []);

	// A null id means the top of the page, which is what the next-section
	// control falls back to once nothing is left below.
	const jumpTo = (id: string | null) => {
		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const behavior = reduced ? "auto" : "smooth";
		if (id === null) {
			window.scrollTo({ top: 0, behavior });
			return;
		}
		const el = document.getElementById(id);
		if (!el) return;
		window.scrollTo({
			top: el.getBoundingClientRect().top + window.scrollY - 40,
			behavior,
		});
	};

	return (
		<>
			<nav ref={rootRef} className="lp-mm" aria-label="Page sections">
				<div ref={railRef} className="lp-mm-rail">
					<div ref={fillRef} className="lp-mm-fill" aria-hidden="true" />
					<div ref={bleedRef} className="lp-mm-bleed" aria-hidden="true" />
					<div ref={tickRef} className="lp-mm-tick" aria-hidden="true" />
					{SECTIONS.map((s, i) => (
						<button
							key={s.id}
							ref={(el) => {
								nodeRefs.current[i] = el;
							}}
							type="button"
							className="lp-mm-node"
							style={{ top: `${(i / (SECTIONS.length - 1)) * 100}%` }}
							aria-label={`Jump to section ${s.index} ${s.label}`}
							onClick={(e) => {
								// Node click wins over the rail's scrub handling.
								e.stopPropagation();
								jumpTo(s.id);
							}}
							onPointerDown={(e) => e.stopPropagation()}
							onPointerUp={(e) => e.stopPropagation()}
						>
							<span className="lp-mm-dot" aria-hidden="true" />
							<span className="lp-mm-index" aria-hidden="true">
								{s.index}
							</span>
							<span className="lp-mm-label" aria-hidden="true">
								{s.label}
							</span>
						</button>
					))}
				</div>
			</nav>
			{/* The whole of navigation below 1280px (#92). Its text is written by
		    the same scroll handler that drives the rail, so advancing a
		    section re-renders nothing. */}
			<button
				ref={nextRef}
				type="button"
				className="lp-next"
				aria-label={`Jump to section ${SECTIONS[1].index} ${SECTIONS[1].label}`}
				onClick={() => jumpTo(nextTargetRef.current)}
			>
				<span className="lp-next-index" aria-hidden="true">
					{SECTIONS[1].index}
				</span>
				<span className="lp-next-label" aria-hidden="true">
					{SECTIONS[1].label}
				</span>
				<span className="lp-next-arrow" aria-hidden="true">
					↓
				</span>
			</button>
		</>
	);
}
