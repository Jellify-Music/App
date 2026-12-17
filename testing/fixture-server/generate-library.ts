import { mkdirSync, rmSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const OUT =
	process.argv[2] ?? join(process.env.HOME!, 'Desktop/opensource/re-jellify-fixture/music')
const SEED = 20261205
const CONCURRENCY = 6

const rng = (() => {
	let a = SEED
	return () => {
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
})()
const int = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))
const pick = <T>(xs: readonly T[]) => xs[int(0, xs.length - 1)]
const chance = (p: number) => rng() < p
const pad = (n: number) => String(n).padStart(2, '0')

const ARTISTS = [
	'!T.O.O.H.!',
	'$NOT',
	'2 Chainsaws',
	'50 Fathoms',
	'311 Hz',
	'(Parentheses)',
	'#Hashtag Heroes',
	'&Ampersand',
	"'Apostrophe Kid",
	'¡Ay Caramba!',
	'Éclair Noir',
	'Ünder Dog',
	'Ångström',
	'Aurora Vale',
	'Blue Harbor',
	'Crimson Tide Radio',
	'Dusty Rhodes Trio',
	'Echo Valley',
	'Fable Fox',
	'Granite Sky',
	'Hollow Moon',
	'Indigo Ward',
	'Juniper Lane',
	'Kestrel Kite',
	'Lunar Parade',
	'Marble Arch',
	'Neon Orchard',
	'Opal Static',
	'Paper Lanterns',
	'Quartz Choir',
	'Rusty Compass',
	'Silver Sparrow',
	'The Tin Whistles',
	'Urban Ferns',
	'Velvet Circuit',
	'Wild Hearts Club',
	'Xylo Phonic',
	'Yellow Kite Society',
	'Zero Gravity Zoo',
]
const VARIOUS = 'Various Artists'
const NO_IMAGE_ARTISTS = new Set([
	'$NOT',
	'Hollow Moon',
	'Quartz Choir',
	'Ångström',
	'Zero Gravity Zoo',
])

const GENRES = [
	'Rock',
	'Pop',
	'Jazz',
	'Hip-Hop',
	'Electronic',
	'Classical',
	'Folk',
	'Metal',
	'Blues',
	'Country',
	'Reggae',
	'Soul',
	'Ambient',
	'Punk',
	'Indie',
]

const W1 = [
	'Midnight',
	'Golden',
	'Broken',
	'Silent',
	'Electric',
	'Paper',
	'Velvet',
	'Hollow',
	'Neon',
	'Distant',
	'Burning',
	'Quiet',
	'Lost',
	'Wild',
	'Frozen',
	'Crystal',
	'Faded',
	'Rising',
	'Secret',
	'Endless',
]
const W2 = [
	'Rivers',
	'Echoes',
	'Gardens',
	'Skies',
	'Machines',
	'Hearts',
	'Letters',
	'Shadows',
	'Tides',
	'Roads',
	'Dreams',
	'Mirrors',
	'Fires',
	'Windows',
	'Seasons',
	'Bridges',
	'Stars',
	'Voices',
	'Streets',
	'Oceans',
]
const W3 = [
	'Run',
	'Fall',
	'Wait',
	'Burn',
	'Sing',
	'Drift',
	'Shine',
	'Break',
	'Float',
	'Dance',
	'Stay',
	'Fade',
	'Climb',
	'Sleep',
	'Wake',
	'Bloom',
	'Hide',
	'Call',
	'Turn',
	'Glow',
]

const usedTitles = new Set<string>()
const uniqueName = (make: () => string) => {
	for (let i = 0; i < 1000; i++) {
		const n = make()
		if (!usedTitles.has(n)) {
			usedTitles.add(n)
			return n
		}
	}
	throw new Error('name space exhausted')
}
const trackTitle = () =>
	uniqueName(() =>
		pick([
			() => `${pick(W1)} ${pick(W2)}`,
			() => `${pick(W3)} Away`,
			() => `The ${pick(W1)} ${pick(W2)}`,
			() => `${pick(W3)} With Me`,
			() => `${pick(W1)} ${pick(W3)}`,
		])(),
	)
