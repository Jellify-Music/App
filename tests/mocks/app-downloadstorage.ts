import { mock } from 'bun:test'

export const getFreeSpaceSync = mock((_directory?: string): number => 1_000_000_000)
export const copyDownload = mock(async (_trackId: string, _directory?: string): Promise<void> => {})
export const removeLeftoverCopies = mock(
	async (_sdCardDirectory: string, _keepTrackId?: string): Promise<void> => {},
)
