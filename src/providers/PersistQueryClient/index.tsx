import { useEffect, useRef, useState } from 'react'
import {
	persistQueryClientRestore,
	type PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client'
import {
	IsRestoringProvider,
	QueryClientProvider,
	type OmitKeyof,
	type QueryClient,
} from '@tanstack/react-query'
import { persistQueryClientSubscribeThrottled } from './subscribe'

interface PersistQueryClientProviderProps {
	client: QueryClient
	persistOptions: OmitKeyof<PersistQueryClientOptions, 'queryClient'>
	children: React.ReactNode
}

/** `PersistQueryClientProvider` with a save that dehydrates once per interval, see {@link persistQueryClientSubscribeThrottled}. */
export default function PersistQueryClientProvider({
	client,
	persistOptions,
	children,
}: PersistQueryClientProviderProps) {
	const [isRestoring, setIsRestoring] = useState(true)
	const latestOptions = useRef(persistOptions)
	const didRestore = useRef(false)

	useEffect(() => {
		latestOptions.current = persistOptions
	})

	useEffect(() => {
		const options = { ...latestOptions.current, queryClient: client }
		if (!didRestore.current) {
			didRestore.current = true
			persistQueryClientRestore(options)
				.catch(() => {})
				.finally(() => setIsRestoring(false))
		}
		return isRestoring ? undefined : persistQueryClientSubscribeThrottled(options)
	}, [client, isRestoring])

	return (
		<QueryClientProvider client={client}>
			<IsRestoringProvider value={isRestoring}>{children}</IsRestoringProvider>
		</QueryClientProvider>
	)
}