const albumTitle = () =>
	uniqueName(() =>
		pick([
			() => `${pick(W1)} ${pick(W2)}`,
			() => `Songs of ${pick(W2)}`,
			() => `${pick(W2)} and ${pick(W2)}`,
			() => `The ${pick(W1)} ${pick(W2)}`,
		])(),
	)

type Format = 'mp3-128' | 'mp3-320' | 'flac' | 'aac'
interface Track {
	disc: number
	number: number
	discTotal: number
	trackTotal: number
	title: string
	artists: string[]
	genres: string[]
	seconds: number
	freq: number
	noise: boolean
	format: Format
	lyrics: 'synced' | 'plain' | null
	path: string
}
interface Album {
	dir: string
	title: string
	albumArtist: string
	year: number | null
	compilation: boolean
	tracks: Track[]
	hue: number
	initials: string
}

const pickFormat = (): Format => {
	const r = rng()
	return r < 0.7 ? 'mp3-128' : r < 0.75 ? 'mp3-320' : r < 0.9 ? 'flac' : 'aac'
}
const EXT: Record<Format, string> = { 'mp3-128': 'mp3', 'mp3-320': 'mp3', flac: 'flac', aac: 'm4a' }
const safe = (s: string) => s.replace(/[/:*?"<>|]/g, '_')
const initialsOf = (s: string) =>
	s
		.split(/\s+/)
		.map((w) => w.replace(/[^A-Za-z0-9]/g, '')[0] ?? w[0])
		.filter(Boolean)
		.slice(0, 2)
		.join('')
		.toUpperCase()

const plan = (): Album[] => {
	const albums: Album[] = []
	const slots: { artist: string; kind: 'album' | 'ep' | 'single' | 'compilation' }[] = []
	for (const a of ARTISTS) slots.push({ artist: a, kind: 'album' })
	for (let i = 0; i < 4; i++) slots.push({ artist: VARIOUS, kind: 'compilation' })
	while (slots.length < 80) {
		const r = rng()
		slots.push({
			artist: pick(ARTISTS),
			kind: r < 0.18 ? (chance(0.5) ? 'single' : 'ep') : 'album',
		})
	}
	for (const s of slots) {
		const compilation = s.kind === 'compilation'
		const title = albumTitle()
		const year = chance(0.08) ? null : int(1970, 2026)
		const discTotal =
			s.kind === 'album' && chance(0.12) ? 2 : compilation && chance(0.5) ? 2 : 1
		const perDisc =
			s.kind === 'single'
				? int(1, 2)
				: s.kind === 'ep'
					? int(2, 3)
					: compilation
						? int(4, 6)
						: int(5, 9)
		const albumFormat = pickFormat()
		const mixed = chance(0.1)
		const albumGenre = pick(GENRES)
		const folder = join(OUT, safe(s.artist), safe(year ? `${title} (${year})` : title))
		const tracks: Track[] = []
		for (let d = 1; d <= discTotal; d++) {
			for (let n = 1; n <= perDisc; n++) {
				const mainArtist = compilation ? pick(ARTISTS) : s.artist
				const artists = [mainArtist]
				if (chance(0.15)) {
					const extra = int(1, 2)
					for (let k = 0; k < extra; k++) {
						const f = pick(ARTISTS)
						if (!artists.includes(f)) artists.push(f)
					}
				}
				const genres = [chance(0.2) ? pick(GENRES) : albumGenre]
				if (chance(0.25)) {
					const g = pick(GENRES)
					if (!genres.includes(g)) genres.push(g)
				}
				const format = mixed ? pickFormat() : albumFormat
				const title = trackTitle()
				const r = rng()
				tracks.push({
					disc: d,
					number: n,
					discTotal,
					trackTotal: perDisc,
					title,
					artists,
					genres,
					seconds: int(10, 60),
					freq: int(180, 880),
					noise: format !== 'flac' && chance(0.2),
					format,
					lyrics: r < 0.2 ? 'synced' : r < 0.25 ? 'plain' : null,
					path: join(
						folder,
						`${discTotal > 1 ? `${d}-` : ''}${pad(n)} ${safe(title)}.${EXT[format]}`,
					),
				})
			}
		}
		albums.push({
			dir: folder,
			title,
			albumArtist: s.artist,
			year,
			compilation,
			tracks,
			hue: int(0, 359),
			initials: initialsOf(title),
		})
	}
	return albums
}

const FONT: Record<string, string[]> = {
	A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
	B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
	C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
	D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
	E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
	F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
	G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
	H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
	I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
	J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
	K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
	L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
	M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
	N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
	O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
	P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
	Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
	R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
	S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
	T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
	U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
	V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
	W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
	X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
	Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
	Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
	'0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
	'1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
	'2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
	'3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
	'4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
	'5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
	'6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
	'7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
	'8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
	'9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
	'!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
	$: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
	'.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
	' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
}

const hsl = (h: number, s: number, l: number): [number, number, number] => {
	const k = (n: number) => (n + h / 30) % 12
	const a = s * Math.min(l, 1 - l)
	const f = (n: number) =>
		Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))
	return [f(0), f(8), f(4)]
}

