const isDev = process.env.NODE_ENV === 'development'

// Umami analytics, loaded in components/Layout.tsx: the only third-party origin the site talks to.
const umami = 'https://umami.wadefade.fr'

// The pages are prerendered, so there is no per-request nonce: the inline bootstrap script
// written by Next.js needs 'unsafe-inline'. Everything else is limited to the site itself.
const contentSecurityPolicy = [
	"default-src 'self'",
	`script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} ${umami}`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob:",
	"font-src 'self' data:",
	`connect-src 'self' ${umami}${isDev ? ' ws:' : ''}`,
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
	{ key: 'Content-Security-Policy', value: contentSecurityPolicy },
	{ key: 'Strict-Transport-Security', value: 'max-age=31536000' },
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'DENY' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	// Do not advertise the framework in an "x-powered-by" header.
	poweredByHeader: false,
	// The app does not use next/image: closing the optimizer makes /_next/image answer 404
	// instead of decoding images on the server. Remove this line if next/image is adopted.
	images: { unoptimized: true },
	async headers() {
		return [{ source: '/:path*', headers: securityHeaders }]
	},
}

module.exports = nextConfig
