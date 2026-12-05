import type { AxiosResponse } from 'axios'
import type { AuthenticationResult } from '@jellyfin/sdk/lib/generated-client'
import { useMutation } from '@tanstack/react-query'
import type { JellifyUser } from '../../../types/JellifyUser'
import { isUndefined } from 'lodash'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api'
import { useNavigation } from 'nitro-ui-navigation'
import type { NativeStackNavigationProp, RootStackParamList } from '../../../screens/types'
import { getApi } from '../../../stores/auth/utils'
import { useJellifyUser } from '../../../stores/auth'
import { handleError } from '../../../utils/errors'
import { LoggingContext } from '../../../utils/logging'

export const useInitiateQuickConnect = () => {
	const api = getApi()

	return useMutation({
		mutationFn: async () => {
			if (isUndefined(api)) return Promise.reject(new Error('API client is not initialized'))

			return await getAuthenticationApi(api).initiateQuickConnect()
		},
		onError: async (error: Error) => {
			handleError(error, LoggingContext.Authentication, 'initiateQuickConnect')
		},
		onSuccess: async ({ data }) => {
			console.log(`Successfully initiated Quick Connect. Code is ${data.Code}`)
			return data
		},
	})
}

const useAuthenticateWithQuickConnect = () => {
	const api = getApi()

	const [, setUser] = useJellifyUser()

	const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

	return useMutation({
		mutationFn: async (secret: string) => {
			return await getAuthenticationApi(api!).authenticateWithQuickConnect({
				quickConnectDto: { Secret: secret },
			})
		},
		onSuccess: async (authResult: AxiosResponse<AuthenticationResult>) => {
			console.log(`Received auth response from server`)
			if (isUndefined(authResult))
				return Promise.reject(new Error('Authentication result was empty'))

			if (authResult.status >= 400 || isUndefined(authResult.data.AccessToken))
				return Promise.reject(new Error('Invalid Secret'))

			if (isUndefined(authResult.data.User))
				return Promise.reject(new Error('Unable to login'))

			console.log(`Successfully signed in to server`)

			const user: JellifyUser = {
				id: authResult.data.User!.Id!,
				name: authResult.data.User!.Name!,
				accessToken: authResult.data.AccessToken as string,
			}

			setUser(user)
			navigation.navigate('Tabs')
		},
		onError: async (error: Error) => {
			handleError(error, LoggingContext.Authentication, 'quickConnectSignIn')
		},
		retry: 0,
		gcTime: 0,
	})
}

export default useAuthenticateWithQuickConnect
