// Checks on the production server that the image optimizer stays closed.
// Needs a build first:  bun run build && node --test tests/image-optimizer.test.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const built = existsSync(join(root, '.next', 'BUILD_ID'))
const skip = built ? false : 'no build found, run "bun run build" first'

let server
let origin

function freePort() {
	return new Promise((resolve, reject) => {
		const probe = createServer()
		probe.once('error', reject)
		probe.listen(0, '127.0.0.1', () => {
			const { port } = probe.address()
			probe.close(() => resolve(port))
		})
	})
}

async function waitUntilReady(url, timeoutMs = 30_000) {
	const deadline = Date.now() + timeoutMs
	while (Date.now() < deadline) {
		try {
			await fetch(url)
			return
		} catch {
			await new Promise(resolve => setTimeout(resolve, 200))
		}
	}
	throw new Error(`the server did not answer on ${url} within ${timeoutMs} ms`)
}

before(async () => {
	if (!built) return
	const port = await freePort()
	origin = `http://127.0.0.1:${port}`
	server = spawn(
		process.execPath,
		[join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', '127.0.0.1'],
		{ cwd: root, stdio: 'ignore', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } }
	)
	await waitUntilReady(origin)
})

after(() => {
	server?.kill()
})

test('the home page is served', { skip }, async () => {
	const response = await fetch(`${origin}/`)
	assert.equal(response.status, 200)
})

test('the image optimizer endpoint is closed', { skip }, async () => {
	// A local image that the optimizer would accept if it were enabled.
	const response = await fetch(`${origin}/_next/image?url=%2Fandroid-chrome-192x192.png&w=64&q=75`)
	assert.equal(response.status, 404)
})
