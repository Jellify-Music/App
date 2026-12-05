import { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { isEmpty } from 'lodash'
import { useTranslation } from 'react-i18next'
import type { NativeStackNavigationProp } from '../../screens/types'
import type LoginStackParamList from '../../screens/Login/types'
import useConnectToServer from '../../api/mutations/public-system-info'
import Button from '../Global/utils/button'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import AddressInput from '../ServerAddress/components/address-input'
import Heading from '../ServerAddress/components/heading'
import { sizableTextMetrics, spaceTokens } from '../../theme/tokens'

export default function ServerAddress(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<LoginStackParamList>>()

	const [serverAddress, setServerAddress] = useState<string | undefined>(undefined)

	const { mutate: connectToServer, isPending } = useConnectToServer({
		onSuccess: () => navigation.navigate('ServerAuthentication'),
	})

	const connectWithAddress = () => {
		if (serverAddress !== undefined && serverAddress.length > 0)
			connectToServer({ serverAddress })
	}

	return (
		<View
			layout={{
				flex: 1,
				gap: spaceTokens['4'],
				justifyContent: 'center',
				marginHorizontal: spaceTokens['4'],
			}}
			testID='server_address_screen'>
			<Heading />

			<AddressInput
				setServerAddress={setServerAddress}
				connectWithAddress={connectWithAddress}
			/>

			<Button
				backgroundColor={isEmpty(serverAddress) || isPending ? 'neutral' : 'primary'}
				onPress={connectWithAddress}
				testID='connect_button'
				layout={{ flexShrink: 1 }}>
				{isPending ? (
					<Spinner color='background' />
				) : (
					<JText
						color='background'
						fontSize='2'
						{...sizableTextMetrics('2')}
						fontWeight='6'>
						{t('login.connect')}
					</JText>
				)}
			</Button>
		</View>
	)
}
