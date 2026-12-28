// Regras estruturais: imports existem, lógica pura e nenhuma mídia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const SKIP = new Set(['node_modules', 'test-results', 'playwright-report']);
const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .filter((e) => !SKIP.has(e.name))
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = walk(ROOT);
const sources = files.filter((f) => /\.m?js$/.test(f) && !f.includes(`${join(ROOT, 'vendor')}`));
const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)['"](\.{1,2}\/[^'"]+)['"]/gm;
const importsOf = (file) => [...readFileSync(file, 'utf8').matchAll(IMPORT)].map((m) => m[1]);

test('todo import relativo aponta para um arquivo', () => {
  const broken = sources.flatMap((file) => importsOf(file)
    .filter((spec) => !existsSync(resolve(dirname(file), spec)))
    .map((spec) => `${relative(ROOT, file)} -> ${spec}`));
  assert.deepEqual(broken, []);
});

test('src/logic não importa Phaser nem usa DOM', () => {
  const logic = sources.filter((f) => f.startsWith(join(ROOT, 'src', 'logic')));
  assert.ok(logic.length >= 4);
  for (const file of logic) {
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(code, /\b(Phaser|window|document|localStorage|navigator)\b/, file);
    assert.deepEqual(importsOf(file).filter((s) => !/^(\.\/|\.\.\/constants\.js$)/.test(s)), [], file);
  }
});

test('não existe arquivo de imagem nem de áudio em phaser/', () => {
  const media = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac', '.mp4', '.webm']);
  assert.deepEqual(files.filter((f) => media.has(extname(f).toLowerCase())), []);
});

test('package.json não tem dependencies e fixa o Playwright', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  assert.deepEqual(pkg.devDependencies, { '@playwright/test': '1.66.1' });
});
