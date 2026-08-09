// PROTOTYPE (wayfinder #18) — wiring video, variant A "Patch bay".
// The rack starts as four empty slots. A UI-like deploy strip (project
// name, service pills, a DEPLOY button) drives the story: deploy 1
// (my-saas) selects all four pills, each service boots into its slot,
// wires to the app, and checks its chip. Deploy 2 (side-gig) selects
// email + analytics only: both already run, so both wires reattach fast
// and each service box keeps a persistent REUSED badge, a green border,
// and a project counter. 450 frames @ 30fps. No dim-out: the video
// holds its last frame so the reader can examine the end state, and the
// poster is frame 0 (the empty board).
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ConsoleFrame, Etch, Led } from "./console/chrome";
import { fonts, ink } from "./console/theme";

const SERVICES = [
	{ id: "auth", provider: "BETTER-AUTH" },
	{ id: "db", provider: "CONVEX" },
	{ id: "email", provider: "POSTMARK" },
	{ id: "analytics", provider: "UMAMI" },
];

// Timeline anchors (frames @ 30fps)
const RAIL_IN = 0;
const STRIP_IN = 8;
const SEL1 = [26, 36, 46, 56]; // pills light one by one
const PRESS1 = 72; // DEPLOY button press
const APP1_IN = 82;
const BOOT1 = [94, 128, 162, 196]; // one boot per selected service
const BOOT_DUR = 20; // STARTING blink before the LED goes green
const WIRE_DRAW = 14;
const LIVE1 = 238;
const PHASE2 = 268; // strip flips to side-gig, pills reset
const SEL2_EMAIL = 282;
const SEL2_AN = 292;
const PRESS2 = 306;
const APP2_IN = 316;
const WIRE_EMAIL2 = 328; // reuse: fast
const WIRE_AN2 = 342; // reuse: fast
const REUSE_DRAW = 8;
const LIVE2 = 362;

// Layout (px inside the console surface, ~1208×648)
const RAIL_X = 36;
const RAIL_W = 360;
const SLOT_H = 100;
const SLOT_GAP = 18;
const RAIL_Y = 158;
const APP_X = 744;
const APP_W = 428;
const APP1_Y = 158;
const APP2_Y = 408;
const APP_H = 204;

function slotY(i: number) {
	return RAIL_Y + i * (SLOT_H + SLOT_GAP);
}

function clamp01(frame: number, at: number, dur: number) {
	return interpolate(frame, [at, at + dur], [0, 1], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});
}

function enterAt(frame: number, at: number) {
	const t = interpolate(frame, [at, at + 10], [0, 1], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
		easing: Easing.out(Easing.cubic),
	});
	return { opacity: t, transform: `translateY(${(1 - t) * 10}px)` };
}

function flash(frame: number, at: number, dur = 14) {
	if (frame < at || frame >= at + dur) return 0;
	return 1 - (frame - at) / dur;
}

