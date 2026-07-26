import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { fixRolldownExportAll } from "./plugins/fix-rolldown-exportall";
import { remotionAssets } from "./plugins/remotion-assets";

const config = defineConfig({
	resolve: { tsconfigPaths: true },
	server: {
		// Preview links are served over the tailnet by Tailscale Serve, which
		// preserves the original Host header (`<box>.<tailnet>.ts.net`). Vite's
		// host check rejects it otherwise, so a preview renders as
		// "Blocked request" instead of the page.
		allowedHosts: [".ts.net"],
	},
	plugins: [
		fixRolldownExportAll(),
		remotionAssets(),
		devtools(),
		nitro({ rollupConfig: { external: [/^@sentry\//] } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
	],
});

export default config;
