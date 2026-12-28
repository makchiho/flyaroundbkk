// node tools/dev/undefined.mjs : names that nobody has declared, in all of js/. Two branches can merge without a conflict and still leave such a name
// behind (one takes an import away, the other uses it on a new line), and it is found only when somebody comes to that line. To be run after a merge.
// Needs eslint, once, in any folder outside the checkout: npm i eslint@9 globals ; then LINT=THAT_FOLDER node tools/dev/undefined.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)),
  need = createRequire((process.env.LINT || root).replace(/\/?$/, '/') + 'x.js'),
  { ESLint } = need('eslint'),
  globals = need('globals');
const known = { ...globals.browser, ...globals.worker, ...globals.node };
for (const k of ['AudioWorkletProcessor', 'sampleRate', 'registerProcessor']) known[k] = 'readonly'; // js/sound/worklet.js
known.step = 'readonly'; // the shaders' own, which two tests bring along
const lint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ['**/*.js'],
      languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: known },
      rules: { 'no-undef': 2, 'no-const-assign': 2, 'no-import-assign': 2 },
    },
  ],
});
const files = await lint.lintFiles(['js/**/*.js']),
  bad = files.flatMap((f) =>
    f.messages
      .filter((m) => !/^Definition for rule/.test(m.message))
      .map((m) => `${f.filePath.slice(root.length)}:${m.line} ${m.message}`),
  );
console.log(bad.join('\n') || `undefined ok: ${files.length} files`);
process.exitCode = bad.length ? 1 : 0;
