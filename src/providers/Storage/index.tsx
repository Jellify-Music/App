import React, { type PropsWithChildren, createContext, use, useState } from 'react'
import {
	type DownloadedTrack,
	type DownloadStorageInfo,
	DownloadManager,
	useDownloadStorage,
} from 'nitro-ui-player'
import useDownloads from '../../hooks/downloads'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'

export type StorageSummary = {
	totalSpace: number
	freeSpace: number
	usedByDownloads: number
	usedPercentage: number
	downloadCount: number
	audioBytes: number
}

export type CleanupSuggestion = {
	id: string
	title: string
	description: string
	itemIds: string[]
	freedBytes: number
	count: number
}

export type StorageSelectionState = Record<string, boolean>

interface StorageContextValue {
	summary: StorageSummary | undefined
	suggestions: CleanupSuggestion[]
	selection: StorageSelectionState
	toggleSelection: (itemId: string) => void
	clearSelection: () => void
	deleteSelection: () => Promise<void>
	isDeleting: boolean
	refresh: () => Promise<void>
}

const StorageContext = createContext<StorageContextValue | undefined>(undefined)

const THIRTY_DAYS_IN_MS = 1000 * 60 * 60 * 24 * 30
const LARGE_DOWNLOAD_THRESHOLD = 50 * 1024 * 1024 // 50MB

const sumDownloadBytes = (download: DownloadedTrack | undefined) => {
	if (!download) return 0
	return download.fileSize ?? 0
}

export const computeSummary = (
	downloads: DownloadedTrack[] | undefined,
	storageInfo: DownloadStorageInfo | null | undefined,
): StorageSummary | undefined => {
	if (!downloads || !storageInfo) return undefined

	const audioBytes = downloads.reduce((acc, download) => acc + (download.fileSize ?? 0), 0)
	const usedByDownloads = audioBytes

	return {
		totalSpace: storageInfo.totalSpace,
		freeSpace: storageInfo.availableSpace,
		usedByDownloads,
		usedPercentage: storageInfo.totalSpace > 0 ? usedByDownloads / storageInfo.totalSpace : 0,
		downloadCount: downloads.length,
		audioBytes,
	}
}

export const computeSuggestions = (
	downloads: DownloadedTrack[] | undefined,
	now: number = Date.now(),
	t: TFunction = i18n.t,
): CleanupSuggestion[] => {
	if (!downloads || downloads.length === 0) return []

	const staleDownloads = downloads.filter((download) => {
		const savedAt = new Date(download.downloadedAt).getTime()
		return Number.isFinite(savedAt) && now - savedAt > THIRTY_DAYS_IN_MS
	})

	const largeDownloads = downloads.filter(
		(download) => (download.fileSize ?? 0) > LARGE_DOWNLOAD_THRESHOLD,
	)

	const list: CleanupSuggestion[] = []

	if (staleDownloads.length)
		list.push({
			id: 'stale-downloads',
			title: t('storage.suggestions.staleTitle'),
			description: t('storage.suggestions.staleDescription'),
			itemIds: staleDownloads.map((download) => download.trackId),
			freedBytes: staleDownloads.reduce(
				(acc, download) => acc + sumDownloadBytes(download),
				0,
			),
			count: staleDownloads.length,
		})

	if (largeDownloads.length)
		list.push({
			id: 'large-downloads',
			title: t('storage.suggestions.largeTitle'),
			description: t('storage.suggestions.largeDescription'),
			itemIds: largeDownloads.map((download) => download.trackId),
			freedBytes: largeDownloads.reduce(
				(acc, download) => acc + sumDownloadBytes(download),
				0,
			),
			count: largeDownloads.length,
		})

	return list
}

export function StorageProvider({ children }: PropsWithChildren): React.JSX.Element {
	const { t } = useTranslation()
	const { data: downloads, refetch: refetchDownloads } = useDownloads()
	const { storageInfo, refresh: refetchStorageInfo } = useDownloadStorage()

	const [selection, setSelection] = useState<StorageSelectionState>({})
	const [isDeleting, setIsDeleting] = useState(false)
	const [isManuallyRefreshing, setIsManuallyRefreshing] = useState(false)

	const summary = computeSummary(downloads, storageInfo)

	const suggestions = computeSuggestions(downloads, undefined, t)

	const toggleSelection = (itemId: string) => {
		setSelection((prev) => ({
			...prev,
			[itemId]: !prev[itemId],
		}))
	}

	const clearSelection = () => setSelection({})

	const deleteDownloads = async (itemIds: string[]): Promise<void> => {
		if (!itemIds.length) return
		setIsDeleting(true)
		await Promise.all(itemIds.map((id) => DownloadManager.deleteDownloadedTrack(id)))
			.then(() => Promise.all([refetchDownloads(), refetchStorageInfo()]))
			.then(() =>
				setSelection((prev) => {
					const updated = { ...prev }
					itemIds.forEach((id) => delete updated[id])
					return updated
				}),
			)
			.finally(() => setIsDeleting(false))
	}

	const deleteSelection = async () => {
		const idsToDelete = Object.entries(selection)
			.filter(([, isSelected]) => isSelected)
			.map(([id]) => id)
		return deleteDownloads(idsToDelete)
	}

	const refresh = async () => {
		setIsManuallyRefreshing(true)
		await Promise.all([refetchDownloads(), refetchStorageInfo()]).finally(() =>
			setIsManuallyRefreshing(false),
		)
	}

	const value: StorageContextValue = {
		summary,
		suggestions,
		selection,
		toggleSelection,
		clearSelection,
		deleteSelection,
		isDeleting,
		refresh,
	}

	return <StorageContext.Provider value={value}>{children}</StorageContext.Provider>
}

export const useStorageContext = () => {
	const context = use(StorageContext)
	if (!context) throw new Error('StorageContext must be used within a StorageProvider')
	return context
}
