const BASE = process.env.FIXTURE_URL ?? 'http://127.0.0.1:8096'
const MUSIC_DIR = process.argv[2]
if (!MUSIC_DIR) throw new Error('usage: configure.ts <music dir>')

const AUTH =
	'MediaBrowser Client="Re-Jellify Fixture", Device="fixture-script", DeviceId="re-jellify-fixture", Version="1.0.0"'

const rng = (() => {
	let a = 424242
	return () => {
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
})()
const int = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))
const sample = <T>(xs: T[], n: number) => {
	const copy = [...xs]
	const out: T[] = []
	while (out.length < n && copy.length) out.push(copy.splice(int(0, copy.length - 1), 1)[0])
	return out
}

let token = ''
const call = async (method: string, path: string, body?: unknown, expect = true) => {
	const res = await fetch(`${BASE}${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: token ? `${AUTH}, Token="${token}"` : AUTH,
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	})
	if (expect && !res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`)
	const text = await res.text()
	return text ? JSON.parse(text) : undefined
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const ADMIN = 'fixture-admin'
const ADMIN_PASSWORD = 'fixture-admin'

const wizard = async () => {
	const info = await call('GET', '/System/Info/Public')
	if (info.StartupWizardCompleted) return
	await call('POST', '/Startup/Configuration', {
		UICulture: 'en-US',
		MetadataCountryCode: 'US',
		PreferredMetadataLanguage: 'en',
	})
	await call('GET', '/Startup/User')
	await call('POST', '/Startup/User', { Name: ADMIN, Password: ADMIN_PASSWORD })
	await call('POST', '/Startup/RemoteAccess', {
		EnableRemoteAccess: true,
		EnableAutomaticPortMapping: false,
	})
	await call('POST', '/Startup/Complete')
}

const signIn = async (name: string, pw = '') => {
	const res = await call('POST', '/Users/AuthenticateByName', { Username: name, Pw: pw })
	token = res.AccessToken
	return res.User.Id as string
}

const NO_FETCHER = 'None'

const noFetchers = (type: string) => ({
	Type: type,
	MetadataFetchers: [NO_FETCHER],
	MetadataFetcherOrder: [NO_FETCHER],
	ImageFetchers: [NO_FETCHER],
	ImageFetcherOrder: [NO_FETCHER],
	ImageOptions: [],
})

const createLibrary = async () => {
	const folders = await call('GET', '/Library/VirtualFolders')
	if (folders.some((f: { Name: string }) => f.Name === 'Music')) return
	const options = {
		EnableArchiveMediaFiles: false,
		EnablePhotos: false,
		EnableRealtimeMonitor: false,
		EnableLUFSScan: false,
		ExtractTrickplayImagesDuringLibraryScan: false,
		EnableTrickplayImageExtraction: false,
		ExtractChapterImagesDuringLibraryScan: false,
		EnableChapterImageExtraction: false,
		EnableInternetProviders: false,
		SaveLocalMetadata: false,
		EnableAutomaticSeriesGrouping: false,
		UseCustomTagDelimiters: true,
		CustomTagDelimiters: [';'],
		DelimiterWhitelist: [],
		PreferredMetadataLanguage: 'en',
		MetadataCountryCode: 'US',
		SeasonZeroDisplayName: 'Specials',
		AutomaticRefreshIntervalDays: 0,
		DisabledLocalMetadataReaders: ['Nfo'],
		LocalMetadataReaderOrder: [],
		DisabledLyricFetchers: [],
		LyricFetcherOrder: [],
		SaveLyricsWithMedia: false,
		TypeOptions: ['MusicArtist', 'MusicAlbum', 'Audio', 'MusicVideo'].map(noFetchers),
		PathInfos: [{ Path: MUSIC_DIR }],
	}
	await call(
		'POST',
		`/Library/VirtualFolders?name=Music&collectionType=music&refreshLibrary=false`,
		{ LibraryOptions: options },
	)
}

const waitForScan = async () => {
	await call('POST', '/Library/Refresh')
	await sleep(3000)
	for (;;) {
		const tasks = await call('GET', '/ScheduledTasks?isHidden=false')
		const scan = tasks.find((t: { Key: string }) => t.Key === 'RefreshLibrary')
		if (scan?.State === 'Idle') return
		await sleep(2000)
	}
}

const configureServer = async () => {
	const config = await call('GET', '/System/Configuration')
	config.QuickConnectAvailable = true
	config.EnableMetrics = false
	config.EnableNormalizedItemByNameIds = true
	config.EnableAutomaticRestart = false
	await call('POST', '/System/Configuration', config)
}

const ensureUser = async (name: string) => {
	const users = await call('GET', '/Users')
	if (users.some((u: { Name: string }) => u.Name === name)) return
	await call('POST', '/Users/New', { Name: name, Password: '' })
}

interface Item {
	Id: string
	Name: string
	RunTimeTicks?: number
}
const items = async (userId: string, query: string): Promise<Item[]> => {
	const res = await call('GET', `/Items?userId=${userId}&Recursive=true&${query}`)
	return res.Items
}

const chunks = <T>(xs: T[], n: number) =>
	Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))

