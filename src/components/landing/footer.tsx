// Footer per issue-32 (approved variant A "Nameplate"): one oversized
// left-aligned wordmark with a breathing LED dot closes the page over a
// hairline row — microprint left, etched links right. GitHub points at the
// org page until the code has a public home elsewhere.
//
// The #50/#91 LIVE meter strip is retired. The one reading that survives is
// the waitlist count, seated in the microprint slot of the hairline row where
// THE HOME FOR YOUR PROJECTS used to run. The #91 honesty rule still holds:
// the count is nullable, and with no measurement behind it the readout dashes
// in unlit ink instead of filling in with a plausible stub.
import "#/components/landing/footer.css";
import { useWaitlistCount } from "#/components/landing/use-waitlist-count";

// Hyphens, not an em-dash: the voice rule bans those, and an instrument with
// no signal reads in hyphens anyway.
const NO_VALUE = "--";

function WaitlistCounter() {
	const count = useWaitlistCount();
	return (
		<span className="lp-etch lp-waitlist-line">
			WAITLIST ·{" "}
			<span
				className={
					count === null
						? "lp-waitlist-count lp-waitlist-nosignal"
						: "lp-waitlist-count"
				}
			>
				{count === null ? NO_VALUE : count}
			</span>{" "}
			ABOARD
		</span>
	);
}

export function Footer() {
	return (
		<footer className="lp-nameplate">
			<p className="lp-nameplate-mark">
				Alfredo
				<span className="lp-nameplate-led" aria-hidden="true" />
			</p>
			<div className="lp-nameplate-row">
				<WaitlistCounter />
				<nav className="lp-nameplate-links" aria-label="Footer">
					<a className="lp-etch lp-etch-link" href="https://x.com/alperortac">
						X · @ALPERORTAC
					</a>
					<a
						className="lp-etch lp-etch-link"
						href="https://github.com/getalfredo"
					>
						GITHUB
					</a>
					<a className="lp-etch lp-etch-link" href="/privacy">
						PRIVACY
					</a>
				</nav>
			</div>
		</footer>
	);
}
