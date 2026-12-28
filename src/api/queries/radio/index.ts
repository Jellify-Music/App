import { useQuery } from '@tanstack/react-query'
import { InternetRadiosQueryKey } from './keys'
import { fetchInternetRadios } from './utils'
import { getApi, getUser } from '../../../stores/auth/utils'
import { usePublicServerInfo } from '../public-server-info'
import { QueryAges } from '../../../constants/durations'

/**
 * Queries the server's Live TV channels of type `Radio`: the internet radio stations
 * available to the user.
 *
 * A server without Live TV set up returns no stations, so `data` is empty and the
 * Library hides its Radios section.
 */
export const useInternetRadios = () => {
	const api = getApi()
	const user = getUser()
	const { data: serverInfo } = usePublicServerInfo()

	return useQuery({
		queryKey: InternetRadiosQueryKey(serverInfo?.Id ?? undefined, user?.id),
		queryFn: ({ signal }) => fetchInternetRadios(api, user, signal),
		enabled: Boolean(api && user),
		staleTime: QueryAges.OneHour,
	})
}

/** Whether the server has any internet radio stations for the user. */
export const useHasInternetRadios = () => {
	const { data } = useInternetRadios()

	return (data?.length ?? 0) > 0
}
