import { expect, open, test } from './fixtures.mjs'

test('the menu leads to "how to use"', async ({ page }) => {
	await open(page, '/')
	const link = page.locator('.dropdown-content').getByRole('link', { name: 'Comment utiliser' })
	await expect(link).toBeHidden()
	await page.locator('[data-cy="dropdownBtn"]').tap()
	await link.tap()
	await expect(page).toHaveURL('/how-to-use')
	await expect(page.getByRole('heading', { name: 'Comment Utiliser', exact: true })).toBeVisible()
})
