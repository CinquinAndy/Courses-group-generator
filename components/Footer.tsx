import Link from 'next/link'

export default function Footer() {
	return (
		<footer className="mx-auto p-6 text-center text-base-content">
			{/* The pages are prerendered: the server HTML keeps the year of the last build, the browser has its own. */}
			<p className="text-sm font-medium" suppressHydrationWarning>
				© {new Date().getFullYear()}{' '}
				<Link href={'https://andy-cinquin.fr'} className={'underline'}>
					Andy Cinquin
				</Link>
			</p>
			<p className="text-xs">
				Developed & Designed with ❤️ 🐝<Link href={'https://forhives.fr'}>ForHives co-founders</Link>
			</p>
		</footer>
	)
}
