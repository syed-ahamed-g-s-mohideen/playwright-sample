import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const REQUIRED_JSDOC = {
    ArrowFunctionExpression: true,
    ClassDeclaration: true,
    ClassExpression: true,
    FunctionDeclaration: true,
    FunctionExpression: true,
    MethodDefinition: true,
};
// Tests and hooks need a comment as much as a method does.
const TEST_BLOCKS = [
    'ExpressionStatement > CallExpression[callee.name=/^(test|setup)$/]',
    'ExpressionStatement > CallExpression[callee.object.name="test"][callee.property.name=/^(before|after)/]',
];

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
            // Every function and class says what it is for, and every option it takes is named.
            'jsdoc/require-jsdoc': ['error', { require: REQUIRED_JSDOC, checkConstructors: true }],
            'jsdoc/require-description': 'error',
            'jsdoc/require-param': ['error', { checkDestructured: true, checkDestructuredRoots: true }],
            'jsdoc/require-param-description': 'error',
            'jsdoc/require-returns': 'error',
            'jsdoc/require-returns-description': 'error',
            'jsdoc/check-param-names': ['error', { checkDestructured: true }],
            // The types say what a function returns.
            'jsdoc/require-returns-type': 'off',
        },
    },
    {
        files: ['tests/**/*.ts'],
        extends: [playwright.configs['flat/recommended']],
        rules: {
            // Page objects hold the checks, in methods named "check...".
            'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^check'] }],
            // A rule's options replace the ones above, so what is required is said again.
            'jsdoc/require-jsdoc': [
                'error',
                { require: REQUIRED_JSDOC, contexts: TEST_BLOCKS, checkConstructors: true },
            ],
        },
    },
    { files: ['**/*.mjs'], extends: [tseslint.configs.disableTypeChecked] },
);
