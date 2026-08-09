// The one live reading the page keeps: the waitlist count from /api/live.
// Shared by the footer counter and the hero cell grid. The #91 honesty rule
// travels with it: the value is null until a real measurement answers, and
// callers render null as a dead readout, never as a plausible stub.
import { useEffect, useState } from "react";

export function useWaitlistCount(): number | null {
	const [count, setCount] = useState<number | null>(null);

	useEffect(() => {
		let alive = true;
		fetch("/api/live")
			.then((r) => (r.ok ? r.json() : null))
			.then((j) => {
				if (!alive || !j) return;
				const v = j.waitlistCount;
				setCount(typeof v === "number" && Number.isFinite(v) ? v : null);
			})
			.catch(() => {});
		return () => {
			alive = false;
		};
	}, []);

	return count;
}