function ServiceModule({
	frame,
	provider,
	kind,
	bootAt,
	projectAts,
	reusedAt,
}: {
	frame: number;
	provider: string;
	kind: string;
	bootAt: number;
	// Frames where a wire from this module lands; drives the flash and the
	// project counter, so the box itself shows how many apps reuse it.
	projectAts: number[];
	// When a second project reattaches: the box keeps a green border and a
	// REUSED badge from this frame on, so the state stays readable at rest.
	reusedAt?: number;
}) {
	const hit = projectAts.reduce((a, f) => Math.max(a, flash(frame, f, 12)), 0);
	const isBooting = frame < bootAt + BOOT_DUR;
	const blink = Math.floor(frame / 8) % 2 === 0;
	const projects = projectAts.filter((f) => frame >= f).length;
	const reused = reusedAt !== undefined && frame >= reusedAt;
	const reusedPop = reusedAt === undefined ? 0 : clamp01(frame, reusedAt, 8);
	const border = reused
		? `rgba(88, 232, 92, ${0.55 + 0.45 * hit})`
		: hit > 0
			? `rgba(88, 232, 92, ${0.25 + 0.5 * hit})`
			: ink.seam;
	return (
		<div
			style={{
				position: "absolute",
				inset: 0,
				background: ink.panel,
				border: `${reused ? 2 : 1}px solid ${border}`,
				boxShadow: reused
					? `0 0 ${14 + 10 * hit}px rgba(88, 232, 92, 0.18)`
					: "none",
				borderRadius: 14,
				padding: "16px 22px",
				display: "flex",
				flexDirection: "column",
				justifyContent: "center",
				gap: 10,
				...enterAt(frame, bootAt),
			}}
		>
			<span style={{ display: "flex", alignItems: "center", gap: 12 }}>
				{isBooting ? (
					<span
						style={{
							width: 11,
							height: 11,
							borderRadius: "50%",
							background: blink ? ink.amber : ink.ledOff,
							boxShadow: blink ? `0 0 11px ${ink.amberGlow}` : "none",
							flexShrink: 0,
						}}
					/>
				) : (
					<Led size={11} />
				)}
				<span style={{ fontSize: 23, fontWeight: 700, color: ink.paper }}>
					{provider}
				</span>
				{reused && (
					<span
						style={{
							border: `1px solid ${ink.green}`,
							borderRadius: 7,
							padding: "3px 9px",
							background: "rgba(88, 232, 92, 0.12)",
							opacity: reusedPop,
						}}
					>
						<Etch size={11} style={{ color: ink.green }}>
							REUSED
						</Etch>
					</span>
				)}
				<span style={{ marginLeft: "auto" }}>
					<Etch size={12} style={isBooting ? { color: ink.amber } : undefined}>
						{isBooting ? "STARTING" : "UP"}
					</Etch>
				</span>
			</span>
			<span style={{ display: "flex", alignItems: "center" }}>
				<Etch size={12} style={{ opacity: 0.75 }}>
					{kind}
				</Etch>
				{projects > 0 && (
					<span style={{ marginLeft: "auto" }}>
						<Etch
							size={12}
							style={{
								color: ink.green,
								textShadow: `0 0 ${8 * hit}px ${ink.greenGlow}`,
							}}
						>
							{projects === 1 ? "→ 1 PROJECT" : `→ ${projects} PROJECTS`}
						</Etch>
					</span>
				)}
			</span>
		</div>
	);
}

function EmptySlot({ frame, bootAt }: { frame: number; bootAt: number }) {
	return (
		<div
			style={{
				position: "absolute",
				inset: 0,
				border: `1px dashed ${ink.seam}`,
				borderRadius: 14,
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				gap: 12,
				opacity: clamp01(frame, RAIL_IN, 10) * (1 - clamp01(frame, bootAt, 6)),
			}}
		>
			<Led size={11} on={false} />
			<Etch size={12}>SLOT · EMPTY</Etch>
		</div>
	);
}

type Wire = {
	fromSlot: number;
	toApp: 1 | 2;
	lane: number; // vertical slot on the app edge
	at: number;
	draw: number;
	tag?: string;
};

const WIRES: Wire[] = [
	{ fromSlot: 0, toApp: 1, lane: 0, at: BOOT1[0] + BOOT_DUR, draw: WIRE_DRAW },
	{ fromSlot: 1, toApp: 1, lane: 1, at: BOOT1[1] + BOOT_DUR, draw: WIRE_DRAW },
	{ fromSlot: 2, toApp: 1, lane: 2, at: BOOT1[2] + BOOT_DUR, draw: WIRE_DRAW },
	{ fromSlot: 3, toApp: 1, lane: 3, at: BOOT1[3] + BOOT_DUR, draw: WIRE_DRAW },
	{
		fromSlot: 2,
		toApp: 2,
		lane: 0,
		at: WIRE_EMAIL2,
		draw: REUSE_DRAW,
		tag: "REUSED · NO SETUP",
	},
	{
		fromSlot: 3,
		toApp: 2,
		lane: 1,
		at: WIRE_AN2,
		draw: REUSE_DRAW,
		tag: "REUSED · NO SETUP",
	},
];

