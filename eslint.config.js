// @ts-check
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Background, content scripts and lib/ must stay framework-free so React never
// ships inside scripts injected into other sites (e.g. YouTube).
const frameworkFreeImports = {
  patterns: [
    {
      regex: '^react(-dom)?(/.*)?$',
      message:
        'React is only for extension pages (popup, blocked). Keep background, content scripts and lib/ framework-free.',
    },
    {
      regex: '(^|/)components(/|$)',
      message: 'components/ is React-only. Move shared logic into lib/ instead.',
    },
  ],
};

export default defineConfig([
  {
    ignores: [
      '.output/',
      '.wxt/',
      'node_modules/',
      'storybook-static/',
      '.design-system/',
      '!.storybook',
    ],
  },

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,

  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // No escape hatches from the type system.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],

      // Extension APIs are promise-based; unhandled promises fail silently.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',

      // Consistency and correctness.
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },

  {
    files: [
      'lib/**',
      'entrypoints/background.ts',
      'entrypoints/background/**',
      'entrypoints/*.content.ts',
      'entrypoints/*.content/**',
    ],
    rules: {
      'no-restricted-imports': ['error', frameworkFreeImports],
    },
  },

  // Base components know nothing about the app, so they can't reach into it.
  {
    files: ['components/base/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)(components/)?app(/|$)',
              message:
                'components/base/ is agnostic to the app. Move this to components/app/, or pass it in as a prop.',
            },
          ],
        },
      ],
    },
  },

  // Node scripts (pnpm design:build) report what they did on the console.
  {
    files: ['scripts/**'],
    ignores: ['scripts/**/runtime/**'],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' },
  },

  // Story conventions (CSF), for *.stories.tsx in components/ and assets/, and .storybook/.
  storybook.configs['flat/recommended'],

  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