const renderImage = (size: number, hue: number, text: string): Buffer => {
	const buf = Buffer.alloc(size * size * 3)
	const top = hsl(hue, 0.65, 0.35)
	const bottom = hsl((hue + 40) % 360, 0.7, 0.55)
	const fg = hsl((hue + 180) % 360, 0.8, 0.92)
	const chars = [...text.toUpperCase()].map((c) => FONT[c] ?? FONT[' '])
	const scale = Math.max(1, Math.floor((size * 0.8) / (chars.length * 6 - 1) / 1))
	const w = (chars.length * 6 - 1) * scale
	const x0 = Math.floor((size - w) / 2)
	const y0 = Math.floor((size - 7 * scale) / 2)
	for (let y = 0; y < size; y++) {
		const t = y / (size - 1)
		for (let x = 0; x < size; x++) {
			const o = (y * size + x) * 3
			const stripe = Math.abs(((x + y) % 64) - 32) < 2 ? 0.08 : 0
			for (let c = 0; c < 3; c++)
				buf[o + c] = Math.min(
					255,
					Math.round(top[c] * (1 - t) + bottom[c] * t + stripe * 255),
				)
		}
	}
	chars.forEach((g, i) => {
		for (let r = 0; r < 7; r++)
			for (let c = 0; c < 5; c++) {
				if (g[r][c] !== '1') continue
				for (let dy = 0; dy < scale; dy++)
					for (let dx = 0; dx < scale; dx++) {
						const x = x0 + (i * 6 + c) * scale + dx
						const y = y0 + r * scale + dy
						if (x < 0 || y < 0 || x >= size || y >= size) continue
						const o = (y * size + x) * 3
						buf[o] = fg[0]
						buf[o + 1] = fg[1]
						buf[o + 2] = fg[2]
					}
			}
	})
	return buf
}

const run = async (args: string[], stdin?: Buffer) => {
	const p = Bun.spawn(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-bitexact', ...args], {
		stdin: stdin ?? 'ignore',
		stderr: 'pipe',
	})
	const code = await p.exited
	if (code !== 0)
		throw new Error(`ffmpeg ${args.join(' ')}: ${await new Response(p.stderr).text()}`)
}

const writeImage = (path: string, size: number, hue: number, text: string) =>
	run(
		[
			'-f',
			'rawvideo',
			'-pix_fmt',
			'rgb24',
			'-s',
			`${size}x${size}`,
			'-i',
			'pipe:0',
			'-frames:v',
			'1',
			'-q:v',
			'3',
			'-fflags',
			'+bitexact',
			path,
		],
		renderImage(size, hue, text),
	)

const encodeArgs: Record<Format, string[]> = {
	'mp3-128': ['-c:a', 'libmp3lame', '-b:a', '128k', '-id3v2_version', '3'],
	'mp3-320': ['-c:a', 'libmp3lame', '-b:a', '320k', '-id3v2_version', '3'],
	flac: ['-c:a', 'flac'],
	aac: ['-c:a', 'aac', '-b:a', '128k'],
}

