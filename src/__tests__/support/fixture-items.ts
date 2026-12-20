/**
 * Looks fixture items up by name. Jellyfin derives item ids from file paths, so the ids depend on
 * where the fixture lives (FIXTURE_ROOT) and differ between machines and CI; names come from the
 * seeded generator and are the same everywhere.
 */

/** "Distant Oceans" by 'Apostrophe Kid, an MP3 track on "Oceans and Voices". */
export const FIXTURE_TRACK_NAME = 'Distant Oceans'
/** A 9-track FLAC album. */
export const FIXTURE_FLAC_ALBUM_NAME = 'Rising Windows'
/** An 8-track MP3 album. */
export const FIXTURE_MP3_ALBUM_NAME = 'Oceans and Voices'

type FixtureSession = { server: string; userId: string; accessToken: string }

async function findItemId(
	{ server, userId, accessToken }: FixtureSession,
	type: 'Audio' | 'MusicAlbum',
	name: string,
): Promise<string> {
	const query = `userId=${userId}&Recursive=true&IncludeItemTypes=${type}&SearchTerm=${encodeURIComponent(name)}`
	const response = await fetch(`${server}/Items?${query}`, {
		headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
	})
	if (!response.ok) throw new Error(`Looking up ${type} "${name}" failed with ${response.status}`)
	const { Items } = (await response.json()) as { Items: { Id: string; Name: string }[] }
	const matches = Items.filter((item) => item.Name === name)
	if (matches.length !== 1)
		throw new Error(
			`Expected one ${type} named "${name}" on the fixture, found ${matches.length}`,
		)
	return matches[0].Id
}

export const findFixtureTrackId = (session: FixtureSession, name = FIXTURE_TRACK_NAME) =>
	findItemId(session, 'Audio', name)

export const findFixtureAlbumId = (session: FixtureSession, name: string) =>
	findItemId(session, 'MusicAlbum', name)
