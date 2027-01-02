/// <reference types="bun" />

import { describe, expect, test } from 'bun:test'
import { pickSuggestions } from '../../queries/playlist-suggestions/filter'

const track = (Id: string, Name = Id, artist = 'Artist') => ({ Id, Name, Artists: [artist] })

const ids = (tracks: { Id?: string }[]) => tracks.map(({ Id }) => Id)

describe('pickSuggestions', () => {
	test('takes the first suggestions up to the count, in order', () => {
		const suggestions = [track('a'), track('b'), track('c')]

		expect(ids(pickSuggestions(suggestions, [], 2))).toEqual(['a', 'b'])
	})

	test('skips tracks already in the playlist, bringing in the next', () => {
		const suggestions = [track('a'), track('b'), track('c')]

		expect(ids(pickSuggestions(suggestions, [track('a')], 2))).toEqual(['b', 'c'])
	})

	test('skips another copy of a song in the playlist', () => {
		const suggestions = [track('copy', 'Song'), track('b')]

		expect(ids(pickSuggestions(suggestions, [track('original', 'song')], 5))).toEqual(['b'])
	})

	test('suggests a song only once', () => {
		const suggestions = [track('album', 'Song'), track('compilation', 'Song')]

		expect(ids(pickSuggestions(suggestions, [], 5))).toEqual(['album'])
	})

	test('keeps songs of the same name by different artists', () => {
		const suggestions = [track('a', 'Intro', 'One'), track('b', 'Intro', 'Two')]

		expect(ids(pickSuggestions(suggestions, [], 5))).toEqual(['a', 'b'])
	})
})
