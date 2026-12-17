type Value = string | number | boolean | ArrayBuffer

const stores = new Map<string, Map<string, Value>>()

export class MMKV {
	readonly id: string
	private readonly data: Map<string, Value>

	constructor(configuration?: { id?: string }) {
		this.id = configuration?.id ?? 'mmkv.default'
		if (this.id === '') throw new Error('MMKV id must not be empty')
		this.data = stores.get(this.id) ?? new Map()
		stores.set(this.id, this.data)
	}

	get length() {
		return this.data.size
	}

	get byteSize() {
		return 0
	}

	set(key: string, value: Value) {
		if (key === '') throw new Error('MMKV key must not be empty')
		this.data.set(key, value)
	}

	getString(key: string) {
		const value = this.data.get(key)
		return typeof value === 'string' ? value : undefined
	}

	getNumber(key: string) {
		const value = this.data.get(key)
		return typeof value === 'number' ? value : undefined
	}

	getBoolean(key: string) {
		const value = this.data.get(key)
		return typeof value === 'boolean' ? value : undefined
	}

	getBuffer(key: string) {
		const value = this.data.get(key)
		return value instanceof ArrayBuffer ? value.slice(0) : undefined
	}

	contains(key: string) {
		return this.data.has(key)
	}

	remove(key: string) {
		return this.data.delete(key)
	}

	getAllKeys() {
		return [...this.data.keys()]
	}

	clearAll() {
		this.data.clear()
	}

	trim() {}
}

export function resetMMKVStores() {
	stores.clear()
}
