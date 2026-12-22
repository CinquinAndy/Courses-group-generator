import { test as base, expect } from '@playwright/test'

const umami = 'https://umami.wadefade.fr/script.js'

export const test = base.extend({
	// Path of a page that does not exist: the browser logs its 404, the only error allowed.
	missingPath: [null, { option: true }],

	// On every test: no outside call, and no error in the page or in the console.
	noError: [
		async ({ context, page, baseURL, missingPath }, use) => {
			const errors = []
			await context.route(
				url => url.origin !== baseURL,
				route => {
					const url = route.request().url()
					if (url === umami) return route.fulfill({ contentType: 'text/javascript', body: '' })
					errors.push(`outside call: ${url}`)
					return route.abort()
				}
			)
			page.on('pageerror', error => errors.push(`page error: ${error.message}`))
			page.on('console', message => {
				if (message.type() !== 'error') return
				if (missingPath && message.location().url === `${baseURL}${missingPath}`) return
				errors.push(`console: ${message.text()}`)
			})
			await use()
			expect(errors).toEqual([])
		},
		{ auto: true },
	],
})

// Opens a page and waits until React has taken it over: AOS.init() runs in an effect of the
// layout and marks <body>. Before that, a value typed or a click would be lost.
export async function open(page, path) {
	const response = await page.goto(path)
	await expect(page.locator('body'), 'the JavaScript of the page did not start').toHaveAttribute('data-aos-easing')
	return response
}

export const students = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

// Replaces the default list like a paste would. Not fill(): when it fails, Playwright prints the
// start of the field, so real first names, in the public log of the CI.
export async function typeStudents(page) {
	const list = students.join('\n')
	const field = page.locator('[data-cy="itemsInput"]')
	await field.evaluate(element => element.select())
	await page.keyboard.insertText(list)
	const typed = await field.evaluate((element, expected) => element.value === expected, list)
	expect(typed, 'the list of students is replaced').toBe(true)
}

export { expect }
