// Shared loop-video mount per issue-15: the approved wiring loop rendered to
// video at build, mounted below the section copy in console-glass framing (the
// compositions carry their own bezel chrome inside the frame, so the web
// glass stays a plain mount — no captions, no SIMULATED etch).
//
// #85 replaced the issue-15 autoplay-on-intersection: the loop rests on its
// poster frame and plays only when the reader asks for it, so the page has one
// thing moving on its own instead of six. The overlay button covers the media
// and toggles play/pause. prefers-reduced-motion still swaps the video for the
// claim-carrying static frame.
import { useRef, useState } from "react";
import { usePrefersReducedMotion } from "#/components/landing/use-prefers-reduced-motion";

export function LoopAnchor({
	src,
	poster,
	reducedSrc,
	label,
	stopAtEnd = false,
}: {
	src: string;
	poster: string;
	reducedSrc: string;
	label: string;
	// Play once and hold the last frame so the reader can examine the end
	// state (the patch-bay video); default keeps the looping behavior.
	stopAtEnd?: boolean;
}) {
	const reduced = usePrefersReducedMotion();
	const videoRef = useRef<HTMLVideoElement>(null);
	const [playing, setPlaying] = useState(false);

	if (reduced) {
		return (
			<div className="lp-anchor">
				<img className="lp-anchor-media" src={reducedSrc} alt={label} />
			</div>
		);
	}

	const toggle = () => {
		const video = videoRef.current;
		if (!video) return;
		if (video.paused) {
			video.play().catch(() => {});
		} else {
			video.pause();
		}
	};

	return (
		<div className="lp-anchor">
			<div className="lp-anchor-stage">
				<video
					className="lp-anchor-media"
					ref={videoRef}
					src={src}
					poster={poster}
					preload="metadata"
					muted
					loop={!stopAtEnd}
					playsInline
					aria-label={label}
					onPlay={() => setPlaying(true)}
					onPause={() => setPlaying(false)}
				/>
				<button
					type="button"
					className={`lp-anchor-toggle${playing ? " lp-anchor-toggle-playing" : ""}`}
					onClick={toggle}
					aria-label={playing ? `Pause: ${label}` : `Play: ${label}`}
				>
					<span className="lp-etch lp-anchor-cap" aria-hidden="true">
						{playing ? "II PAUSE" : "▶ PLAY"}
					</span>
				</button>
			</div>
		</div>
	);
}
