export default [
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: Object.fromEntries(
        'document window performance Worker self console Path2D setTimeout innerWidth innerHeight URL fetch requestAnimationFrame localStorage Response navigator OffscreenCanvas'
          .split(' ')
          .map((k) => [k, 'readonly']),
      ),
    },
    rules: { 'no-undef': 'error', 'no-unused-vars': 'warn', 'no-const-assign': 'error', 'no-redeclare': 'error' },
  },
];
