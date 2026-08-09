// Crescendo (issue-27 staging, inside the amber-warmed band of issue-29). The
// WiringLanes loop is staged here as the crescendo set-piece.
//
// This is the sovereignty section now. #84's payoff line called back the
// tab-sprawl pain folded into the showcase sub, which made 05 the third
// statement of the one-HQ claim (hero H1, hero etch, here) while the page's
// third benefit — your servers, your data, flat cost — had no section at all.
// The H2 already led with "your servers", so the body now argues that instead
// of repeating the sprawl line. Survival-without-Alfredo stays in the FAQ one
// section down, and the closer's free/MIT line stays as the skimmer's
// restatement (#84). Label SELF HOSTED; the wp-payoff id stays so no anchor
// breaks (same move as wp-terms). "Docker services", not trays: Porter and
// Tray stay glossary-local (#34), so this body keeps plain English.
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { Waypoint } from "#/components/landing/waypoint";

export function Crescendo() {
	return (
		<section className="lp-section lp-band lp-band-amber" id="wp-payoff">
			<Waypoint index="05" label="SELF HOSTED" />
			<h2 className="lp-h2">Every project runs on your servers.</h2>
			<p className="lp-payoff">
				Alfredo is MIT-licensed and runs on any VPS you can SSH into. Every
				integration is a plain Docker service, set up once and reused by every
				project you add.
			</p>
			<LoopAnchor
				src="/generated/wiring-lanes.mp4"
				poster="/generated/wiring-lanes-poster.jpg"
				reducedSrc="/generated/wiring-lanes-reduced-motion.jpg"
				label="Alfredo wiring loop: Docker services are set up once, reused by every project, and keep running as projects come and go"
			/>
		</section>
	);
}
