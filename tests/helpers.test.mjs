// Unit tests of the group maker: shuffling the list, then cutting it into groups.
// Node reads the TypeScript helpers directly. Only made-up names here: the repository is public.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import chunkArr from '../helper/chunksArr.ts'
import shuffleArr from '../helper/shuffleArr.ts'

const names = count => Array.from({ length: count }, (_, index) => `eleve-${index + 1}`)
const sorted = list => [...list].sort()

test('every student comes out of the shuffle exactly once', () => {
	const list = names(26)
	assert.deepEqual(sorted(shuffleArr(list.join('\n'))), sorted(list))
})

test('two students with the same first name are both kept', () => {
	assert.deepEqual(sorted(shuffleArr('A\nB\nA')), ['A', 'A', 'B'])
})

test('blank lines, spaces around a name and Windows line endings are ignored', () => {
	assert.deepEqual(sorted(shuffleArr('\nA\n\n  B  \r\nC\r\n   \nD\n')), ['A', 'B', 'C', 'D'])
})

test('an empty list gives no student and no group', () => {
	assert.deepEqual(shuffleArr(''), [])
	assert.deepEqual(shuffleArr(' \n\n'), [])
	assert.deepEqual(chunkArr([], 3), [])
})

test('the groups are as many as asked, and their sizes differ by at most 1', () => {
	for (let students = 1; students <= 30; students++) {
		for (let groups = 1; groups <= students; groups++) {
			const list = names(students)
			const teams = chunkArr(list, groups)
			const sizes = teams.map(team => team.length)
			const what = `${students} students in ${groups} groups`
			assert.equal(teams.length, groups, what)
			assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, what)
			assert.deepEqual(teams.flat(), list, what)
		}
	}
})

test('an odd number of groups still ends, without losing anyone', () => {
	const list = names(7)
	// None, a decimal number, more groups than students.
	for (const groups of [0, 0.5, 2.5, 12]) {
		assert.deepEqual(chunkArr(list, groups).flat(), list, `${groups} groups`)
	}
})

test('the shuffle is fair', () => {
	// 26 students in 7 groups: two given students are together in 36 pairs out of 325, 11.1 %.
	// Over 20 000 draws the standard deviation is 0.2 point, so the margin leaves no random failure.
	// sort(() => 0.5 - Math.random()) gave about 19 % for the first two of the list.
	const list = names(26)
	const data = list.join('\n')
	const draws = 20_000
	let together = 0
	for (let draw = 0; draw < draws; draw++) {
		const teams = chunkArr(shuffleArr(data), 7)
		if (teams.some(team => team.includes(list[0]) && team.includes(list[1]))) together++
	}
	const share = together / draws
	assert.ok(share > 0.09 && share < 0.13, `the first two students are together in ${(share * 100).toFixed(1)} % of draws`)
})
