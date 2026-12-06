import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'

const download = mock((_items: unknown) => {})
const removeDownloads = mock((_ids: unknown) => {})
let overallProgress = 0
let allDownloaded = false

mock.module('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
mock.module('../../../../Context/components', () => ({ default: () => null }))
mock.module('nitro-ui-player', () => ({ useDownloadProgress: () => ({ overallProgress }) }))
mock.module('../../../../../hooks/downloads/mutations', () => ({
	default: () => ({ mutate: download }),
	useDeleteDownloads: () => ({ mutate: removeDownloads }),
}))
mock.module('../../../../../hooks/downloads', () => ({ useAreAllDownloaded: () => allDownloaded }))

const { default: DownloadMenuRow } = await import('../../../../Context/components/download')

type RowProps = {
	label: string
	disabled?: boolean
	onPress?: () => void
	imageProp: Record<string, unknown>
}

const render = (items: { Id: string }[]) =>
	(DownloadMenuRow({ items }) as ReactElement<RowProps>).props

const one = [{ Id: 't1' }]
const many = [{ Id: 't1' }, { Id: 't2' }]

beforeEach(() => {
	download.mockClear()
	removeDownloads.mockClear()
	overallProgress = 0
	allDownloaded = false
})

describe('DownloadMenuRow', () => {
	it('offers a single download with the download icon', () => {
		const row = render(one)
		expect(row.label).toBe('context.download')
		expect(row.imageProp).toEqual({ iconName: 'download' })
		row.onPress!()
		expect(download).toHaveBeenCalledWith(one)
	})

	it('uses download-multiple for more than one item', () => {
		expect(render(many).imageProp).toEqual({ iconName: 'download-multiple' })
	})

	it('shows a disabled queued row with progress while downloading', () => {
		overallProgress = 0.4
		const row = render(many)
		expect(row.label).toBe('context.downloadQueued')
		expect(row.disabled).toBe(true)
		expect(row.imageProp).toEqual({ progress: 0.4 })
		expect(row.onPress).toBeUndefined()
	})

	it('treats progress 0 and 1 as not downloading', () => {
		overallProgress = 1
		expect(render(one).label).toBe('context.download')
	})

	it('offers removal when everything is downloaded', () => {
		allDownloaded = true
		overallProgress = 0.5
		const row = render(many)
		expect(row.label).toBe('context.removeDownload')
		expect(row.imageProp).toEqual({ iconName: 'broom', color: 'warning' })
		row.onPress!()
		expect(removeDownloads).toHaveBeenCalledWith(['t1', 't2'])
	})
})
