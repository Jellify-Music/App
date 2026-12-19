import { describe, expect, it } from 'bun:test'
import { applyOverrides, portOverrides } from '../../lib/overrides'

describe('portOverrides', () => {
	it('only the rewrite on iOS gets the collapsed tab bar and leave search steps', () => {
		expect(portOverrides('rewrite', 'ios').map(({ file }) => file)).toEqual([
			'flows/settings/flow.yaml',
			'flows/quick-actions/flow.yaml',
			'flows/discover/flow.yaml',
			'flows/quick-actions/flow.yaml',
		])
		expect(portOverrides('upstream', 'ios')).toEqual([])
		expect(portOverrides('rewrite', 'android').map(({ file }) => file)).toEqual([
			'flows/home/flow.yaml',
		])
	})
})

describe('applyOverrides', () => {
	const override = { file: 'flows/a.yaml', after: '# anchor\n', insert: '- swipe\n' }

	it('inserts the step after the anchor of its file only', () => {
		expect(applyOverrides('x\n# anchor\ny\n', 'flows/a.yaml', [override])).toBe(
			'x\n# anchor\n- swipe\ny\n',
		)
		expect(applyOverrides('x\n# anchor\ny\n', 'flows/b.yaml', [override])).toBe(
			'x\n# anchor\ny\n',
		)
	})

	it('fails when upstream moved the anchor', () => {
		expect(() => applyOverrides('x\n', 'flows/a.yaml', [override])).toThrow('anchor not found')
	})
})
