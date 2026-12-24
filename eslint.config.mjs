import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
    { ignores: ['playwright-report', 'test-results', 'blob-report', 'all-blob-reports'] },
    js.configs.recommended,
    tseslint.configs.recommendedTypeChecked,
    jsdoc.configs['flat/recommended-typescript-error'],
    {
        languageOptions: {
            globals: globals.node,
            parserOptions: { projectService: { allowDefaultProject: ['eslint.config.mjs'] } },
        },
        rules: {
            'jsdoc/require-jsdoc': [
                'error',
                { require: { MethodDefinition: true, ClassDeclaration: true }, checkConstructors: false },
            ],
            'jsdoc/require-param': ['error', { checkDestructured: false }],
            'jsdoc/check-param-names': ['error', { checkDestructured: false }],
            // The types say what a function returns.
            'jsdoc/require-returns-type': 'off',
        },
    },
    {
        files: ['tests/**/*.ts'],
        extends: [playwright.configs['flat/recommended']],
        rules: {
            // Page objects hold the checks, in methods named "verify...".
            'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^verify'] }],
        },
    },
    { files: ['**/*.mjs'], extends: [tseslint.configs.disableTypeChecked] },
);
