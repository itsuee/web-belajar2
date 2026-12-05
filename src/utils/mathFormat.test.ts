import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatReadableMathFallback,
  repairCorruptedLatex,
  repairJsonLatexEscapes,
  sanitizeMathExpression,
  splitMathSegments,
  stripMathForPlainSvg,
} from './mathFormat.ts';

test('repairJsonLatexEscapes doubles single-backslash LaTeX escapes inside JSON strings without breaking valid escapes', () => {
  const brokenJson =
    '{"clearerLogic": "Reaksi 2: $CO_{(g)} + \\frac{1}{2}O_{2(g)} \\rightarrow CO_{2(g)}$ dengan $\\Delta H = -283\\text{ kJ}$\\nLangkah baru:\\tYa, \\beta \\neq 0.", "alreadyEscaped": "$\\\\frac{1}{2} \\\\rightarrow \\\\Delta H$", "unicode": "caf\\u00e9"}';

  const repaired = repairJsonLatexEscapes(brokenJson);
  const parsed = JSON.parse(repaired) as {
    clearerLogic: string;
    alreadyEscaped: string;
    unicode: string;
  };

  assert.ok(parsed.clearerLogic.includes('\\frac{1}{2}'));
  assert.ok(parsed.clearerLogic.includes('\\rightarrow'));
  assert.ok(parsed.clearerLogic.includes('\\Delta H'));
  assert.ok(parsed.clearerLogic.includes('\\text{ kJ}'));
  assert.ok(parsed.clearerLogic.includes('\\beta'));
  assert.ok(parsed.clearerLogic.includes('\\neq'));
  assert.ok(parsed.clearerLogic.includes('\nLangkah baru:'));
  assert.equal(parsed.alreadyEscaped, '$\\frac{1}{2} \\rightarrow \\Delta H$');
  assert.equal(parsed.unicode, 'café');
});

test('repairCorruptedLatex recovers form-feed, carriage-return, backspace, and tab control chars', () => {
  const corrupted =
    'Reaksi: $CO_{(g)} + \u000crac{1}{2}O_{2(g)} \u000dightarrow CO_{2(g)}$ dan $\u0008eta + 2\u0009imes 3$';
  const recovered = repairCorruptedLatex(corrupted);

  assert.equal(
    recovered,
    'Reaksi: $CO_{(g)} + \\frac{1}{2}O_{2(g)} \\rightarrow CO_{2(g)}$ dan $\\beta + 2\\times 3$'
  );
});

test('splitMathSegments and sanitizeMathExpression repair stripped ightarrow and spade-rac inside math', () => {
  const raw =
    'Pelan-pelan: $CO_{(g)} + ♠rac{1}{2}O_{2(g)} ightarrow CO_{2(g)}$ dan harga $50 tetap aman.';
  const segments = splitMathSegments(raw);

  assert.equal(segments.length, 3);
  assert.equal(segments[0].type, 'text');
  assert.equal(segments[1].type, 'inline-math');
  assert.equal(
    segments[1].content,
    'CO_{(g)} + \\frac{1}{2}O_{2(g)} \\rightarrow CO_{2(g)}'
  );
  assert.equal(segments[2].type, 'text');
  assert.ok(segments[2].content.includes('$50'));

  assert.equal(
    sanitizeMathExpression('\\\\frac{1}{2} \\\\rightarrow \\\\Delta H'),
    '\\frac{1}{2} \\rightarrow \\Delta H'
  );
});

test('formatReadableMathFallback and stripMathForPlainSvg convert LaTeX to clean readable text', () => {
  assert.equal(
    formatReadableMathFallback('\\Delta H + \\frac{1}{2} \\rightarrow 0'),
    'Δ H + (1/2) → 0'
  );
  assert.equal(
    stripMathForPlainSvg('Hitung $\\Delta H$ reaksi'),
    'Hitung Δ H reaksi'
  );
});
