import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const BASE = process.env.FIXTURE_URL ?? 'http://127.0.0.1:8096'
const MUSIC_DIR = process.argv[2]
if (!MUSIC_DIR) throw new Error('usage: suite-data.ts <music dir>')

const AUTH =
	'MediaBrowser Client="Re-Jellify Fixture", Device="fixture-script", DeviceId="re-jellify-fixture-suite", Version="1.0.0"'

const ARTIST = 'Grateful Dead'
const PLAYLIST = "Jerry's Mix"

const ALBUMS: { title: string; year: number; hue: number; freq: number; tracks: string[] }[] = [
	{
		title: 'Acoustic Dead Sessions',
		year: 1970,
		hue: 20,
		freq: 220,
		tracks: [
			'Morning Dew Drops',
			'Campfire Reel',
			'Ripple in Amber',
			'Truckin Home',
			'Cumberland Fog',
			'Sugar Magnolia Lane',
			'Casey Jones Revisited',
			'Uncle Larry',
		],
	},
	{
		title: 'Dead Sessions Two',
		year: 1972,
		hue: 200,
		freq: 330,
		tracks: [
			'Playing in the Hall',
			'Friend of the River',
			'Brown Eyed Lantern',
			'Black Peter Pan',
			'Box of Rain Check',
			'He Is Gone Fishing',
			'Jack Straw Hat',
			'Loser Takes Nothing',
		],
	},
]

const SECONDS = 2700
const safe = (s: string) => s.replace(/[/:*?"<>|]/g, '_')
const pad = (n: number) => String(n).padStart(2, '0')

const ffmpeg = async (args: string[]) => {
	const p = Bun.spawn(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-bitexact', ...args], {
		stderr: 'pipe',
	})
	if ((await p.exited) !== 0)
		throw new Error(`ffmpeg ${args.join(' ')}: ${await new Response(p.stderr).text()}`)
}

const writeFiles = async () => {
	for (const album of ALBUMS) {
		const dir = join(MUSIC_DIR, ARTIST, `${album.title} (${album.year})`)
		mkdirSync(dir, { recursive: true })
		const [first] = album.tracks
		const firstFile = join(dir, `01 ${safe(first)}.mp3`)
		if (!existsSync(firstFile) || statSync(firstFile).size < 1_000_000) {
			for (const [i, title] of album.tracks.entries()) {
				const seconds = SECONDS
				await ffmpeg([
					'-f',
					'lavfi',
					'-i',
					`sine=frequency=${album.freq + i * 40}:duration=${seconds}:sample_rate=44100`,
					'-af',
					`volume=0.05,afade=t=in:d=0.2,afade=t=out:st=${seconds - 0.5}:d=0.5`,
					'-ac',
					'1',
					'-ar',
					'22050',
					'-c:a',
					'libmp3lame',
					'-b:a',
					'16k',
					'-id3v2_version',
					'3',
					'-map_metadata',
					'-1',
					'-metadata',
					`title=${title}`,
					'-metadata',
					`artist=${ARTIST}`,
					'-metadata',
					`album_artist=${ARTIST}`,
					'-metadata',
					`album=${album.title}`,
					'-metadata',
					`track=${i + 1}/${album.tracks.length}`,
					'-metadata',
					'disc=1/1',
					'-metadata',
					'genre=Rock',
					'-metadata',
					`date=${album.year}`,
					'-fflags',
					'+bitexact',
					'-flags:a',
					'+bitexact',
					join(dir, `${pad(i + 1)} ${safe(title)}.mp3`),
				])
			}
		}
		if (!existsSync(join(dir, 'cover.jpg')))
			await ffmpeg([
				'-f',
				'lavfi',
				'-i',
				`color=c=0x${album.hue % 2 ? '3a5fcd' : 'cd5f3a'}:s=500x500`,
				'-frames:v',
				'1',
				'-fflags',
				'+bitexact',
				join(dir, 'cover.jpg'),
			])
	}
}

let token = ''
const call = async (method: string, path: string, body?: unknown) => {
	const res = await fetch(`${BASE}${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: token ? `${AUTH}, Token="${token}"` : AUTH,
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	})
	if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`)
	const text = await res.text()
	return text ? JSON.parse(text) : undefined
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

interface Item {
	Id: string
	Name: string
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

const main = async () => {
	await writeFiles()
	const auth = await call('POST', '/Users/AuthenticateByName', { Username: 'demo', Pw: '' })
	token = auth.AccessToken
	const userId = auth.User.Id as string
	await waitForScan()
	const query = (q: string) =>
		call('GET', `/Items?userId=${userId}&Recursive=true&${q}`).then((r) => r.Items as Item[])
	const tracks = await query(
		`IncludeItemTypes=Audio&Fields=Path&SortBy=Album,IndexNumber&ArtistIds=${(
			await query(`IncludeItemTypes=MusicArtist&SearchTerm=${encodeURIComponent(ARTIST)}`)
		)
			.filter((a) => a.Name === ARTIST)
			.map((a) => a.Id)
			.join(',')}`,
	)
	if (tracks.length !== ALBUMS.reduce((n, a) => n + a.tracks.length, 0))
		throw new Error(`${ARTIST} has ${tracks.length} tracks after the scan`)
	const playlists = await query('IncludeItemTypes=Playlist')
	if (!playlists.some((p) => p.Name === PLAYLIST))
		await call('POST', '/Playlists', {
			Name: PLAYLIST,
			Ids: tracks.filter((_, i) => i % 2 === 0).map((t) => t.Id),
			UserId: userId,
			MediaType: 'Audio',
		})
	const now = Date.now()
	for (const [i, track] of tracks.entries())
		await call(
			'POST',
			`/UserPlayedItems/${track.Id}?userId=${userId}&datePlayed=${encodeURIComponent(new Date(now - i * 1000).toISOString())}`,
		)
	console.log(JSON.stringify({ artist: ARTIST, tracks: tracks.length, playlist: PLAYLIST }))
}

await main()
