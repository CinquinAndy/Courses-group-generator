import type { NextApiRequest, NextApiResponse } from 'next'

// Health check for the hosting platform: answers 200 as soon as the server accepts requests.
// No secret, no internal detail, nothing to query.
export default function handler(_req: NextApiRequest, res: NextApiResponse<{ status: 'ok' }>) {
	res.setHeader('Cache-Control', 'no-store')
	res.status(200).json({ status: 'ok' })
}
