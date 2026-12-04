const Module = require('node:module')

const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, ...args) {
	const mapped = /^typescript(\/|$)/.test(request)
		? request.replace(/^typescript/, '@typescript/typescript6')
		: request
	return resolveFilename.call(this, mapped, ...args)
}

require('../node_modules/eslint/bin/eslint.js')
