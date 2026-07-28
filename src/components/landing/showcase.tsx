// Showcase per issue-19 (approved variant T, the Intent Switchboard): four
// intent keycaps on the rail, one composite panel per view, pinned skeleton
// (#20). The heading keeps the issue-17 swap (Inside the headquarters.); the
// sub is no longer issue-14 verbatim — #84 folded the tab-sprawl pain line
// into it, because the section that used to state that pain ("Every day
// after") is deleted and the page now makes the argument once, here, before
// the payoff.
//
// #85 removed the 5s auto-rotate: it pulled readers off a panel mid-read,
// which is a carousel. The rail is now click and arrow-key only, so the
// per-cap progress fill, the pause keycap that existed to satisfy WCAG 2.2.2,
// and the reduced-motion / rail-focus freezes all went with the rotation. The
// rail stays a full APG tabs pattern (tabpanel + roving tabindex).
import { useRef, useState } from "react";
import {
	INTENT_ITEMS,
	INTENT_PANELS,
	type IntentKey,
} from "#/components/landing/showcase-intents";
import "#/components/landing/showcase.css";
import { Waypoint } from "#/components/landing/waypoint";
// PROTOTYPE (wayfinder #105): ?bezel=stack|swipe|card puts a narrow-width take
// on the panel. Every take is CSS only, so the whole seam is this one class.
// Remove with src/components/prototype/bezel-pass.tsx.
import { type BezelTake, bezelClass } from "#/components/prototype/bezel-pass";

export function Showcase({ bezel = null }: { bezel?: BezelTake | null }) {
	const [selKey, setSelKey] = useState<IntentKey>("health");
	const tabRefs = useRef<Record<IntentKey, HTMLButtonElement | null>>({
		health: null,
		activity: null,
		money: null,
		mail: null,
	});
	const active = INTENT_ITEMS.find((i) => i.key === selKey);
	const Panel = INTENT_PANELS[selKey];

	const onTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
		let nextIdx: number | null = null;
		if (e.key === "ArrowRight" || e.key === "ArrowDown") {
			nextIdx = (idx + 1) % INTENT_ITEMS.length;
		} else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
			nextIdx = (idx - 1 + INTENT_ITEMS.length) % INTENT_ITEMS.length;
		} else if (e.key === "Home") {
			nextIdx = 0;
		} else if (e.key === "End") {
			nextIdx = INTENT_ITEMS.length - 1;
		}
		if (nextIdx === null) return;
		e.preventDefault();
		const nextKey = INTENT_ITEMS[nextIdx].key;
		setSelKey(nextKey);
		tabRefs.current[nextKey]?.focus();
	};

	return (
		<section
			className="lp-section lp-band"
			id="wp-hq"
			aria-label="Inside the headquarters"
		>
			<Waypoint index="02" label="THE HQ" />
			<h2 className="lp-h2">Inside the headquarters.</h2>
			<p className="lp-sub">
				Every project you ship adds another set of dashboards to check. These
				are the views you get on day one instead, across every project you run.
			</p>

			<div className={`wsi-bezel${bezelClass(bezel)}`}>
				<div className="wsi-bezel-top">
					<span className="scp-etch">ALFREDO OS 0.1</span>
					<span className="scp-etch">HQ / {active?.etch ?? ""}</span>
					<span className="scp-etch">SIMULATED DATA</span>
				</div>

				<div className="wsi-app">
					<div className="wsi-menu" role="tablist" aria-label="HQ views">
						{INTENT_ITEMS.map((item, idx) => {
							const on = selKey === item.key;
							return (
								<button
									type="button"
									role="tab"
									id={`wsi-tab-${item.key}`}
									aria-selected={on}
									aria-controls={`wsi-panel-${item.key}`}
									tabIndex={on ? 0 : -1}
									className={`wsi-key${on ? " wsi-key-on" : ""}`}
									key={item.key}
									ref={(el) => {
										tabRefs.current[item.key] = el;
									}}
									onClick={() => setSelKey(item.key)}
									onKeyDown={(e) => onTabKeyDown(e, idx)}
								>
									<span
										className={`wsi-key-led${on ? " wsi-key-led-on" : ""}`}
										aria-hidden="true"
									/>
									<span className="wsi-key-name">{item.name}</span>
									<span className="wsi-key-services">{item.services}</span>
								</button>
							);
						})}
					</div>
					<div className="wsi-main">
						<div className="wsi-stage">
							<div
								className="wsi-view"
								key={selKey}
								role="tabpanel"
								id={`wsi-panel-${selKey}`}
								aria-labelledby={`wsi-tab-${selKey}`}
								// biome-ignore lint/a11y/noNoninteractiveTabindex: APG tabpanel, keyboard-reachable by design (read-only dashboard, no focusable content)
								tabIndex={0}
							>
								<Panel />
							</div>
						</div>
						<div className="wsi-captionbar">
							<p className="wsi-caption">{active?.line ?? ""}</p>
						</div>
					</div>
				</div>

				<div className="wsi-bezel-bottom">
					<span className="scp-etch wsi-microprint">
						YOUR SERVERS · ONE HQ · N PROJECTS
					</span>
				</div>
			</div>
		</section>
	);
}
