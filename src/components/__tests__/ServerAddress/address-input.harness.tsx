import { NavigationContext } from '@react-navigation/core'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import AddressInput from '../../ServerAddress/components/address-input'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { IS_MAESTRO_BUILD } from '../../../configs/config'
import { textInputByTestID } from '../../../__tests__/support/text-inputs'

describe('AddressInput', () => {
	it('masks the server address only in Maestro builds', async () => {
		await render(
			<ThemeProvider>
				<NavigationContext.Provider value={{ navigate: fn() } as never}>
					<AddressInput setServerAddress={() => {}} connectWithAddress={() => {}} />
				</NavigationContext.Provider>
			</ThemeProvider>,
		)
		await waitFor(() => expect(textInputByTestID('server_address_input')).toBeDefined())
		expect(textInputByTestID('server_address_input')!.secureTextEntry).toBe(IS_MAESTRO_BUILD)
	})
})
