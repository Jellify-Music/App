import { Buffer } from 'node:buffer'

const port = Number(process.env.PORT ?? 9878)

const png = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
	'base64',
)

const counts = new Map<string, number>()
const aborted = new Map<string, number>()

Bun.serve({
	port,
	hostname: '0.0.0.0',
	fetch(request) {
		const { pathname } = new URL(request.url)
		if (pathname === '/reset') {
			counts.clear()
			aborted.clear()
			return new Response('ok')
		}
		if (pathname.startsWith('/count/')) {
			return new Response(String(counts.get(pathname.slice('/count'.length)) ?? 0))
		}
		if (pathname.startsWith('/aborted/')) {
			return new Response(String(aborted.get(pathname.slice('/aborted'.length)) ?? 0))
		}
		if (pathname.startsWith('/slow/') || pathname.startsWith('/Items/slow-')) {
			counts.set(pathname, (counts.get(pathname) ?? 0) + 1)
			return new Promise<Response>((resolve) => {
				const timer = setTimeout(
					() => resolve(new Response(png, { headers: { 'Content-Type': 'image/png' } })),
					1500,
				)
				request.signal.addEventListener('abort', () => {
					clearTimeout(timer)
					aborted.set(pathname, (aborted.get(pathname) ?? 0) + 1)
					resolve(new Response(null, { status: 499 }))
				})
			})
		}
		if (pathname.startsWith('/image/') || pathname.startsWith('/Items/item-')) {
			counts.set(pathname, (counts.get(pathname) ?? 0) + 1)
			return new Response(png, { headers: { 'Content-Type': 'image/png' } })
		}
		if (pathname.startsWith('/Items/missing-')) {
			counts.set(pathname, (counts.get(pathname) ?? 0) + 1)
		}
		return new Response('missing', { status: 404 })
	},
})
