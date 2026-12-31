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
// Tests and hooks need JSDoc too.
const TEST_BLOCKS = [
    'ExpressionStatement > CallExpression[callee.name=/^(test|setup)$/]',
    'ExpressionStatement > CallExpression[callee.object.name="test"][callee.property.name=/^(before|after)/]',
];
// Includes parameterless constructors.
const JSDOC_OPTIONS = { require: REQUIRED_JSDOC, checkConstructors: true, exemptEmptyConstructors: false };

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
            // Required on every function and class.
            'jsdoc/require-jsdoc': ['error', JSDOC_OPTIONS],
            // No single-line blocks.
            'jsdoc/multiline-blocks': ['error', { noSingleLineBlocks: true, singleLineTags: [] }],
            'jsdoc/require-description': 'error',
            'jsdoc/require-param': ['error', { checkDestructured: true, checkDestructuredRoots: true }],
            'jsdoc/require-param-description': 'error',
            'jsdoc/require-returns': 'error',
            'jsdoc/require-returns-description': 'error',
            'jsdoc/check-param-names': ['error', { checkDestructured: true }],
            // Types already say it.
            'jsdoc/require-returns-type': 'off',
        },
    },
    {
        files: ['tests/**/*.ts'],
        extends: [playwright.configs['flat/recommended']],
        rules: {
            // Page objects assert in "check..." methods.
            'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^check'] }],
            // Rule options replace, so repeat them.
            'jsdoc/require-jsdoc': ['error', { ...JSDOC_OPTIONS, contexts: TEST_BLOCKS }],
        },
    },
    { files: ['**/*.mjs'], extends: [tseslint.configs.disableTypeChecked] },
);
