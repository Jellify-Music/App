import type { ViewRef } from 'nitro-ui-renderer'

export async function sampleScale(view: ViewRef, milliseconds: number) {
	const samples: number[] = []
	const end = Date.now() + milliseconds
	while (Date.now() < end) {
		samples.push(view.scale.x)
		await new Promise((resolve) => setTimeout(resolve, 8))
	}
	return samples
}
