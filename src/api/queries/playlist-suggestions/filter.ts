import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'

/** Libraries often hold the same song twice, e.g. on an album and a compilation */
const songKey = ({ Name, Artists }: BaseItemDto) =>
	`${Artists?.[0] ?? ''}\n${Name ?? ''}`.toLowerCase()

/**
 * Picks the suggestions to show: the first few that aren't already in the
 * playlist, without repeating a song
 *
 * @param suggestions The suggested tracks, best first
 * @param existing The tracks already in the playlist
 * @param count How many to return
 */
export function pickSuggestions(
	suggestions: BaseItemDto[],
	existing: BaseItemDto[],
	count: number,
): BaseItemDto[] {
	const ids = new Set(existing.map(({ Id }) => Id))
	const songs = new Set(existing.map(songKey))

	const picked: BaseItemDto[] = []

	for (const track of suggestions) {
		if (picked.length === count) break

		if (ids.has(track.Id) || songs.has(songKey(track))) continue

		songs.add(songKey(track))
		picked.push(track)
	}

	return picked
}
