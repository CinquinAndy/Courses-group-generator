import { expect, open, students, test, typeStudents } from './fixtures.mjs'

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