function wireGeometry(w: Wire) {
	const y1 = slotY(w.fromSlot) + SLOT_H / 2;
	const appY = w.toApp === 1 ? APP1_Y : APP2_Y;
	const y2 = appY + 56 + w.lane * 32;
	const x1 = RAIL_X + RAIL_W;
	const x2 = APP_X;
	return { x1, y1, x2, y2 };
}

function Wires({ frame }: { frame: number }) {
	return (
		<svg
			role="img"
			aria-label="Service wiring"
			style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
		>
			{WIRES.map((w) => {
				const t = clamp01(frame, w.at, w.draw);
				if (t <= 0) return null;
				const { x1, y1, x2, y2 } = wireGeometry(w);
				const hit = flash(frame, w.at + w.draw, 16);
				const reuse = w.toApp === 2;
				return (
					<g key={`${w.fromSlot}-${w.toApp}`}>
						<path
							d={`M ${x1} ${y1} C ${x1 + 170} ${y1}, ${x2 - 170} ${y2}, ${x2} ${y2}`}
							fill="none"
							stroke={ink.green}
							strokeWidth={reuse ? 3 : 2}
							opacity={(reuse ? 0.55 : 0.4) + 0.35 * hit}
							pathLength={1}
							strokeDasharray={1}
							strokeDashoffset={1 - t}
						/>
						{t >= 1 && (
							<circle
								cx={x2}
								cy={y2}
								r={5 + 3 * hit}
								fill={ink.green}
								opacity={0.7 + 0.3 * hit}
							/>
						)}
					</g>
				);
			})}
		</svg>
	);
}

function WireTags({ frame }: { frame: number }) {
	return (
		<>
			{WIRES.filter((w) => w.tag).map((w) => {
				const { x1, y1, x2, y2 } = wireGeometry(w);
				const on = clamp01(frame, w.at + w.draw, 8);
				if (on <= 0) return null;
				return (
					<span
						key={`${w.fromSlot}-${w.toApp}`}
						style={{
							position: "absolute",
							left: (x1 + x2) / 2,
							top: (y1 + y2) / 2 - 11,
							transform: "translateX(-50%)",
							background: ink.surface,
							border: `1px solid rgba(88, 232, 92, 0.45)`,
							borderRadius: 7,
							padding: "3px 10px",
							opacity: on,
						}}
					>
						<Etch size={11} style={{ color: ink.green }}>
							{w.tag}
						</Etch>
					</span>
				);
			})}
		</>
	);
}

function AppCard({
	frame,
	name,
	url,
	at,
	liveAt,
	chips,
	chipAts,
	y,
}: {
	frame: number;
	name: string;
	url: string;
	at: number;
	liveAt: number;
	chips: string[];
	chipAts: number[];
	y: number;
}) {
	const live = frame >= liveAt;
	const liveHit = flash(frame, liveAt, 16);
	return (
		<div
			style={{
				position: "absolute",
				left: APP_X,
				top: y,
				width: APP_W,
				height: APP_H,
				background: ink.panel,
				border: `1px solid ${ink.seam}`,
				borderRadius: 16,
				padding: "20px 26px",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				...enterAt(frame, at),
			}}
		>
			<div style={{ display: "flex", alignItems: "center", gap: 13 }}>
				<Led size={13} on={live} />
				<span style={{ fontSize: 27, fontWeight: 700, color: ink.paper }}>
					{name}
				</span>
				<span style={{ marginLeft: "auto" }}>
					<Etch
						size={12}
						style={
							live
								? {
										color: ink.green,
										textShadow: `0 0 ${8 * liveHit}px ${ink.greenGlow}`,
									}
								: { color: ink.amber }
						}
					>
						{live ? "LIVE · UP 0M" : "WIRING"}
					</Etch>
				</span>
			</div>
			<span style={{ fontFamily: fonts.mono, fontSize: 16, color: ink.green }}>
				{url}
			</span>
			<div style={{ display: "flex", gap: 12 }}>
				{chips.map((c, i) => {
					const pop = clamp01(frame, chipAts[i], 6);
					return (
						<span
							key={c}
							style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}
						>
							<span
								style={{
									width: 24,
									height: 24,
									borderRadius: 7,
									border: `1px solid ${ink.seam}`,
									background: ink.displayBg,
									boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.6)",
									color: ink.green,
									fontSize: 15,
									lineHeight: "22px",
									textAlign: "center",
									textShadow: `0 0 6px ${ink.greenGlow}`,
								}}
							>
								<span style={{ opacity: pop }}>✓</span>
							</span>
							<Etch size={11}>{c}</Etch>
						</span>
					);
				})}
			</div>
		</div>
	);
}

