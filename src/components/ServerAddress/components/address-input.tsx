import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { EventHandler } from '../../../types/Events'
import SendMetricsAndCrashDataSetting from '../../Settings/components/settings/send-metrics-and-crash-data'
import Input from '../../Global/utils/Input'
import { IS_MAESTRO_BUILD } from '../../../configs/config'
import { DEFAULT_SERVER_ADDRESS } from '../../../configs/defaults.config'
import { spaceTokens } from '../../../theme/tokens'

interface AddressInputProps {
	setServerAddress: (address: string) => void
	connectWithAddress: EventHandler
}

export default function AddressInput({ setServerAddress, connectWithAddress }: AddressInputProps) {
	const { t } = useTranslation()

	return (
		<View layout={{ gap: spaceTokens['2'] }}>
			<Input
				onChangeText={setServerAddress}
				autoCapitalize='none'
				autoCorrect={false}
				secureTextEntry={IS_MAESTRO_BUILD} // If Maestro build, don't show the server address as screen Records
				placeholder={DEFAULT_SERVER_ADDRESS}
				testID='server_address_input'
				returnKeyType='done'
				onSubmitEditing={connectWithAddress}
				title={t('login.serverAddress')}
			/>

			<SendMetricsAndCrashDataSetting />
		</View>
	)
}
