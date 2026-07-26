// Founder note per issue-8/14: short human aside, name + X handle. The note's
// copy is verbatim from issue-14, including "Alfredo is me refusing to do that
// ever again" — the one sanctioned exception to the voice rule, because a human
// tic reads as human here. The waypoint etch (issue-29) carries the section
// marker, so the old FROM THE FOUNDER etch heading is a visually hidden h2.
//
// Quote block with a face (wayfinder #90). The note used to be centered grey
// body text signed "— Alper (@alperortac)" as plain text, so the page's best
// credibility asset — an unverified claim about shipped side projects — pointed
// at nobody. It is now a figure: the photograph takes the left column, the
// quote and its attribution the right, and the signature carries two real
// destinations (the portfolio of shipped side projects the note claims, and
// the X handle). Full name rather than "Alper", matching the MIT copyright
// line the page now links to (#83).
//
// This is also grid break #1 (#82). Every other section centers its content;
// here the text column sits right of the page's center line because the avatar
// occupies the left, so the one section about a person rather than a system
// breaks the axis. The waypoint above it stays centered — it belongs to the
// page's spine, not to this section.
import { Waypoint } from "#/components/landing/waypoint";

export function FounderNote() {
	return (
		<section className="lp-section" id="wp-founder">
			<Waypoint index="04" label="FOUNDER" />
			<h2 className="lp-etch lp-visually-hidden">FROM THE FOUNDER</h2>
			<figure className="lp-founder">
				<img
					className="lp-founder-avatar"
					src="/alper-avatar.webp"
					alt="Alper Ortac"
					width={112}
					height={112}
					loading="lazy"
					decoding="async"
				/>
				<blockquote className="lp-founder-quote">
					<p className="lp-body lp-founder-body">
						I've shipped a lot of side projects. Every one made me set up the
						same boilerplate before the fun part could start, and every one left
						me another set of dashboards to check.
					</p>
					<p className="lp-body lp-founder-body">
						<span className="lp-accent">Alfredo</span> is me refusing to do that
						ever again. It runs on my server and watches my projects, and I want
						it to do the same for yours.
					</p>
				</blockquote>
				<figcaption className="lp-founder-sig">
					<span className="lp-founder-name">- Alper Ortac</span>
					<a className="lp-link" href="https://alperortac.com">
						Website
					</a>
					<a className="lp-link" href="https://x.com/alperortac">
						@alperortac
					</a>
				</figcaption>
			</figure>
		</section>
	);
}
