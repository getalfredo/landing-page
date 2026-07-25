// Hero per issue-14 (+ issue-17 HQ swap): dual-promise H1 with the cycling
// product word (#16), sub, the ambient HQ demo (#26/#46/#47 fold-in, #71),
// the #68 contrast etch and waitlist mount #1. The header's scroll button
// targets #waitlist.
import { CyclingWord } from "#/components/landing/cycling-word";
import { HeroDemo } from "#/components/landing/hero-demo";
import { WaitlistForm } from "#/components/landing/waitlist-form";

export function Hero() {
	return (
		<section className="lp-hero" id="wp-hero">
			<h1 className="lp-h1">
				Ship your next <CyclingWord /> in minutes.
				<br />
				Watch them all from <span className="lp-brand">one HQ.</span>
			</h1>
			<p className="lp-sub">
				Alfredo is <span className="lp-accent">the home</span> for your
				projects. Your next one is live in minutes, with auth, email, database
				and analytics already configured and running. Every project you add is
				watched from one place.
			</p>
			<div className="lp-hero-cta" id="waitlist">
				<WaitlistForm source="hero" />
				{/* #84: the licence and the access mechanic sit under the form's
				    consent line, where a reader decides whether to type an email.
				    MIT is claimable as of #83, which put the licence in the repo. */}
				<p className="lp-hero-note">
					Alfredo is free and MIT-licensed, and runs on your own server. The
					first 100 get in before public launch.
				</p>
			</div>
			<div className="mt-16 lg:mt-32">
				<HeroDemo />
			</div>
			{/* #68: the sprawl contrast as an inert caption scoring the demo,
			    page-level typography outside the bezel */}
			<p className="lp-etch lp-hero-tabs">
				<s>COUNTLESS TABS</s> <span aria-hidden="true">→</span>{" "}
				<span className="lp-accent">ONE HQ</span>
			</p>
		</section>
	);
}
