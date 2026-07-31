import "./styles.css";
import { Composition, Still } from "remotion";
import { FaviconMark } from "./FaviconMark";
import { OgImage } from "./OgImage";
import { WiringLanes } from "./WiringLanes";
import { WiringPatchBay } from "./WiringPatchBay";

export function RemotionRoot() {
	return (
		<>
			{/* PROTOTYPE (wayfinder #18): wiring-video variants, dim out to loop. */}
			<Composition
				id="WiringPatchBay"
				component={WiringPatchBay}
				durationInFrames={450}
				fps={30}
				width={1280}
				height={720}
			/>
			<Composition
				id="WiringLanes"
				component={WiringLanes}
				durationInFrames={450}
				fps={30}
				width={1280}
				height={720}
			/>
			{/* Build-time share/tab assets (wayfinder #21), rendered by
			    plugins/remotion-assets.ts into public/generated/. */}
			<Still id="OgImage" component={OgImage} width={1200} height={630} />
			<Still
				id="FaviconMark"
				component={FaviconMark}
				width={180}
				height={180}
				defaultProps={{ size: 180 }}
			/>
			<Still
				id="Favicon32"
				component={FaviconMark}
				width={32}
				height={32}
				defaultProps={{ size: 32 }}
			/>
		</>
	);
}
