// The production Alfredo landing page. Spine after the #84 revision pass:
// hero → Day one → showcase → comparison → founder note → crescendo → FAQ →
// Under the hood → final CTA. "Every day after" is deleted: the page argued
// the same pain-to-payoff case three times, so tab sprawl is stated once in
// the showcase sub and called back by the crescendo. The issue-14 copy-verbatim
// lock and the issue-27 refrain rework no longer describe the sections #84
// rewrote; section identity (waypoints, bands, minimap) per issue-29; palette
// arrives as CSS custom properties set inline from console-tokens
// (console-vars.ts).
import { createFileRoute } from "@tanstack/react-router";
import { Comparison } from "#/components/landing/comparison";
import { consoleCssVars } from "#/components/landing/console-vars";
import { Crescendo } from "#/components/landing/crescendo";
import { DayOne } from "#/components/landing/day-one";
import { Faq } from "#/components/landing/faq";
import { FinalCta } from "#/components/landing/final-cta";
import { Footer } from "#/components/landing/footer";
import { FounderNote } from "#/components/landing/founder-note";
import { Gallery } from "#/components/landing/gallery";
import { Glossary } from "#/components/landing/glossary";
import { Header } from "#/components/landing/header";
import { Hero } from "#/components/landing/hero";
import { KeycapCoupling } from "#/components/landing/keycap-coupling";
import { Minimap } from "#/components/landing/minimap";
import { Showcase } from "#/components/landing/showcase";
// PROTOTYPE (wayfinder #97): ?gap=rail|chassis|tight draws one of three answers
// into the nine section boundaries, dev builds only. Every take is a class on
// the page root, so no section component changes.
// Remove with src/components/prototype/section-gap.tsx.
import {
	GapSwitcher,
	gapClass,
	useGapPass,
} from "#/components/prototype/section-gap";
// PROTOTYPE (wayfinder #42): ?sim=spectacle|pain mounts the sim attract loop
// + fullscreen playable sim, dev builds only. It carries its own copy of the
// deleted "Every day after" section, so it stands alone now.
// Remove with src/components/prototype/sim-pass.tsx.
import {
	SimActTwo,
	SimSwitcher,
	useSimPass,
} from "#/components/prototype/sim-pass";
import { SITE_URL } from "#/routes/__root";
import "#/components/landing/landing.css";

export const Route = createFileRoute("/")({
	// Canonicals are per-route (wayfinder #58) — links accumulate across route
	// heads, so the root declares none and each page links its own.
	head: () => ({
		links: [
			{
				rel: "canonical",
				href: SITE_URL,
			},
		],
	}),
	component: LandingPage,
});

function LandingPage() {
	// PROTOTYPE (wayfinder #42): gamified sim variant state.
	const [sim, setSim] = useSimPass();
	// PROTOTYPE (wayfinder #97): section-boundary take state.
	const [gap, setGap, gapActive] = useGapPass();
	return (
		<div className={`lp${gapClass(gap)}`} style={consoleCssVars}>
			<Header />
			<Minimap />
			<main>
				<Hero />
				<DayOne />
				<Showcase />
				{/* The sim prototype used to replace "Every day after" here; with
				    that section deleted (#84) it mounts on its own, still dev-only
				    and still behind ?sim= (its own map, #72). */}
				{sim !== null && <SimActTwo variant={sim} />}
				{/* #74 (variant E): the comparison section sits between the showcase
				    and the founder note (#41 decision 3) — waypoint 03 KEEP. */}
				<Comparison />
				<FounderNote />
				<Crescendo />
				<Faq />
				{/* "Under the hood" (formerly the glossary) sits BEFORE "Get in"
				    (the final CTA), not at the page tail — waypoint 07, Get in → 08
				    (#49 round 2 slot, kept by #84). */}
				<Glossary />
				<FinalCta />
			</main>
			<Footer />
			{/* #35 (variant C "Monitor wall"): a right-edge pull-tab opens a
			    full-screen wall of every set-piece; mounts outside <main>. */}
			<Gallery />
			{/* The sim prototype keeps its bar, hidden unless ?sim= is explicitly
			    in the URL (#42 sim → map #72). */}
			{sim !== null && <SimSwitcher current={sim} onChange={setSim} />}
			{/* #97: the boundary switcher shows only once ?gap= is in the URL, and
			    stays up on the empty baseline so it can be cycled back to. */}
			{gapActive && <GapSwitcher current={gap} onChange={setGap} />}
			{/* #52 (variant c "Hold"): waitlist submit keycap mirrors Enter. */}
			<KeycapCoupling />
		</div>
	);
}
