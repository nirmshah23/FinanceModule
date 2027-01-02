import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    files: ['src/**/*.ts'],
    ignores: ['src/app/core/repositories/**', '**/*.spec.ts', 'src/app/test-database.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['dexie', 'dexie/**'],
          message: 'Access IndexedDB through src/app/core/repositories.',
        }],
      }],
    },
  },
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Element[name=/^table$/i]:not(:has(> TextAttribute[name=mat-table]))',
          message: 'Use Angular Material tables (<table mat-table>) for all tabular listings.',
        },
      ],
    },
  },
);
