import { expect, open, test } from './fixtures.mjs'

const students = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

// Replaces the default list like a paste would. Not fill(): when it fails, Playwright prints the
// start of the field, so real first names, in the public log of the CI.
async function typeStudents(page) {
	const list = students.join('\n')
	const field = page.locator('[data-cy="itemsInput"]')
	await field.evaluate(element => element.select())
	await page.keyboard.insertText(list)
	const typed = await field.evaluate((element, expected) => element.value === expected, list)
	expect(typed, 'the list of students is replaced').toBe(true)
}

async function expectGroups(page, sizes) {
	const groups = page.locator('[data-cy="team"]')
	await expect(groups).toHaveCount(sizes.length)
	const teams = await groups.evaluateAll(cards =>
		cards.map(card => [...card.querySelectorAll('li')].map(item => item.textContent))
	)
	expect(teams.map(team => team.length)).toEqual(sizes)
	// Compared here and not by expect(): on a failure the names would be printed in the public log.
	const everyone = teams.flat().sort().join() === students.join()
	expect(everyone, 'each student is in one group, once').toBe(true)
}

test('a class is split into groups, again, then cleared', async ({ page }) => {
	await open(page, '/')
	const create = page.getByRole('button', { name: 'Créer les groupes' })
	await typeStudents(page)

	await page.getByLabel('Groupes').fill('3')
	await create.click()
	await expectGroups(page, [3, 2, 2])

	// Same number of groups: the order may or may not change, the rules hold.
	await create.click()
	await expectGroups(page, [3, 2, 2])

	// Another number: proves that a new click does replace the groups on screen.
	await page.getByLabel('Groupes').fill('2')
	await create.click()
	await expectGroups(page, [4, 3])

	await page.getByRole('button', { name: 'Supprimer tout' }).click()
	await expect(page.locator('[data-cy="team"]')).toHaveCount(0)
})
