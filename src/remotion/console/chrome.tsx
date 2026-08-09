// Shared Console chrome for the act videos: bezel frame, etched microlabels,
// LEDs, and load bars — the component vocabulary from identity v2 (#11).
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { fonts, ink } from "./theme";

export function Etch({
	children,
	size = 13,
	style,
}: {
	children: ReactNode;
	size?: number;
	style?: CSSProperties;
}) {
	return (
		<span
			style={{
				fontFamily: fonts.mono,
				fontSize: size,
				fontWeight: 400,
				letterSpacing: "0.22em",
				textTransform: "uppercase",
				color: ink.paperSoft,
				...style,
			}}
		>
			{children}
		</span>
	);
}

export function Led({ size = 11, on = true }: { size?: number; on?: boolean }) {
	return (
		<span
			style={{
				display: "inline-block",
				width: size,
				height: size,
				borderRadius: "50%",
				background: on ? ink.led : ink.ledOff,
				boxShadow: on ? `0 0 ${size}px ${ink.ledGlow}` : "none",
				flexShrink: 0,
			}}
		/>
	);
}

export function LoadBar({ lit, segs = 10 }: { lit: number; segs?: number }) {
	return (
		<div style={{ display: "flex", gap: 4 }}>
			{Array.from({ length: segs }, (_, s) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length static row
					key={s}
					style={{
						flex: 1,
						height: 7,
						borderRadius: 2,
						background: s < lit ? ink.led : ink.ledOff,
						boxShadow: s < lit ? "0 0 5px rgba(59, 210, 59, 0.4)" : "none",
					}}
				/>
			))}
		</div>
	);
}

// No top or bottom bezel bar (matching the live sections): the screen stands
// alone inside the frame and carries the full corner radius itself.
export function ConsoleFrame({ children }: { children: ReactNode }) {
	return (
		<AbsoluteFill style={{ background: ink.bg, fontFamily: fonts.display }}>
			<div
				style={{
					position: "absolute",
					inset: 36,
					background: ink.surface,
					border: `1px solid ${ink.seam}`,
					borderRadius: 16,
					boxShadow: "inset 0 4px 18px rgba(0, 0, 0, 0.6)",
					overflow: "hidden",
				}}
			>
				{children}
			</div>
		</AbsoluteFill>
	);
}
