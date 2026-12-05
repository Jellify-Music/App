import React from 'react'
import QuickConnect from '../../components/Login/quick-connect'
import { LoginContainer } from '../../providers/Login'

export default function QuickConnectScreen(): React.JSX.Element {
	return (
		<LoginContainer>
			<QuickConnect />
		</LoginContainer>
	)
}
