/** Lists, never deletes, the items tests left on the fixture: `bun testing/fixture-server/list-leftovers.ts [server URL]`. */
import { describeItem, leftovers, type FixtureItem } from './leftovers'

const server = (process.argv[2] ?? 'http://127.0.0.1:8096').replace(/\/+$/, '')
const client =
	'MediaBrowser Client="fixture-leftovers", Device="cli", DeviceId="fixture-leftovers", Version="1"'

async function call<T>(path: string, token?: string, body?: unknown): Promise<T> {
	const response = await fetch(`${server}${path}`, {
		method: body === undefined ? 'GET' : 'POST',
		headers: {
			Authorization: token === undefined ? client : `${client}, Token="${token}"`,
			'Content-Type': 'application/json',
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	})
	if (!response.ok) throw new Error(`${path} answered ${response.status}`)
	return (await response.json()) as T
}

const { AccessToken } = await call<{ AccessToken: string }>(
	'/Users/AuthenticateByName',
	undefined,
	{ Username: 'demo', Pw: '' },
)
const users = await call<{ Id: string; Name: string }[]>('/Users', AccessToken)
let count = 0
for (const user of users) {
	const { Items } = await call<{ Items: FixtureItem[] }>(
		`/Users/${user.Id}/Items?Recursive=true&IncludeItemTypes=Playlist,BoxSet&Fields=DateCreated,ChildCount`,
		AccessToken,
	)
	for (const item of leftovers(Items)) {
		console.log(describeItem(item, user.Name))
		count++
	}
}
console.log(count === 0 ? `No leftovers on ${server}` : `${count} leftovers on ${server}`)
