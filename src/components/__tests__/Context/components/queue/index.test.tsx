import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const addToQueue = mock((_variables: unknown) => Promise.resolve())

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('../../../../../player/queuing', () => ({ addToQueue }))

const { default: AddToQueueMenuRows } = await import('../../../../Context/components/queue')
const { QueuingType } = await import('../../../../../enums/queuing-type')

type RowProps = { label: string; onPress: () => void }

const tracks = [{ Id: 't1' }, { Id: 't2' }]

const rowFor = (label: string): RowProps => {
	const root = AddToQueueMenuRows({ tracks }) as ReactElement<{
		children: ReactElement<RowProps>[]
	}>
	const row = root.props.children.find((child) => child.props.label === label)
	if (!row) throw new Error(`No row ${label}`)
	return row.props
}

beforeEach(() => addToQueue.mockClear())

describe('AddToQueueMenuRows', () => {
	it('Play Next queues the tracks as PlayNext', () => {
		rowFor('context.playNext').onPress()
		expect(addToQueue).toHaveBeenCalledWith({ tracks, queuingType: QueuingType.PlayNext })
	})

	it('Play Later queues the tracks as PlayLater', () => {
		rowFor('context.playLater').onPress()
		expect(addToQueue).toHaveBeenCalledWith({ tracks, queuingType: QueuingType.PlayLater })
	})
})