// The deploy strip as plain UI (no terminal): project name on the left,
// one pill per service, a DEPLOY button that presses, and a status etch
// after each deploy goes live.
function DeployStrip({ frame }: { frame: number }) {
	const second = frame >= PHASE2;
	const name = second ? "side-gig" : "my-saas";
	const nameIn = second ? PHASE2 : STRIP_IN;
	const selAts: (number | null)[] = second
		? [null, null, SEL2_EMAIL, SEL2_AN]
		: [SEL1[0], SEL1[1], SEL1[2], SEL1[3]];
	const pressAt = second ? PRESS2 : PRESS1;
	const pressed = flash(frame, pressAt, 10);
	const deploying = frame >= pressAt && frame < (second ? LIVE2 : LIVE1);
	const status = second
		? frame >= LIVE2
			? { text: "LIVE · 2/2 REUSED", color: ink.green }
			: null
		: frame >= LIVE1
			? { text: "LIVE · 4 STARTED", color: ink.green }
			: null;

	return (
		<div
			style={{
				position: "absolute",
				top: 28,
				left: RAIL_X,
				right: 36,
				height: 92,
				display: "flex",
				alignItems: "center",
				gap: 26,
				background: ink.panel,
				border: `1px solid ${ink.seam}`,
				borderRadius: 14,
				padding: "0 26px",
				...enterAt(frame, STRIP_IN),
			}}
		>
			<span
				style={{
					display: "flex",
					flexDirection: "column",
					gap: 4,
					minWidth: 170,
					...enterAt(frame, nameIn),
				}}
			>
				<Etch size={11} style={{ opacity: 0.75 }}>
					NEW PROJECT
				</Etch>
				<span style={{ fontSize: 26, fontWeight: 700, color: ink.paper }}>
					{name}
				</span>
			</span>
			<span style={{ display: "flex", gap: 12, flex: 1 }}>
				{SERVICES.map((s, i) => {
					const at = selAts[i];
					const on = at !== null && frame >= at;
					const pop = at === null ? 0 : flash(frame, at, 10);
					return (
						<span
							key={s.id}
							style={{
								border: `1px solid ${on ? `rgba(88, 232, 92, ${0.5 + 0.5 * pop})` : ink.seam}`,
								background: on ? "rgba(88, 232, 92, 0.1)" : ink.displayBg,
								borderRadius: 999,
								padding: "8px 18px",
								opacity: second && !on && frame >= PHASE2 ? 0.45 : 1,
							}}
						>
							<Etch
								size={12}
								style={on ? { color: ink.green } : { opacity: 0.7 }}
							>
								{s.id}
							</Etch>
						</span>
					);
				})}
			</span>
			{status ? (
				<span style={{ opacity: clamp01(frame, second ? LIVE2 : LIVE1, 6) }}>
					<Etch
						size={13}
						style={{
							color: status.color,
							textShadow: `0 0 7px ${ink.greenGlow}`,
						}}
					>
						{status.text}
					</Etch>
				</span>
			) : (
				<span
					style={{
						border: `1px solid ${deploying || pressed > 0 ? ink.green : ink.seam}`,
						background:
							pressed > 0
								? `rgba(88, 232, 92, ${0.1 + 0.2 * pressed})`
								: ink.displayBg,
						borderRadius: 10,
						padding: "12px 24px",
						transform: pressed > 0 ? "translateY(1px)" : "none",
					}}
				>
					<Etch
						size={13}
						style={deploying ? { color: ink.green } : { color: ink.paper }}
					>
						{deploying ? "DEPLOYING…" : "DEPLOY"}
					</Etch>
				</span>
			)}
		</div>
	);
}

