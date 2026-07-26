// Footer per issue-32 (approved variant A "Nameplate"): one oversized
// left-aligned wordmark with a breathing LED dot closes the page over a
// hairline row — microprint left, etched links right. GitHub points at the
// org page until the code has a public home elsewhere.
//
// LIVE meter (wayfinder #50, variant C): a thin console-glass instrument
// strip sits below the wordmark and above the hairline row — one blinking
// LIVE cap plus display-green readouts. Where the showcase etches SIMULATED
// FEED and dims, this lights: same etch family, opposite energy.
//
// #91 made the strip four cells and took the fabrication out of it. The
// readouts are this page's host uptime, the real waitlist count and the age
// of the last commit on getalfredo/alfredo; SERVED FROM · ONE VPS is gone,
// because a claim that never changes is not telemetry. Every reading is
// nullable, and a cell with no reading dashes in unlit ink. It used to fill
// in with a plausible stub instead, which meant a page whose db was
// unreachable displayed 12 signups as though 12 people had joined.
import { useEffect, useState } from "react";
import "#/components/landing/footer.css";

type Telemetry = {
	uptimeSeconds: number | null;
	waitlistCount: number | null;
	lastCommitAgeSeconds: number | null;
};

const NO_SIGNAL: Telemetry = {
	uptimeSeconds: null,
	waitlistCount: null,
	lastCommitAgeSeconds: null,
};

// A readout with no measurement behind it, shaped like the value it stands in
// for so the strip keeps its alignment. Hyphens, not an em-dash: the voice
// rule bans those, and an instrument with no signal reads in hyphens anyway.
const NO_CLOCK = "--D --:--:--";
const NO_VALUE = "--";

function numberOrNull(v: unknown): number | null {
	return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function useLiveTelemetry(): Telemetry {
	const [base, setBase] = useState<Telemetry>(NO_SIGNAL);
	const [tick, setTick] = useState(0);

	useEffect(() => {
		let alive = true;
		fetch("/api/live")
			.then((r) => (r.ok ? r.json() : null))
			.then((j) => {
				if (!alive || !j) return;
				setBase({
					uptimeSeconds: numberOrNull(j.uptimeSeconds),
					waitlistCount: numberOrNull(j.waitlistCount),
					lastCommitAgeSeconds: numberOrNull(j.lastCommitAgeSeconds),
				});
				setTick(0);
			})
			.catch(() => {});
		return () => {
			alive = false;
		};
	}, []);

	useEffect(() => {
		const id = setInterval(() => setTick((t) => t + 1), 1000);
		return () => clearInterval(id);
	}, []);

	// Both ages run forward on the local clock, so the strip stays current
	// without refetching. The count is a total, so it does not move.
	return {
		uptimeSeconds:
			base.uptimeSeconds === null ? null : base.uptimeSeconds + tick,
		waitlistCount: base.waitlistCount,
		lastCommitAgeSeconds:
			base.lastCommitAgeSeconds === null
				? null
				: base.lastCommitAgeSeconds + tick,
	};
}

function fmtUptimeClock(s: number | null): string {
	if (s === null) return NO_CLOCK;
	const pad = (n: number) => String(n).padStart(2, "0");
	const d = Math.floor(s / 86400);
	const h = Math.floor((s % 86400) / 3600);
	const m = Math.floor((s % 3600) / 60);
	return `${d}D ${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}

// One unit, the largest that has a whole number in it, because the point is
// how recent the commit was and not how long ago to the second.
function fmtCommitAge(s: number | null): string {
	if (s === null) return NO_VALUE;
	const minutes = Math.floor(s / 60);
	if (minutes < 60) return `${minutes}M AGO`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}H AGO`;
	return `${Math.floor(hours / 24)}D AGO`;
}

function MeterCell({
	label,
	value,
	live,
}: {
	label: string;
	value: string;
	live: boolean;
}) {
	return (
		<span className="lp-meter-cell">
			<span className="lp-etch lp-meter-label">{label}</span>
			<span
				className={live ? "lp-meter-value" : "lp-meter-value lp-meter-nosignal"}
			>
				{value}
			</span>
		</span>
	);
}

function LiveMeter() {
	const t = useLiveTelemetry();
	return (
		<aside className="lp-meter" aria-label="Live page telemetry">
			<span className="lp-meter-cap">
				<span className="lp-meter-led" aria-hidden="true" />
				<span className="lp-etch lp-meter-live">LIVE</span>
			</span>
			<MeterCell
				label="THIS PAGE · UPTIME"
				value={fmtUptimeClock(t.uptimeSeconds)}
				live={t.uptimeSeconds !== null}
			/>
			<MeterCell
				label="WAITLIST · ABOARD"
				value={t.waitlistCount === null ? NO_VALUE : String(t.waitlistCount)}
				live={t.waitlistCount !== null}
			/>
			{/* Unqualified, though it reads getalfredo/alfredo and the cell two
			    along is scoped to THIS PAGE. ALFREDO · LAST COMMIT was measured
			    and costs a wrapped row below 640px, 54px of height on a page
			    whose length is already a live question, and the scope is carried
			    anyway by the wordmark above and by THIS PAGE being the one cell
			    that says so. */}
			<MeterCell
				label="LAST COMMIT"
				value={fmtCommitAge(t.lastCommitAgeSeconds)}
				live={t.lastCommitAgeSeconds !== null}
			/>
		</aside>
	);
}

export function Footer() {
	return (
		<footer className="lp-nameplate">
			<p className="lp-nameplate-mark">
				Alfredo
				<span className="lp-nameplate-led" aria-hidden="true" />
			</p>
			<LiveMeter />
			<div className="lp-nameplate-row">
				<span className="lp-etch lp-microprint">
					THE HOME FOR YOUR PROJECTS · SELF-HOSTED, YOURS FOREVER
				</span>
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
