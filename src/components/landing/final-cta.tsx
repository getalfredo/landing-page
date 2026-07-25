// Final CTA as the page-closer (issue-8/14 origin, issue-27 slot, issue-30
// staging: a blinking status etch above the H2). Waitlist mount #2, same
// component, distinct source; the button click carries the funnel's cta_click
// (issue-5).
//
// #84 replaced the issue-14 H2 and added the supporting line: a reader who
// skimmed 10,000px arrives here missing facts rather than wit, so the closer
// carries the licence, the self-hosting fact and the access mechanic. The
// button label stays "Join the waitlist" in every mount so the PostHog
// cta_click funnel does not split.
import { WaitlistForm } from "#/components/landing/waitlist-form";
import { Waypoint } from "#/components/landing/waypoint";

export function FinalCta() {
	return (
		<section className="lp-section lp-final" id="wp-get-in">
			<Waypoint index="08" label="GET IN" />
			<p className="lp-cta-status">
				<span className="lp-cta-status-led" />
				<span className="lp-etch">WAITLIST · OPEN</span>
			</p>
			<h2 className="lp-h2">Join the first 100.</h2>
			<p className="lp-sub">
				Alfredo is free and MIT-licensed, and runs on your own server. The first
				100 get in before public launch.
			</p>
			<div className="lp-hero-cta">
				<WaitlistForm source="final-cta" trackCta />
			</div>
		</section>
	);
}
