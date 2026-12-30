/**
 * Linting configuration for the SaintsXCTF Web Project.
 * @author Andrew Jarombek
 * @since 1/8/2020
 */

const { fixupConfigRules } = require('@eslint/compat');
const tseslint = require('typescript-eslint');
const react = require('eslint-plugin-react');
const reactHooks = require('eslint-plugin-react-hooks');
const prettier = require('eslint-plugin-prettier/recommended');

module.exports = tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      // eslint-plugin-react 7 still calls context methods that ESLint 10 removed, which @eslint/compat adds back.
      ...fixupConfigRules(react.configs.flat.recommended),
      tseslint.configs.recommended,
      prettier
    ],
    plugins: { 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      'max-len': ['error', { code: 120 }],
      quotes: ['error', 'single', { avoidEscape: true }],
      '@typescript-eslint/no-explicit-any': 'warn',
      // Babel only removes the imports of types that say so.
      '@typescript-eslint/consistent-type-imports': 'error',
      // Components without props use '{}'.
      '@typescript-eslint/no-empty-object-type': 'off',
      'react/prop-types': 'off',
      'react/no-unescaped-entities': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'prettier/prettier': 'error'
    }
  }
);