const createPlaylists = async (userId: string, tracks: Item[]) => {
	const specs: [string, number][] = [
		['Road Trip Mix', 300 + 24],
		['Morning Coffee', 18],
		['Late Night Drive', 32],
		['Workout Burner', 45],
		['Focus Hours', 25],
		['Sunday Chill', 12],
	]
	for (const [name, count] of specs) {
		const ids = sample(tracks, count).map((t) => t.Id)
		const [first, ...rest] = chunks(ids, 100)
		const created = await call('POST', '/Playlists', {
			Name: name,
			Ids: first,
			UserId: userId,
			MediaType: 'Audio',
		})
		for (const part of rest)
			await call(
				'POST',
				`/Playlists/${created.Id}/Items?userId=${userId}&ids=${part.join(',')}`,
			)
	}
}

const favourite = async (userId: string, ids: string[]) => {
	for (const id of ids) await call('POST', `/UserFavoriteItems/${id}?userId=${userId}`)
}

const play = async (track: Item) => {
	const body = {
		ItemId: track.Id,
		MediaSourceId: track.Id,
		PlayMethod: 'DirectPlay',
		CanSeek: true,
		IsPaused: false,
		PositionTicks: 0,
	}
	await call('POST', '/Sessions/Playing', body)
	await call('POST', '/Sessions/Playing/Progress', {
		...body,
		PositionTicks: Math.floor((track.RunTimeTicks ?? 0) / 2),
	})
	await call('POST', '/Sessions/Playing/Stopped', {
		...body,
		PositionTicks: track.RunTimeTicks ?? 0,
	})
}

const createPlayback = async (userId: string, tracks: Item[]) => {
	const played = sample(tracks, 48)
	const counts = played.map((_, i) => (i < 5 ? int(9, 14) : i < 15 ? int(3, 6) : int(1, 2)))
	for (let i = 0; i < played.length; i++)
		for (let n = 0; n < counts[i]; n++) await play(played[i])
	const now = Date.now()
	for (let i = 0; i < played.length; i++) {
		const hoursAgo = 1 + i * 5 + int(0, 3)
		const when = new Date(now - hoursAgo * 3600_000).toISOString()
		await call(
			'POST',
			`/UserPlayedItems/${played[i].Id}?userId=${userId}&datePlayed=${encodeURIComponent(when)}`,
		)
	}
}

const main = async () => {
	await wizard()
	await signIn(ADMIN, ADMIN_PASSWORD)
	await ensureUser('demo')
	await ensureUser('listener')
	const users = await call('GET', '/Users')
	const demoId = users.find((u: { Name: string }) => u.Name === 'demo').Id
	const policy = (await call('GET', `/Users/${demoId}`)).Policy
	await call('POST', `/Users/${demoId}/Policy`, { ...policy, IsAdministrator: true })
	const demo = await signIn('demo')
	await createLibrary()
	await waitForScan()
	await configureServer()
	const tracks = await items(
		demo,
		'IncludeItemTypes=Audio&SortBy=Album,ParentIndexNumber,IndexNumber&SortOrder=Ascending&Fields=Path',
	)
	const artists = (await call('GET', `/Artists/AlbumArtists?userId=${demo}&SortBy=SortName`))
		.Items as Item[]
	const albums = await items(demo, 'IncludeItemTypes=MusicAlbum&SortBy=SortName')
	await createPlaylists(demo, tracks)
	await favourite(demo, [
		...sample(artists, 8).map((a) => a.Id),
		...sample(albums, 12).map((a) => a.Id),
		...sample(tracks, 30).map((t) => t.Id),
	])
	await createPlayback(demo, tracks)
	const counts = {
		artists: artists.length,
		albums: albums.length,
		tracks: tracks.length,
		playlists: (await items(demo, 'IncludeItemTypes=Playlist')).length,
	}
	console.log(JSON.stringify(counts))
}

await main()

export {}
