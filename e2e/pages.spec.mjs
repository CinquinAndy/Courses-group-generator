import { expect, open, test } from './fixtures.mjs'

const pages = [
	{ path: '/', heading: 'Élèves' },
	{ path: '/how-to-use', heading: 'Comment Utiliser' },
]

async function expectNoOverflow(page) {
	const overflow = await page.evaluate(() => {
		const { scrollWidth, clientWidth } = document.documentElement
		return scrollWidth - clientWidth
	})
	expect(overflow, 'pixels out of the screen on the right').toBeLessThanOrEqual(0)
}

for (const { path, heading } of pages) {
	test(`${path} opens`, async ({ page }) => {
		const response = await open(page, path)
		expect(response.status()).toBe(200)
		await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
		await expectNoOverflow(page)
	})

	// The blocks start with an opacity of 0, which toBeVisible() does not see.
	test(`${path} shows its animated blocks`, async ({ page }) => {
		await open(page, path)
		expect(await page.locator('main [data-aos]').count()).toBeGreaterThan(0)
		for (const block of await page.locator('[data-aos]').all()) {
			await block.evaluate(element => element.scrollIntoView({ block: 'center' }))
			await expect(block).toHaveCSS('opacity', '1')
		}
	})

	// The year of the footer is written at build time: the site must survive the 1st of January.
	test(`${path} opens a year after the build`, async ({ page }) => {
		const nextYear = new Date()
		nextYear.setFullYear(nextYear.getFullYear() + 1)
		await page.clock.install({ time: nextYear })
		await open(page, path)
		expect(await page.evaluate(() => new Date().getFullYear())).toBe(nextYear.getFullYear())
		await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
	})
}

test.describe('missing page', () => {
	const missingPath = '/this-page-does-not-exist'
	test.use({ missingPath })

	test('a missing page answers 404 inside the layout', async ({ page }) => {
		const response = await open(page, missingPath)
		expect(response.status()).toBe(404)
		await expect(page.getByRole('heading', { name: '404' })).toBeVisible()
		await expect(page.getByRole('link', { name: 'Générateur' })).toBeVisible()
		await expectNoOverflow(page)
	})
})

test('the daisyUI theme colours the main button', async ({ page }) => {
	await open(page, '/')
	await expect(page.locator('.btn-primary')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})

test('the icons of the pages and of the manifest are images', async ({ page, request }) => {
	await open(page, '/')
	const icons = await page
		.locator('head link[rel~="icon"], head link[rel="apple-touch-icon"]')
		.evaluateAll(links => links.map(link => link.getAttribute('href')))
	const manifest = await (await request.get('/site.webmanifest')).json()
	icons.push(...manifest.icons.map(icon => icon.src))
	expect(icons.length).toBeGreaterThanOrEqual(6)
	for (const icon of icons) {
		const response = await request.get(icon)
		expect(response.status(), icon).toBe(200)
		expect(response.headers()['content-type'], icon).toMatch(/^image\//)
	}
})
