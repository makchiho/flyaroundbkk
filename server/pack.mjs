// What has to be sent to Cloudflare, made on this machine; asks nobody for an account and sends nothing:
//   node server/pack.mjs DIR     ->  DIR/index.js        the whole server in one file
//                                    DIR/metadata.json   how it goes up, as wrangler.jsonc says
//                                    DIR/closed.json     the same with the door shut (OPEN = no)
// The requests themselves are in README.md, "Bringing it out". Needs wrangler (npm i wrangler, or set WRANGLER).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
/** a .jsonc without its comments and last commas; strings stay as they are */
export const plain = (s) =>
  JSON.parse(
    s
      .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[^]*?\*\//g, (_, q) => q ?? '')
      .replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, q) => q ?? ''),
  );
export function metadata(c, vars = {}) {
  const v = { ...c.vars, ...vars };
  return {
    main_module: 'index.js',
    compatibility_date: c.compatibility_date,
    bindings: [
      ...Object.entries(v).map(([name, text]) => ({ name, type: 'plain_text', text })),
      ...c.durable_objects.bindings.map((b) => ({ name: b.name, type: 'durable_object_namespace', class_name: b.class_name })),
      ...c.ratelimits.map((r) => ({ name: r.name, type: 'ratelimit', namespace_id: r.namespace_id, simple: r.simple })),
    ],
    exports: c.exports,
    code_update_strategy: c.durable_objects.code_update_strategy,
    observability: c.observability,
  };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('where to? node server/pack.mjs DIR');
  const out = resolve(process.argv[2]),
    c = plain(readFileSync(here + 'wrangler.jsonc', 'utf8')),
    [cmd, ...first] = (process.env.WRANGLER || 'npx wrangler').split(' ');
  mkdirSync(out, { recursive: true });
  execFileSync(cmd, [...first, 'deploy', '--dry-run', '--outdir', out], {
    cwd: here,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' },
  });
  for (const f of ['README.md', 'index.js.map']) rmSync(`${out}/${f}`, { force: true });
  const code = readFileSync(`${out}/index.js`, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');
  writeFileSync(`${out}/index.js`, code);
  writeFileSync(`${out}/metadata.json`, JSON.stringify(metadata(c)));
  writeFileSync(`${out}/closed.json`, JSON.stringify(metadata(c, { OPEN: 'no' })));
  console.log(
    `${c.name}: index.js ${(code.length / 1024).toFixed(0)} kB, for ${c.vars.ORIGINS}, OPEN ${c.vars.OPEN}, WORLD ${c.vars.WORLD}`,
  );
}
