// Browser tests on the built app, started like production.
// Needs a build first:  bun run build && bun run test:e2e
import { defineConfig, devices } from '@playwright/test'

const port = 3187
const origin = `http://127.0.0.1:${port}`

export default defineConfig({
	testDir: 'e2e',
	forbidOnly: Boolean(process.env.CI),
	// No retry: an unstable test must be seen and fixed.
	retries: 0,
	workers: 1,
	// The repository is public and the default list holds first names: nothing is recorded.
	reporter: 'list',
	use: { baseURL: origin, trace: 'off', screenshot: 'off', video: 'off' },
	projects: [
		{
			name: 'bureau',
			testIgnore: 'mobile.spec.mjs',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
		},
		{ name: 'mobile', use: { ...devices['Pixel 7'] } },
	],
	webServer: {
		command: `bun run start -p ${port} -H 127.0.0.1`,
		url: `${origin}/api/health`,
		reuseExistingServer: false,
		env: { NEXT_TELEMETRY_DISABLED: '1' },
	},
})
