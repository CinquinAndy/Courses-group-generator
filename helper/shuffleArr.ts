// One student per line: blank lines are ignored, two students may share a first name.
const shuffleArr = (data: string) => {
	const arr = data
		.split('\n')
		.map(line => line.trim())
		.filter(line => line !== '')
	// Fisher-Yates: every order is equally likely, unlike sort() with a random comparator.
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[arr[i], arr[j]] = [arr[j], arr[i]]
	}
	return arr
}

export default shuffleArr
