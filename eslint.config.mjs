import { FlatCompat } from '@eslint/eslintrc';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const compat = new FlatCompat({
  baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
  resolvePluginsRelativeTo: path.dirname(require.resolve('eslint-config-next/package.json')),
});

const config = [
  { ignores: ['.next/**', 'dist/**', 'coverage/**', '.koali-dev/**', '.koali-ks4-backup/**', '.koali-update-backups/**'] },
  ...compat.extends('next/core-web-vitals'),
];

export default config;
