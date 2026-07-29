// The test runner reads this file instead of vite.config.ts.
//
// #107 recorded that every `bun run test` printed a ReferenceError from
// node_modules/react/index.js and left it on the table. This file is the fix.
// react/index.js is CommonJS, so `module.exports` at line 6 needs a CJS
// interop. Vitest loads vite.config.ts by default, and the `nitro` and
// `tanstackStart` plugins together stand up a server environment whose module
// runner evaluates that file as ESM. Neither plugin does it alone. The error
// was harmless, all 147 tests passed through it, and that is the problem: real
// noise in front of every run teaches a reader to skip the output.
//
// The test run needs none of the app's server plugins. No test boots the dev
// server, and served-html.test.ts spawns the built .output/server/index.mjs as
// a child process, so it reads the production build rather than a vite
// environment. What the tests do need is here:
//
//   - tsconfigPaths, for the `#/*` imports in every test file.
//   - viteReact, so a component transforms in a test the same way it does in
//     the app. Vite's own transform also reads `jsx: react-jsx` from
//     tsconfig.json and passes, but then the two paths could drift apart.
//
// Keep this file small. A plugin belongs here only when a test needs it.
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [viteReact()],
});
