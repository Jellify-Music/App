export type GestureMode = 'competing' | 'simultaneous' | 'exclusive'

export class GestureGroup {
	parent: GestureGroup | null = null
	winner: number | null = null
	children: (GestureGroup | GestureLeaf)[]

	constructor(
		readonly mode: GestureMode,
		children: (GestureGroup | GestureLeaf)[],
	) {
		this.children = children
		for (const child of children) child.parent = this
	}

	leaves(): GestureLeaf[] {
		return this.children.flatMap((child) =>
			child instanceof GestureLeaf ? child : child.leaves(),
		)
	}
}

type Node = GestureGroup | GestureLeaf

const ancestry = (leaf: GestureLeaf) => {
	const chain: { group: GestureGroup; index: number }[] = []
	let child: Node = leaf
	let group = leaf.parent
	while (group) {
		chain.push({ group, index: group.children.indexOf(child) })
		child = group
		group = group.parent
	}
	return chain
}

export class GestureLeaf {
	parent: GestureGroup | null = null
	active = false

	constructor(
		readonly cancel: () => void,
		readonly options: { tap?: boolean; multiTap?: boolean } = {},
	) {}

	tryActivate() {
		const chain = ancestry(this)
		const blocked = chain.some(
			({ group, index }) =>
				group.mode !== 'simultaneous' && group.winner !== null && group.winner !== index,
		)
		if (blocked) return false
		this.active = true
		for (const { group, index } of chain) {
			if (group.mode === 'simultaneous' || group.winner === index) continue
			group.winner = index
			group.children.forEach((child, i) => {
				if (i === index) return
				if (child instanceof GestureLeaf) child.cancel()
				else child.leaves().forEach((leaf) => leaf.cancel())
			})
		}
		return true
	}

	release() {
		for (const { group, index } of ancestry(this))
			if (group.winner === index) group.winner = null
	}

	waitsForHigherPriorityTap() {
		if (!this.options.tap) return false
		return ancestry(this).some(
			({ group, index }) =>
				group.mode === 'exclusive' &&
				group.children
					.slice(0, index)
					.some((child) =>
						child instanceof GestureLeaf
							? child.options.multiTap
							: child.leaves().some((leaf) => leaf.options.multiTap),
					),
		)
	}
}
