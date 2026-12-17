import React from 'react'
import { LoginContainer } from '../../providers/Login'
import ServerAddress from '../../components/ServerAddress'

export default function ServerAddressScreen(): React.JSX.Element {
	return (
		<LoginContainer>
			<ServerAddress />
		</LoginContainer>
	)
}
