// Smoke test: starts the built app the way production does ("next start") and checks that
// the main pages answer 200 with their expected content, without any server error.
// Needs a build first:  bun run build && bun run test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

let server
let origin
let serverOutput = ''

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
	throw new Error(`the server did not answer on ${url} within ${timeoutMs} ms\n${serverOutput}`)
}

async function get(path) {
	const response = await fetch(`${origin}${path}`)
	return { response, body: await response.text() }
}

// Says what is missing without printing the whole page in the CI log.
function assertHas(body, pattern, what) {
	assert.ok(pattern.test(body), `${what} is missing from the page`)
}

before(async () => {
	// No silent skip here: without a build this test must fail, not pass.
	assert.ok(existsSync(join(root, '.next', 'BUILD_ID')), 'no build found, run "bun run build" first')
	const port = await freePort()
	origin = `http://127.0.0.1:${port}`
	server = spawn(
		process.execPath,
		[join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', '127.0.0.1'],
		{ cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } }
	)
	server.stdout.on('data', chunk => {
		serverOutput += chunk
	})
	server.stderr.on('data', chunk => {
		serverOutput += chunk
	})
	await waitUntilReady(`${origin}/api/health`)
})

after(() => {
	server?.kill()
})

test('the health route answers 200', async () => {
	const { response, body } = await get('/api/health')
	assert.equal(response.status, 200)
	assert.deepEqual(JSON.parse(body), { status: 'ok' })
})

test('the home page shows the form', async () => {
	const { response, body } = await get('/')
	assert.equal(response.status, 200)
	assert.match(response.headers.get('content-type') ?? '', /text\/html/)
	assertHas(body, /<title[^>]*>Générateur de groupe<\/title>/, 'the title')
	assertHas(body, /href="\/how-to-use"/, 'the link to "how to use"')
	// The two inputs are filled from the store: a list of students and 7 groups.
	assertHas(body, /<textarea[^>]*data-cy="itemsInput"[^>]*>[^<]+<\/textarea>/, 'the list of students')
	assertHas(body, /<input[^>]*data-cy="groupsInput"[^>]*value="7"/, 'the number of groups')
	assertHas(body, /Créer les groupes/, 'the "create groups" button')
	assertHas(body, /Supprimer tout/, 'the "clear all" button')
})

test('the "how to use" page shows its three steps', async () => {
	const { response, body } = await get('/how-to-use')
	assert.equal(response.status, 200)
	assertHas(body, /Comment Utiliser/, 'the heading')
	assertHas(body, /1\. Ajouter un élément/, 'step 1')
	assertHas(body, /2\. Combien de groupes/, 'step 2')
	assertHas(body, /3\. Générer/, 'step 3')
})

test('the scripts and the stylesheet of the home page are served', async () => {
	const { body } = await get('/')
	const assets = [...body.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g)].map(match => match[1])
	assert.ok(
		assets.some(asset => asset.endsWith('.js')),
		'no script found in the page'
	)
	assert.ok(
		assets.some(asset => asset.endsWith('.css')),
		'no stylesheet found in the page'
	)
	for (const asset of new Set(assets)) {
		const { response, body: content } = await get(asset)
		assert.equal(response.status, 200, asset)
		assert.match(response.headers.get('content-type') ?? '', asset.endsWith('.js') ? /javascript/ : /text\/css/, asset)
		assert.ok(content.length > 0, `${asset} is empty`)
	}
})

test('the files of public/ are served', async () => {
	for (const path of ['/favicon.ico', '/site.webmanifest', '/apple-touch-icon.png']) {
		const { response } = await get(path)
		assert.equal(response.status, 200, path)
	}
})

test('a missing page answers 404, not a server error', async () => {
	const { response } = await get('/this-page-does-not-exist')
	assert.equal(response.status, 404)
})

// Keep this test last: it reads what the server wrote while answering the requests above.
test('the server logged no error', () => {
	const errors = serverOutput.split('\n').filter(line => /⨯|\berror\b|unhandled/i.test(line))
	assert.deepEqual(errors, [])
})
