/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	// The app does not use next/image: closing the optimizer makes /_next/image answer 404
	// instead of decoding images on the server. Remove this line if next/image is adopted.
	images: { unoptimized: true },
}

module.exports = nextConfig
