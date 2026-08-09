// PROTOTYPE (wayfinder #18) — wiring video, variant C "Service lanes".
// Services are persistent horizontal lanes with pulses running along them;
// projects are vertical columns that clamp onto the lanes they selected.
//
// Reworked to match the 05 SELF HOSTED copy ("Every integration is a plain
// Docker service, set up once and reused by every project you add"):
//   - Starts from scratch: an empty board ("A FRESH VPS"), then invoicer
//     arrives and its three services visibly boot before it goes live.
//   - my-saas reuses those three instantly and, being a SaaS that charges
//     money, brings ANALYTICS and PAYMENTS in as the two new lanes.
//   - side-gig needs only auth + analytics, reuses both, boots nothing.
//   - Each lane label is a container chip (service icon in a rounded square)
//     with the service kind big and the provider under it; a green SHARED ×N
//     counter at the lane's right end counts attached projects, and drops
//     when invoicer retires. Uptime microtext ("UP 148D") is gone; the texts
//     that stay carry meaning and got bigger.
// Apps come and go, services stay. 450 frames @ 30fps, dims out to loop.
// Poster frame 300 (all three live) and reduced-motion frame 380 (retire
// note visible) still hold, so plugins/remotion-assets.ts is untouched.
import {
	ChartLine,
	CreditCard,
	Database,
	KeyRound,
	type LucideIcon,
	Mail,
} from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ConsoleFrame, Etch, Led } from "./console/chrome";
import { ink } from "./console/theme";

// Timeline anchors (frames @ 30fps)
const INVOICER_IN = 26; // the empty board holds until here
const INVOICER_LIVE = 112;
const MYSAAS_IN = 150;
const MYSAAS_LIVE = 240;
const SIDEGIG_IN = 268;
const SIDEGIG_LIVE = 292;
const RETIRE = 330; // invoicer lifts out; services keep running
const DIM_AT = 420;

// Layout (px inside the console surface, ~1208×550)
const LABEL_W = 250;
const LANE_X = 290;
const LANE_END = 1170;
const LANE_W = LANE_END - LANE_X;
const LANE_YS = [128, 210, 292, 374, 456]; // auth, db, email, analytics, payments
const COL_TOP = 56;

type LaneDef = {
	id: string;
	provider: string;
	Icon: LucideIcon;
	y: number;
	at: number; // slides in
	greenAt: number; // boot ends: LED goes solid, pulses start
};

// The first three boot while invoicer wires; the last two while my-saas does.
const LANES: LaneDef[] = [
	{
		id: "AUTH",
		provider: "BETTER-AUTH",
		Icon: KeyRound,
		y: LANE_YS[0],
		at: 40,
		greenAt: 64,
	},
	{
		id: "DB",
		provider: "CONVEX",
		Icon: Database,
		y: LANE_YS[1],
		at: 56,
		greenAt: 80,
	},
	{
		id: "EMAIL",
		provider: "POSTMARK",
		Icon: Mail,
		y: LANE_YS[2],
		at: 72,
		greenAt: 96,
	},
	{
		id: "ANALYTICS",
		provider: "UMAMI",
		Icon: ChartLine,
		y: LANE_YS[3],
		at: 184,
		greenAt: 208,
	},
	{
		id: "PAYMENTS",
		provider: "CREEM",
		Icon: CreditCard,
		y: LANE_YS[4],
		at: 200,
		greenAt: 226,
	},
];

type Column = {
	name: string;
	cx: number;
	nodes: { y: number; at: number }[];
	inAt: number;
	liveAt: number;
	retires: boolean;
};

const COLUMNS: Column[] = [
	{
		// An invoicing tool: sign-in, records, sends invoices by mail.
		name: "invoicer",
		cx: 470,
		inAt: INVOICER_IN,
		liveAt: INVOICER_LIVE,
		retires: true,
		nodes: [
			{ y: LANE_YS[0], at: 66 },
			{ y: LANE_YS[1], at: 82 },
			{ y: LANE_YS[2], at: 98 },
		],
	},
	{
		// A SaaS: needs everything, charges money, so payments arrives here.
		name: "my-saas",
		cx: 710,
		inAt: MYSAAS_IN,
		liveAt: MYSAAS_LIVE,
		retires: false,
		nodes: [
			{ y: LANE_YS[0], at: 162 }, // reused: instant
			{ y: LANE_YS[1], at: 168 },
			{ y: LANE_YS[2], at: 174 },
			{ y: LANE_YS[3], at: 210 }, // new lanes, after their boot
			{ y: LANE_YS[4], at: 228 },
		],
	},
	{
		// A small side project: sign-in and visitor stats, nothing else.
		name: "side-gig",
		cx: 950,
		inAt: SIDEGIG_IN,
		liveAt: SIDEGIG_LIVE,
		retires: false,
		nodes: [
			{ y: LANE_YS[0], at: 278 },
			{ y: LANE_YS[3], at: 284 },
		],
	},
];

