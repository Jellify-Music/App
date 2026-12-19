import { defineConfig, globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import tsParser from '@typescript-eslint/parser'
import typescriptEslint from '@typescript-eslint/eslint-plugin'
import unusedImports from 'eslint-plugin-unused-imports'

export default defineConfig([
	globalIgnores([
		'.nitro/**',
		'android/**',
		'ios/**',
		'vendor/**',
		'patches/**',
		'**/nitrogen/**',
		'**/node_modules/**',
		'src/configs/env.generated.ts',
		'src/configs/styling/toast-icon-font.generated.ts',
	]),
	js.configs.recommended,
	react.configs.flat.recommended,
	typescriptEslint.configs['flat/recommended'],
	{
		languageOptions: {
			parser: tsParser,
			globals: {
				...globals.browser,
				...globals.node,
			},
		},

		plugins: {
			'unused-imports': unusedImports,
		},

		rules: {
			'react/react-in-jsx-scope': 'off',
			'@typescript-eslint/no-unused-vars': 'off',
			'unused-imports/no-unused-imports': 'error',
			'@typescript-eslint/no-require-imports': 'off',
			'@typescript-eslint/no-empty-object-type': 'off',
			'react/prop-types': 'off',
			'@typescript-eslint/no-explicit-any': 'error',
			'no-mixed-spaces-and-tabs': 'off',
			semi: ['error', 'never'],
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'react',
							importNames: ['useMemo', 'useCallback'],
							message:
								'`useMemo` and `useCallback` are not necessary since this project uses the React Compiler for automatic memoization.',
						},
					],
				},
			],
		},

		settings: {
			react: {
				version: 'detect',
			},
		},
	},
	{
		files: ['**/*.ts', '**/*.tsx'],

		languageOptions: {
			parserOptions: {
				project: ['./tsconfig.eslint.json'],
				tsconfigRootDir: import.meta.dirname,
			},
		},

		rules: {
			'@typescript-eslint/no-deprecated': 'error',
		},
	},
])
