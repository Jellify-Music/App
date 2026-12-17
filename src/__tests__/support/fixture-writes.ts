import { afterAll, afterEach, beforeEach } from 'nitro-ui-harness'

/** The signed-in user whose token undoes the writes, so undoing works after the app signs out. */
export type FixtureUser = { server: string; userId: string; accessToken: string }

type Undo = () => Promise<unknown>

let inTest = false
const afterTest: Undo[] = []
const afterFile: Undo[] = []

async function undoAll(undos: Undo[]) {
	const failures: unknown[] = []
	for (const undo of undos.splice(0).reverse())
		await undo().catch((error: unknown) => failures.push(error))
	if (failures.length > 0) throw failures[0]
}

beforeEach(() => {
	inTest = true
})

afterEach(async () => {
	inTest = false
	await undoAll(afterTest)
})

afterAll(() => undoAll(afterFile))

/**
 * Runs `undo` after the current test, or after the file when called outside a test, even when
 * the test fails or times out.
 */
export function undoLater(undo: Undo) {
	if (inTest) afterTest.push(undo)
	else afterFile.push(undo)
}

/** Calls the fixture server as `user`, and throws when it answers with an error other than 404. */
export async function fixtureRequest(user: FixtureUser, path: string, init: RequestInit = {}) {
	const response = await fetch(`${user.server}${path}`, {
		...init,
		headers: {
			Authorization: `MediaBrowser Token="${user.accessToken}"`,
			'Content-Type': 'application/json',
		},
	})
	if (!response.ok && response.status !== 404)
		throw new Error(`${init.method ?? 'GET'} ${path} answered ${response.status}`)
	return response
}

/** Deletes the item whose id `create` resolves to, as {@link undoLater} does. */
export function deleteLater(user: FixtureUser, create: Promise<string>): Promise<string> {
	undoLater(() =>
		create.then(
			(id) => fixtureRequest(user, `/Items/${id}`, { method: 'DELETE' }),
			() => undefined,
		),
	)
	return create
}

/** Restores the favourite and play state the items have now, as {@link undoLater} does. */
export async function restoreUserDataLater(user: FixtureUser, itemIds: string[]) {
	const path = (id: string) => `/UserItems/${id}/UserData?userId=${user.userId}`
	const saved = await Promise.all(
		itemIds.map(async (id): Promise<[string, string]> => [
			id,
			await (await fixtureRequest(user, path(id))).text(),
		]),
	)
	undoLater(async () => {
		for (const [id, data] of saved)
			await fixtureRequest(user, path(id), { method: 'POST', body: data })
	})
}