function clamp01(frame: number, at: number, dur: number) {
	return interpolate(frame, [at, at + dur], [0, 1], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});
}

function flash(frame: number, at: number, dur = 14) {
	if (frame < at || frame >= at + dur) return 0;
	return 1 - (frame - at) / dur;
}

// How many projects a lane serves at this frame, and when that last changed
// (a node attaching, or the retiring project letting go), for the flash.
function sharedState(frame: number, y: number) {
	let n = 0;
	let last = 0;
	for (const col of COLUMNS) {
		const node = col.nodes.find((nd) => nd.y === y);
		if (!node || frame < node.at) continue;
		if (col.retires && frame >= RETIRE) {
			last = Math.max(last, RETIRE);
			continue;
		}
		n++;
		last = Math.max(last, node.at);
	}
	return { n, last };
}

function Lane({ frame, lane }: { frame: number; lane: LaneDef }) {
	const on = clamp01(frame, lane.at, 12);
	const isBooting = frame < lane.greenAt;
	const blink = Math.floor(frame / 8) % 2 === 0;
	const shared = sharedState(frame, lane.y);
	const sharedHit = flash(frame, shared.last, 16);
	// Two pulses travel each lane, offset by lane position for variety.
	const pulses = [0, 1].map((k) => {
		const speed = 3.2;
		const span = LANE_W + 60;
		const off = (lane.y * 1.7 + k * span * 0.5) % span;
		return ((frame * speed + off) % span) - 60;
	});
	return (
		<div
			style={{
				position: "absolute",
				left: 0,
				top: lane.y - 26,
				right: 38,
				opacity: on,
			}}
		>
			<div
				style={{
					position: "absolute",
					left: 28,
					top: -2,
					width: LABEL_W - 28,
					display: "flex",
					alignItems: "center",
					gap: 12,
				}}
			>
				{/* the container chip: this service is one Docker container */}
				<span
					style={{
						width: 38,
						height: 38,
						borderRadius: 9,
						border: `1px solid ${ink.seam}`,
						background: ink.displayBg,
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						flexShrink: 0,
					}}
				>
					<lane.Icon size={19} color={ink.paper} strokeWidth={1.6} />
				</span>
				<span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
					<span style={{ display: "flex", alignItems: "center", gap: 9 }}>
						{isBooting ? (
							<span
								style={{
									width: 9,
									height: 9,
									borderRadius: "50%",
									background: blink ? ink.amber : ink.ledOff,
									boxShadow: blink ? `0 0 9px ${ink.amberGlow}` : "none",
									flexShrink: 0,
								}}
							/>
						) : (
							<Led size={9} />
						)}
						<span style={{ fontSize: 16, fontWeight: 700, color: ink.paper }}>
							{lane.id}
						</span>
					</span>
					<Etch
						size={11}
						style={isBooting ? { color: ink.amber } : { opacity: 0.8 }}
					>
						{isBooting ? "STARTING" : lane.provider}
					</Etch>
				</span>
			</div>
			<div
				style={{
					position: "absolute",
					left: LANE_X,
					top: 25,
					width: LANE_W,
					height: 2,
					background: "rgba(88, 232, 92, 0.16)",
					overflow: "hidden",
				}}
			>
				{!isBooting &&
					pulses.map((x, k) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed two-pulse set
							key={k}
							style={{
								position: "absolute",
								left: x,
								top: 0,
								width: 52,
								height: 2,
								background: `linear-gradient(90deg, transparent, ${ink.green})`,
								opacity: 0.8,
							}}
						/>
					))}
			</div>
			{/* set up once, reused: the lane's project count, dropping on retire */}
			{shared.n >= 2 && (
				<span
					style={{
						position: "absolute",
						left: LANE_X + LANE_W - 108,
						top: 0,
						width: 108,
						textAlign: "right",
					}}
				>
					<Etch
						size={12}
						style={{
							color: ink.green,
							textShadow: `0 0 ${9 * sharedHit}px ${ink.greenGlow}`,
						}}
					>
						SHARED ×{shared.n}
					</Etch>
				</span>
			)}
		</div>
	);
}

