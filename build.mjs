import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const foundation = ['00-tokens.css', '01-foundation.css', '02-glass.css'];

// Check structural balance while ignoring comments, strings and escaped characters.
// Imports are disallowed so the bundle cannot depend on network resources.
function validateCss(css, filename) {
  const stack = [];
  const closing = { '}': '{', ')': '(', ']': '[' };
  function fail(index, message) {
    const line = css.slice(0, index).split('\n').length;
    throw new Error(`${filename}:${line}: ${message}`);
  }
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) fail(i, 'Unterminated comment');
      i = end + 1;
    } else if (c === '"' || c === "'") {
      const start = i;
      for (i++; i < css.length && css[i] !== c; i++) {
        if (css[i] === '\\') i++;
        else if (css[i] === '\n' || css[i] === '\r') fail(start, 'Unterminated string');
      }
      if (i >= css.length) fail(start, 'Unterminated string');
    } else if (c === '\\') {
      i++;
    } else if (c === '@') {
      // CSS identifiers can contain hexadecimal escapes, e.g. @\\69mport.
      const match = css.slice(i + 1).match(/^(?:[a-zA-Z0-9_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|[^\n\r\f]))+/);
      const name = match?.[0].replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?|\\([^\n\r\f])/g,
        (_, hex, escaped) => hex ? String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff)) : escaped);
      if (name?.toLowerCase() === 'import') fail(i, '@import is not allowed; add a numbered local theme file');
      if (match) i += match[0].length;
    } else if ('{(['.includes(c)) {
      stack.push({ c, i });
    } else if (Object.hasOwn(closing, c)) {
      if (stack.pop()?.c !== closing[c]) fail(i, `Unexpected ${c}`);
    }
  }
  if (stack.length) {
    const last = stack.at(-1);
    fail(last.i, `Unclosed ${last.c}`);
  }
}

async function build() {
  const theme = join(root, 'theme');
  const entries = await readdir(theme, { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && entry.name.endsWith('.css')).map(entry => {
    const match = entry.name.match(/^(\d+)-[a-z0-9]+(?:-[a-z0-9]+)*\.css$/);
    if (!match) throw new Error(`Invalid theme filename: ${entry.name}`);
    const number = Number(match[1]);
    if (!Number.isSafeInteger(number)) throw new Error(`Invalid theme number: ${entry.name}`);
    return { name: entry.name, number };
  }).sort((a, b) => a.number - b.number);
  for (let i = 1; i < files.length; i++) {
    if (files[i - 1].number === files[i].number) {
      throw new Error(`Duplicate theme number: ${files[i - 1].name}, ${files[i].name}`);
    }
  }
  for (const name of foundation) {
    if (!files.some(file => file.name === name)) throw new Error(`Missing foundation file: ${name}`);
  }
  const parts = [];
  for (const { name } of files) {
    const css = (await readFile(join(theme, name), 'utf8')).replace(/\r\n?/g, '\n').trimEnd();
    if (!css.trim()) throw new Error(`Empty theme file: ${name}`);
    validateCss(css, name);
    parts.push(`/* ${name} */\n${css}\n`);
  }
  const bundle = parts.join('\n');
  validateCss(bundle, 'dist/theme.css');
  const dist = join(root, 'dist');
  await mkdir(dist, { recursive: true });
  const temp = join(dist, `.theme-${randomUUID()}.tmp`);
  try {
    await writeFile(temp, bundle, { flag: 'wx' });
    await rename(temp, join(dist, 'theme.css'));
  } finally {
    await rm(temp, { force: true });
  }
  console.log(`Built dist/theme.css from ${files.length} files`);
}

build().catch(error => {
  console.error(`CSS build failed: ${error.message}`);
  process.exitCode = 1;
});