const writeTrack = (album: Album, t: Track) => {
	const src = t.noise
		? `anoisesrc=d=${t.seconds}:c=pink:r=44100:a=0.5:seed=${t.freq}`
		: `sine=frequency=${t.freq}:duration=${t.seconds}:sample_rate=44100`
	const meta: Record<string, string> = {
		title: t.title,
		artist: t.artists.join(';'),
		album_artist: album.albumArtist,
		album: album.title,
		track: `${t.number}/${t.trackTotal}`,
		disc: `${t.disc}/${t.discTotal}`,
		genre: t.genres.join(';'),
	}
	if (album.year) meta.date = String(album.year)
	if (album.compilation) meta.compilation = '1'
	const metaArgs = Object.entries(meta).flatMap(([k, v]) => ['-metadata', `${k}=${v}`])
	return run([
		'-f',
		'lavfi',
		'-i',
		src,
		'-af',
		`volume=0.05,afade=t=in:d=0.2,afade=t=out:st=${t.seconds - 0.5}:d=0.5`,
		'-ac',
		'2',
		...encodeArgs[t.format],
		'-map_metadata',
		'-1',
		...metaArgs,
		'-fflags',
		'+bitexact',
		'-flags:a',
		'+bitexact',
		t.path,
	])
}

const LYRIC_WORDS = [
	'river',
	'light',
	'home',
	'night',
	'fire',
	'rain',
	'road',
	'sky',
	'heart',
	'dream',
	'wind',
	'stone',
	'gold',
	'dawn',
	'wave',
]
const lyricLine = () =>
	`${pick(LYRIC_WORDS)} ${pick(LYRIC_WORDS)} ${pick(['and', 'in', 'with', 'under'])} the ${pick(LYRIC_WORDS)}`
const writeLyrics = (t: Track) => {
	if (!t.lyrics) return
	const base = t.path.replace(/\.[^.]+$/, '')
	const lines: string[] = []
	for (let s = 1; s < t.seconds - 2; s += 4) lines.push(lyricLine())
	if (t.lyrics === 'plain') {
		writeFileSync(`${base}.txt`, lines.join('\n') + '\n')
		return
	}
	const stamped = lines.map((l, i) => {
		const sec = 1 + i * 4
		return `[${pad(Math.floor(sec / 60))}:${pad(sec % 60)}.00]${l}`
	})
	writeFileSync(`${base}.lrc`, `[ti:${t.title}]\n[ar:${t.artists[0]}]\n${stamped.join('\n')}\n`)
}

const pool = async (jobs: (() => Promise<void>)[]) => {
	let next = 0
	await Promise.all(
		Array.from({ length: CONCURRENCY }, async () => {
			while (next < jobs.length) await jobs[next++]()
		}),
	)
}

const main = async () => {
	if (existsSync(OUT) && readdirSync(OUT).length) rmSync(OUT, { recursive: true })
	const albums = plan()
	for (const a of albums) mkdirSync(a.dir, { recursive: true })
	const jobs: (() => Promise<void>)[] = []
	for (const a of albums) {
		jobs.push(() => writeImage(join(a.dir, 'cover.jpg'), 500, a.hue, a.initials))
		for (const t of a.tracks) {
			writeLyrics(t)
			jobs.push(() => writeTrack(a, t))
		}
	}
	const artistHues = new Map<string, number>()
	for (const name of [...ARTISTS, VARIOUS]) {
		const hue = int(0, 359)
		artistHues.set(name, hue)
		if (NO_IMAGE_ARTISTS.has(name)) {
			mkdirSync(join(OUT, safe(name)), { recursive: true })
			continue
		}
		mkdirSync(join(OUT, safe(name)), { recursive: true })
		jobs.push(() => writeImage(join(OUT, safe(name), 'folder.jpg'), 400, hue, initialsOf(name)))
	}
	await pool(jobs)
	const trackCount = albums.reduce((n, a) => n + a.tracks.length, 0)
	const manifest = {
		seed: SEED,
		artists: ARTISTS.length + 1,
		albums: albums.length,
		tracks: trackCount,
	}
	writeFileSync(
		join(OUT, '..', 'library-manifest.json'),
		JSON.stringify(manifest, null, '\t') + '\n',
	)
	console.log(JSON.stringify(manifest))
}

await main()
