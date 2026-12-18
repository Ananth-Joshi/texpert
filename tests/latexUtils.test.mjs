import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {
  extractLatexErrors,
  isValidProjectId,
  needsSecondLatexPass,
  resolveSafeAssetPath,
  stripLatexCodeFences,
} from '../src/lib/latexUtils.ts';

test('isValidProjectId accepts safe IDs and rejects traversal/invalid characters', () => {
  assert.equal(isValidProjectId('abc123_DEF-9'), true);
  assert.equal(isValidProjectId('../secret'), false);
  assert.equal(isValidProjectId('folder/file'), false);
  assert.equal(isValidProjectId(''), false);
  assert.equal(isValidProjectId(null), false);
});

test('resolveSafeAssetPath strips directories and keeps files inside targetDir', () => {
  const baseDir = path.resolve('tmp-compile-dir');
  const safePath = resolveSafeAssetPath(baseDir, 'figures/seal.png');
  assert.equal(safePath, path.join(baseDir, 'seal.png'));

  assert.throws(() => resolveSafeAssetPath(baseDir, '..'), /Invalid asset filename/);
  assert.throws(() => resolveSafeAssetPath(baseDir, '.'), /Invalid asset filename/);
  assert.throws(() => resolveSafeAssetPath(baseDir, '   '), /Invalid asset filename/);
});

test('stripLatexCodeFences unwraps markdown latex blocks cleanly', () => {
  const fenced = '```latex\n\\documentclass{article}\n\\begin{document}\nHi\n\\end{document}\n```';
  assert.equal(
    stripLatexCodeFences(fenced),
    '\\documentclass{article}\n\\begin{document}\nHi\n\\end{document}'
  );

  const plain = '\\documentclass{article}';
  assert.equal(stripLatexCodeFences(plain), plain);
});

test('extractLatexErrors pulls compiler error lines and redacts tempDir', () => {
  const tempDir = '/tmp/texpert-xyz';
  const sampleLog = [
    `(${tempDir}/document.tex`,
    '! Undefined control sequence.',
    `l.14 \\badmacro ${tempDir}/document.tex`,
    'No pages of output.',
  ].join('\n');

  const errors = extractLatexErrors(sampleLog, tempDir);
  assert.ok(errors.includes('! Undefined control sequence.'));
  assert.ok(errors.some((line) => line.includes('l.14') && !line.includes(tempDir)));
});

test('needsSecondLatexPass detects cross-reference rerun warnings', () => {
  assert.equal(
    needsSecondLatexPass('LaTeX Warning: Label(s) may have changed. Rerun to get cross-references right.'),
    true
  );
  assert.equal(needsSecondLatexPass('Output written on document.pdf (1 page).'), false);
});
