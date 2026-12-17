import { describe, expect, it } from 'nitro-ui-harness'
import { connectToServer } from '../../../mutations/public-system-info/utils'
import { HOSTED_ADDRESS, HOSTED_SERVER } from '../../../../__tests__/support/hosted-server'

describe('connectToServer', () => {
	it('connects to the hosted Jellyfin server over https', async () => {
		const { publicSystemInfoResponse, resolvedUrl } = await connectToServer(HOSTED_ADDRESS)
		expect(resolvedUrl.startsWith(HOSTED_SERVER)).toBe(true)
		expect(typeof publicSystemInfoResponse.Version).toBe('string')
		expect(publicSystemInfoResponse.StartupWizardCompleted).toBe(true)
	}, 30000)

	it('rejects an unreachable host', async () => {
		let message = ''
		await connectToServer('unreachable.invalid').catch((error: Error) => {
			message = error.message
		})
		expect(message).toBe('Unable to connect to Jellyfin')
	})

	it('rejects a blank address', async () => {
		let message = ''
		await connectToServer('').catch((error: Error) => {
			message = error.message
		})
		expect(message).toBe('Server Address not available')
	})
})
