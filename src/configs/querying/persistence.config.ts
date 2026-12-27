import { defaultShouldDehydrateQuery, type OmitKeyof } from '@tanstack/react-query'
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client'
import { queryClientPersister } from '../../constants/storage'

const QueryPersistenceConfig: OmitKeyof<PersistQueryClientOptions, 'queryClient'> = {
	persister: queryClientPersister,

	/**
	 * Maximum query data age of Infinity, disabling garbage collection from the persistence layer
	 * by default. This ensures that persisted query data is retained indefinitely unless manually cleared.
	 */
	maxAge: Infinity,

	/** Queries with `meta.persist` set to false stay in memory only, like a list opened at a letter. */
	dehydrateOptions: {
		shouldDehydrateQuery: (query) =>
			defaultShouldDehydrateQuery(query) && query.meta?.persist !== false,
	},
}

export default QueryPersistenceConfig