function AppColumn({ frame, col }: { frame: number; col: Column }) {
	const drop = interpolate(frame, [col.inAt, col.inAt + 12], [0, 1], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
		easing: Easing.out(Easing.cubic),
	});
	const retired = col.retires && frame >= RETIRE;
	const retireT = col.retires
		? interpolate(frame, [RETIRE, RETIRE + 20], [0, 1], {
				extrapolateLeft: "clamp",
				extrapolateRight: "clamp",
				easing: Easing.in(Easing.cubic),
			})
		: 0;
	const live = frame >= col.liveAt;
	const liveHit = flash(frame, col.liveAt, 16);
	const colW = 168;
	const bottom = Math.max(...col.nodes.map((n) => n.y)) + 30;

	return (
		<div
			style={{
				position: "absolute",
				left: col.cx - colW / 2,
				top: COL_TOP,
				width: colW,
				height: bottom - COL_TOP,
				opacity: drop * (1 - retireT * 0.88),
				transform: `translateY(${(1 - drop) * -18 - retireT * 14}px)`,
			}}
		>
			<div
				style={{
					position: "absolute",
					inset: 0,
					background: "rgba(236, 231, 218, 0.03)",
					border: `1px solid ${ink.seam}`,
					borderRadius: 12,
				}}
			/>
			<div
				style={{
					position: "absolute",
					top: 10,
					left: 0,
					right: 0,
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: 6,
				}}
			>
				<span style={{ display: "flex", alignItems: "center", gap: 8 }}>
					<Led size={9} on={live && !retired} />
					<span style={{ fontSize: 17, fontWeight: 700, color: ink.paper }}>
						{col.name}
					</span>
				</span>
				<Etch
					size={11}
					style={
						retired
							? { color: ink.paperSoft }
							: live
								? {
										color: ink.green,
										textShadow: `0 0 ${8 * liveHit}px ${ink.greenGlow}`,
									}
								: { color: ink.amber }
					}
				>
					{retired ? "RETIRED" : live ? "LIVE" : "WIRING"}
				</Etch>
			</div>
			{col.nodes.map((n) => {
				const lit = clamp01(frame, n.at, 6);
				const hit = flash(frame, n.at, 16);
				const off = retired ? 0.25 : 1;
				return (
					<span
						key={n.y}
						style={{
							position: "absolute",
							left: colW / 2 - 7,
							top: n.y - COL_TOP - 7,
							width: 14,
							height: 14,
							borderRadius: "50%",
							border: `1px solid ${ink.seam}`,
							background: lit > 0 ? ink.led : ink.displayBg,
							boxShadow:
								lit > 0
									? `0 0 ${9 + 8 * hit}px ${ink.ledGlow}`
									: "inset 0 2px 4px rgba(0,0,0,0.6)",
							opacity: off * (lit > 0 ? 0.75 + 0.25 * lit : 0.9),
						}}
					/>
				);
			})}
		</div>
	);
}

export function WiringLanes() {
	const frame = useCurrentFrame();
	const dim = interpolate(frame, [DIM_AT, DIM_AT + 18], [1, 0], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
		easing: Easing.in(Easing.cubic),
	});
	const headOn = clamp01(frame, 8, 10);
	// The from-scratch beat: an empty board until invoicer arrives.
	const emptyNote =
		clamp01(frame, 2, 8) * (1 - clamp01(frame, INVOICER_IN - 8, 10));
	const reuseNote = clamp01(frame, SIDEGIG_LIVE + 8, 10);
	const retireNote = clamp01(frame, RETIRE + 16, 10);

	// #85: `FLEET` was retired by CONTEXT.md, demo etches included, and it was
	// baked into the pixels of the payoff section's loop. Plain English replaces
	// it, matching the hero demo's retired-spot head (#84).
	return (
		<ConsoleFrame>
			<AbsoluteFill style={{ opacity: dim }}>
				<span
					style={{ position: "absolute", left: 28, top: 24, opacity: headOn }}
				>
					<Etch size={12}>DOCKER SERVICES · SET UP ONCE</Etch>
				</span>
				<span
					style={{
						position: "absolute",
						left: LANE_X + 180,
						top: 24,
						opacity: headOn,
					}}
				>
					<Etch size={12}>PROJECTS · COME AND GO</Etch>
				</span>

				<span
					style={{
						position: "absolute",
						left: "50%",
						top: 264,
						transform: "translateX(-50%)",
						opacity: emptyNote,
					}}
				>
					<Etch size={13}>A FRESH VPS · NOTHING RUNNING YET</Etch>
				</span>

				{LANES.map((l) => (
					<Lane key={l.id} frame={frame} lane={l} />
				))}

				{COLUMNS.map((col) => (
					<AppColumn key={col.name} frame={frame} col={col} />
				))}

				{/* side-gig's punchline: everything it needs already runs */}
				<span
					style={{
						position: "absolute",
						left: COLUMNS[2].cx,
						top: 414,
						transform: "translateX(-50%)",
						opacity: reuseNote,
					}}
				>
					<Etch size={12} style={{ color: ink.paperSoft }}>
						NOTHING NEW TO SET UP
					</Etch>
				</span>

				<span
					style={{
						position: "absolute",
						left: COLUMNS[0].cx,
						top: 336,
						transform: "translateX(-50%)",
						opacity: retireNote,
					}}
				>
					<Etch size={12} style={{ color: ink.paperSoft }}>
						SERVICES KEEP RUNNING
					</Etch>
				</span>
			</AbsoluteFill>
		</ConsoleFrame>
	);
}
