/**
 * Copies what the Keycloak theme shares with the app into `keycloak-theme/`:
 * the colour and depth tokens from `app/globals.css`, the logos, and the
 * appearance script. Run it after changing any of them, or any file in the
 * theme's `resources`:
 *
 *   bun run keycloak:sync
 *   bun run keycloak:sync --check   (changes nothing, fails when out of date)
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const THEME = path.join(ROOT, 'keycloak-theme/echno');

const read = (file: string) => readFileSync(file, 'utf8');

/** Every `--name` a stylesheet reads through `var()`. */
function tokensUsed(css: string): string[] {
  return [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]);
}

/**
 * The `:root` rules of the app's stylesheet, cut down to the tokens that
 * `consumer` reads, directly or through another token.
 */
export function extractTokens(globals: string, consumer: string): string {
  const source = globals.replaceAll(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...source.matchAll(/(?:^|\n)(:root[^{}]*)\{([^{}]*)\}/g)].map(
    ([, selector, body]) => ({
      // A rule can also name an app-only class, such as `.on-deep`.
      selector: selector
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.startsWith(':root'))
        .join(', '),
      declarations: [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(
        ([, name, value]) => ({
          name,
          value: value
            .replaceAll(/\s+/g, ' ')
            .replaceAll('( ', '(')
            .replaceAll(' )', ')')
            .trim(),
        })
      ),
    })
  );

  const declarations = rules.flatMap((rule) => rule.declarations);
  const needed = new Set<string>();
  const queue = tokensUsed(consumer);
  for (let name = queue.pop(); name; name = queue.pop()) {
    if (needed.has(name)) continue;
    needed.add(name);
    for (const declaration of declarations) {
      if (declaration.name === name) {
        queue.push(...tokensUsed(declaration.value));
      }
    }
  }

  const kept = rules
    .map(({ selector, declarations: all }) => ({
      selector,
      lines: all
        .filter(({ name }) => needed.has(name))
        .map(({ name, value }) => `  ${name}: ${value};`),
    }))
    .filter(({ lines }) => lines.length > 0)
    .map(({ selector, lines }) => `${selector} {\n${lines.join('\n')}\n}`);

  return `/* Generated from app/globals.css by scripts/sync-keycloak-theme.ts. Do not edit. */\n\n${kept.join('\n\n')}\n`;
}

/**
 * Adds a content hash to each file named on a `styles=` or `scripts=` line.
 * Browsers keep theme files for a month and Keycloak changes their address
 * only on its own upgrades, so an edit would otherwise go unseen.
 */
export function stampVersions(
  properties: string,
  contentOf: (file: string) => string
): string {
  return properties.replaceAll(
    /^(styles|scripts)=(.*)$/gm,
    (_line, key: string, files: string) => {
      const stamped = files
        .trim()
        .split(/\s+/)
        .map((file) => {
          const name = file.split('?')[0];
          const hash = createHash('sha256')
            .update(contentOf(name))
            .digest('hex');
          return `${name}?v=${hash.slice(0, 8)}`;
        });
      return `${key}=${stamped.join(' ')}`;
    }
  );
}

/** What every generated file should hold, keyed by absolute path. */
export function buildOutputs(): Map<string, string> {
  const globals = read(path.join(ROOT, 'app/globals.css'));
  const appearance = read(path.join(THEME, 'login/resources/js/appearance.js'));
  const outputs = new Map<string, string>();

  for (const type of ['login', 'account']) {
    const resources = path.join(THEME, type, 'resources');
    const styles = read(path.join(resources, 'css/echno.css'));
    outputs.set(
      path.join(resources, 'css/tokens.css'),
      extractTokens(globals, styles)
    );
    for (const logo of ['echno-logo.svg', 'echno-mark.svg']) {
      outputs.set(
        path.join(resources, 'img', logo),
        read(path.join(ROOT, 'public', logo))
      );
    }
    outputs.set(path.join(resources, 'js/appearance.js'), appearance);

    const properties = path.join(THEME, type, 'theme.properties');
    outputs.set(
      properties,
      stampVersions(read(properties), (name) => {
        const file = path.join(resources, name);
        return outputs.get(file) ?? read(file);
      })
    );
  }
  return outputs;
}

/** Generated files whose content on disk is missing or out of date. */
export function staleOutputs(outputs = buildOutputs()): string[] {
  return [...outputs]
    .filter(([file, content]) => {
      try {
        return read(file) !== content;
      } catch {
        return true;
      }
    })
    .map(([file]) => file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outputs = buildOutputs();
  const stale = staleOutputs(outputs);
  const names = stale.map((file) => path.relative(ROOT, file)).join('\n  ');
  if (stale.length === 0) {
    console.log('The Keycloak theme is up to date.');
  } else if (process.argv.includes('--check')) {
    console.error(`Out of date, run "bun run keycloak:sync":\n  ${names}`);
    process.exitCode = 1;
  } else {
    for (const file of stale) writeFileSync(file, outputs.get(file)!);
    console.log(`Updated:\n  ${names}`);
  }
}
