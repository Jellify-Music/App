import { afterAll, beforeAll, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { processColor, Text, View } from 'nitro-ui-renderer'
import jsxRuntime from 'react/jsx-runtime'
import List from '../../../../Global/components/Lists/utils'

type NativeList = {
	setRefreshControl(
		onRefresh: () => void,
		refreshing: boolean,
		offset: number,
		tint: number | undefined,
	): void
}
type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>
type HostRef = (list: NativeList | null) => void

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const refs = new WeakMap<HostRef, HostRef>()
let applied: {
	list: NativeList
	refreshing: boolean
	fetching: number
	tint: number | undefined
}[] = []
let client: QueryClient | undefined
let host: { list?: NativeList; onRefresh?: () => void } = {}

function record(list: NativeList) {
	const setRefreshControl = list.setRefreshControl
	Object.defineProperty(list, 'setRefreshControl', {
		value(
			onRefresh: () => void,
			refreshing: boolean,
			offset: number,
			tint: number | undefined,
		) {
			applied.push({ list, refreshing, fetching: client?.isFetching() ?? 0, tint })
			return setRefreshControl.call(list, onRefresh, refreshing, offset, tint)
		},
	})
}

function recordingRef(ref: HostRef) {
	let wrapped = refs.get(ref)
	if (!wrapped) {
		wrapped = (list) => {
			if (list && !Object.prototype.hasOwnProperty.call(list, 'setRefreshControl'))
				record(list)
			if (list) host.list = list
			ref(list)
		}
		refs.set(ref, wrapped)
	}
	return wrapped
}

function observe(args: unknown[]) {
	const [type, props] = args as [
		unknown,
		{ ref?: HostRef; refreshControl?: { onRefresh: () => void } } | undefined,
	]
	if (type !== 'ListView' || typeof props?.ref !== 'function') return args
	host.onRefresh = props.refreshControl?.onRefresh
	return [type, { ...props, ref: recordingRef(props.ref) }, ...args.slice(2)]
}

const rows = Array.from({ length: 20 }, (_, index) => ({ Id: `row-${index}` }))

function Row({ label }: { label: string }) {
	return (
		<View layout={{ height: 50 }}>
			<Text>{label}</Text>
		</View>
	)
}

function Box({ children }: { children: React.ReactNode }) {
	return <View layout={{ width: 300, height: 400 }}>{children}</View>
}

function FetchingList({ fetchTime }: { fetchTime: number }) {
	const query = useQuery({
		queryKey: ['refresh-control-harness'],
		queryFn: () =>
			new Promise<typeof rows>((resolve) => setTimeout(() => resolve(rows), fetchTime)),
	})
	return (
		<List
			data={query.data ?? []}
			renderItem={({ item }) => <Row label={item.Id!} />}
			refreshControl={{
				refreshing: query.isFetching,
				onRefresh: () => {
					query.refetch()
				},
			}}
		/>
	)
}

const appliedSince = (start: number) => applied.slice(start).map(({ refreshing }) => refreshing)

async function pull() {
	await waitFor(() => {
		expect(host.list).toBeTruthy()
		expect(host.onRefresh).toBeTruthy()
	})
	const start = applied.length
	host.onRefresh!()
	return start
}

describe('List refresh control', () => {
	beforeAll(() => {
		for (const name of ['jsx', 'jsxs'] as const)
			runtime[name] = (...args: unknown[]) => originals[name](...observe(args))
	})

	afterAll(() => {
		runtime.jsx = originals.jsx
		runtime.jsxs = originals.jsxs
	})

	it('ends the indicator a pull started when refreshing stays false', async () => {
		applied = []
		host = {}
		const onRefresh = fn()
		await render(
			<Box>
				<List
					data={rows}
					renderItem={({ item }) => <Row label={item.Id} />}
					refreshControl={{ refreshing: false, onRefresh }}
				/>
			</Box>,
		)
		const start = await pull()
		expect(onRefresh).toHaveBeenCalledTimes(1)
		await waitFor(() => expect(appliedSince(start)).toEqual([false]))
		expect(applied[start].list).toBe(host.list)
	})

	it('hands the tint to the native control and keeps it when a pull resets the indicator', async () => {
		applied = []
		host = {}
		await render(
			<Box>
				<List
					data={rows}
					renderItem={({ item }) => <Row label={item.Id} />}
					refreshControl={{
						refreshing: false,
						onRefresh: () => {},
						tintColor: '#cc2f71',
					}}
				/>
			</Box>,
		)
		const start = await pull()
		await waitFor(() => expect(appliedSince(start)).toEqual([false]))
		expect(applied.map(({ tint }) => tint)).toEqual(applied.map(() => processColor('#cc2f71')))
	})

	it('keeps the indicator a pull started while refreshing follows the refetch', async () => {
		applied = []
		host = {}
		client = new QueryClient()
		await render(
			<QueryClientProvider client={client}>
				<Box>
					<FetchingList fetchTime={300} />
				</Box>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(client!.isFetching()).toBe(0))
		const start = await pull()
		await waitFor(() => expect(client!.isFetching()).toBe(1))
		await waitFor(() => expect(client!.isFetching()).toBe(0))
		await waitFor(() => expect(applied.at(-1)?.refreshing).toBe(false))
		expect(
			applied.slice(start).filter(({ refreshing, fetching }) => !refreshing && fetching > 0),
		).toEqual([])
		client.clear()
		client = undefined
	})
})
