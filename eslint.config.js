import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/playwright-report',
      '**/test-results',
      '**/demo-results',
      '**/dist',
      '**/dev-dist',
      '**/coverage',
      'api/**',
      'docs/**',
      '.claude/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'warn',
    },
  },
  // Which languages exist is known in one place, so adding one never needs a search.
  {
    files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}', 'content/src/**/*.ts'],
    ignores: ['packages/language/**', '**/*.test.{ts,tsx}', '**/testing/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'BinaryExpression[operator=/^[!=]==?$/] > Literal[value=/^(en|vi)$/]',
          'ArrayExpression > Literal[value="vi"]',
          'TSUnionType > TSLiteralType > Literal[value="vi"]',
        ].map((selector) => ({
          selector,
          message:
            'Use LANGUAGES, Language, useLanguage() or otherLanguage() of @dreamylearn/language.',
        })),
      ],
    },
  },
  // What only authors need must not make the children's download bigger.
  {
    files: ['apps/kids/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@dreamylearn/lesson-schema/authoring',
              message: 'Only for the Studio and the content tools.',
            },
          ],
        },
      ],
    },
  },
  // Command-line scripts report through the console.
  { files: ['**/scripts/**'], rules: { 'no-console': 'off' } },
);
