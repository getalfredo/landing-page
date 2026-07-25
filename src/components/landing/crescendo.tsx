// Crescendo (issue-27 staging, inside the amber-warmed band of issue-29). The
// WiringLanes loop is staged here as the crescendo set-piece.
//
// #84 replaced the issue-27 refrain's payoff line: the box, the H2 and the
// anchor stay, but the second line is now the callback to the tab-sprawl pain
// folded into the showcase sub. "Every day after" carried that pain and used
// this same video two thousand pixels earlier; it is deleted, so this is the
// only place the loop plays and the only place the argument closes.
import { LoopAnchor } from "#/components/landing/loop-anchor";
import { Waypoint } from "#/components/landing/waypoint";

export function Crescendo() {
	return (
		<section className="lp-section lp-band lp-band-amber" id="wp-payoff">
			<Waypoint index="05" label="THE PAYOFF" />
			<h2 className="lp-h2">
				Every project runs on your servers and reports to one HQ.
			</h2>
			<p className="lp-payoff">
				You do not collect another set of dashboards every time you ship.
			</p>
			<LoopAnchor
				src="/generated/wiring-lanes.mp4"
				poster="/generated/wiring-lanes-poster.jpg"
				reducedSrc="/generated/wiring-lanes-reduced-motion.jpg"
				label="Alfredo wiring loop: apps come and go, service lanes keep running"
			/>
		</section>
	);
}