export function WiringPatchBay() {
	const frame = useCurrentFrame();

	return (
		<ConsoleFrame>
			<AbsoluteFill>
				<DeployStrip frame={frame} />

				<span
					style={{
						position: "absolute",
						left: RAIL_X + 2,
						top: RAIL_Y - 26,
						...enterAt(frame, RAIL_IN),
					}}
				>
					<Etch size={12}>SERVICES</Etch>
				</span>
				<span
					style={{
						position: "absolute",
						left: APP_X + 2,
						top: RAIL_Y - 26,
						...enterAt(frame, RAIL_IN),
					}}
				>
					<Etch size={12}>PROJECTS</Etch>
				</span>

				<div
					style={{
						position: "absolute",
						left: RAIL_X,
						top: RAIL_Y,
						width: RAIL_W,
					}}
				>
					{SERVICES.map((s, i) => (
						<div
							key={s.id}
							style={{
								position: "absolute",
								top: i * (SLOT_H + SLOT_GAP),
								height: SLOT_H,
								left: 0,
								right: 0,
							}}
						>
							<EmptySlot frame={frame} bootAt={BOOT1[i]} />
							{frame >= BOOT1[i] && (
								<ServiceModule
									frame={frame}
									provider={s.provider}
									kind={s.id.toUpperCase()}
									bootAt={BOOT1[i]}
									projectAts={WIRES.filter((w) => w.fromSlot === i).map(
										(w) => w.at + w.draw,
									)}
									reusedAt={(() => {
										const w = WIRES.find(
											(w) => w.fromSlot === i && w.toApp === 2,
										);
										return w ? w.at + w.draw : undefined;
									})()}
								/>
							)}
						</div>
					))}
				</div>

				<Wires frame={frame} />
				<WireTags frame={frame} />

				{frame >= APP1_IN && (
					<AppCard
						frame={frame}
						name="my-saas"
						url="https://my-saas.example.dev"
						at={APP1_IN}
						liveAt={LIVE1}
						chips={["auth", "db", "email", "analytics"]}
						chipAts={WIRES.filter((w) => w.toApp === 1).map(
							(w) => w.at + w.draw,
						)}
						y={APP1_Y}
					/>
				)}
				{frame < APP2_IN && (
					<div
						style={{
							position: "absolute",
							left: APP_X,
							top: APP2_Y,
							width: APP_W,
							height: APP_H,
							border: `1px dashed ${ink.seam}`,
							borderRadius: 16,
							display: "flex",
							flexDirection: "column",
							alignItems: "center",
							justifyContent: "center",
							gap: 12,
							opacity:
								clamp01(frame, RAIL_IN, 10) *
								(1 - clamp01(frame, APP2_IN - 6, 6)),
						}}
					>
						<Led size={11} on={false} />
						<Etch size={12}>BAY · EMPTY</Etch>
					</div>
				)}
				{frame >= APP2_IN && (
					<AppCard
						frame={frame}
						name="side-gig"
						url="https://side-gig.example.dev"
						at={APP2_IN}
						liveAt={LIVE2}
						chips={["email", "analytics"]}
						chipAts={WIRES.filter((w) => w.toApp === 2).map(
							(w) => w.at + w.draw,
						)}
						y={APP2_Y}
					/>
				)}
			</AbsoluteFill>
		</ConsoleFrame>
	);
}
