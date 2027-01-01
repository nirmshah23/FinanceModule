import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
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
