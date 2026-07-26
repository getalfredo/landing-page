// Read-only telemetry for the footer LIVE meter (wayfinder #50): the VPS's
// own host uptime from /proc/uptime (survives deploys; process uptime as the
// non-Linux fallback), the real waitlist row count, and the age of the last
// commit on getalfredo/alfredo (wayfinder #91). No PII, no params. Serves in
// production — the meter's honesty depends on it being genuinely live.
//
// Every reading here is nullable, and null means "not measured". The client
// dashes such a cell; it never substitutes a number (#91 removed the
// fabricated stubs that used to fill in).
//
// DATABASE_URL gotcha (wayfinder #24/#70): db resolves DATABASE_URL with no
// fallback and no bundled .env, so a fresh deploy that hasn't set it will
// throw in waitlistCount(); the try/catch degrades to a null count rather
// than 500-ing the endpoint.
import { readFileSync } from "node:fs";
import { createFileRoute } from "@tanstack/react-router";
import { count } from "drizzle-orm";
import { db } from "#/db/index.ts";
import { waitlist } from "#/db/schema.ts";

// Recency is the only build-in-public number that stays flattering (#91):
// 24 commits and 0 stars read as an abandoned side project, while a push
// yesterday answers the question a self-hoster actually has, which is
// whether this still exists in six months.
//
// Unauthenticated public-repo reads are capped at 60/hr per IP, so no token
// is needed, but the cap is the reason for the single attempt clock below:
// one fetch per 5 minutes whether it succeeds or fails, so a burst of page
// loads (or a spell of failures) cannot spend the budget. A stale success is
// kept rather than discarded, because a commit date a few minutes old is
// still a real one; only a cold process that has never had an answer reports
// null.
const COMMITS_URL =
	"https://api.github.com/repos/getalfredo/alfredo/commits?per_page=1";
const COMMIT_TTL_MS = 5 * 60 * 1000;

let lastCommitIso: string | null = null;
let lastAttemptMs = 0;

async function lastCommitAgeSeconds(): Promise<number | null> {
	const now = Date.now();
	if (now - lastAttemptMs >= COMMIT_TTL_MS) {
		lastAttemptMs = now;
		try {
			const res = await fetch(COMMITS_URL, {
				headers: {
					accept: "application/vnd.github+json",
					// GitHub rejects unauthenticated requests with no agent.
					"user-agent": "getalfredo-landing-page",
				},
				signal: AbortSignal.timeout(2500),
			});
			if (res.ok) {
				const iso = (await res.json())?.[0]?.commit?.committer?.date;
				if (typeof iso === "string" && Number.isFinite(Date.parse(iso))) {
					lastCommitIso = iso;
				}
			}
		} catch {
			// offline, rate-limited or slow: keep whatever answer we already had
		}
	}
	if (lastCommitIso === null) return null;
	// Age is computed per response, not cached, so a cached date still yields a
	// current age. Clamped because a committer date can sit slightly ahead of
	// this clock, and a negative age would format as nonsense.
	return Math.max(0, Math.floor((now - Date.parse(lastCommitIso)) / 1000));
}

function hostUptimeSeconds(): number | null {
	try {
		const raw = readFileSync("/proc/uptime", "utf8");
		const s = Number.parseFloat(raw.split(" ")[0] ?? "");
		if (Number.isFinite(s)) return Math.floor(s);
	} catch {
		// non-Linux dev machine: fall through to process uptime
	}
	const p = Math.floor(process.uptime());
	return Number.isFinite(p) ? p : null;
}

function waitlistCount(): number | null {
	try {
		return db.select({ n: count() }).from(waitlist).get()?.n ?? null;
	} catch {
		return null;
	}
}

export const Route = createFileRoute("/api/live")({
	server: {
		handlers: {
			GET: async () =>
				Response.json({
					uptimeSeconds: hostUptimeSeconds(),
					waitlistCount: waitlistCount(),
					lastCommitAgeSeconds: await lastCommitAgeSeconds(),
				}),
		},
	},
});
