export interface MathSegment {
  type: 'text' | 'inline-math' | 'block-math';
  content: string;
}

const VALID_JSON_ESCAPE_CHARS = new Set(['"', '\\', '/', 'b', 'f', 'n', 'r', 't', 'u']);

const TAB_LATEX_STEM_RE =
  /^(?:times|text|textbf|textit|textrm|textsf|texttt|theta|Theta|tau|tan|tanh|tilde|triangle|top|to(?![a-zA-Z])|therefore|tfrac|tiny|tab)/;

const NEWLINE_LATEX_STEM_RE =
  /^(?:eq|abla|u|leq|geq|otin|atural|i|ewline)(?![a-zA-Z])/;

/**
 * Repairs LLM JSON output where LaTeX commands inside JSON string values were
 * written with a single backslash (e.g. "\frac", "\rightarrow", "\Delta", "\text")
 * instead of properly escaped "\\" backslashes.
 *
 * Without this pre-pass, JSON.parse either throws SyntaxError ("\Delta", "\alpha")
 * or silently converts "\f" -> "\u000c" (form-feed / spade glyph), "\r" -> "\u000d",
 * "\t" -> tab, "\b" -> backspace, and "\n" -> newline ("\neq").
 */
export function repairJsonLatexEscapes(rawJson: string): string {
  if (typeof rawJson !== 'string' || !rawJson) return rawJson;

  let out = '';
  let inString = false;
  let inMath = false;

  for (let i = 0; i < rawJson.length; i += 1) {
    const ch = rawJson[i];

    if (!inString) {
      out += ch;
      if (ch === '"') {
        inString = true;
        inMath = false;
      }
      continue;
    }

    if (ch === '"') {
      out += ch;
      inString = false;
      inMath = false;
      continue;
    }

    if (ch === '$') {
      out += ch;
      if (rawJson[i + 1] === '$') {
        out += '$';
        i += 1;
        inMath = !inMath;
      } else {
        const nextAfterDollar = rawJson[i + 1];
        // Ignore currency like "$50" when toggling math tracking
        if (!inMath && nextAfterDollar && /\s|\d/.test(nextAfterDollar)) {
          // keep inMath = false
        } else {
          inMath = !inMath;
        }
      }
      continue;
    }

    if (ch !== '\\') {
      out += ch;
      continue;
    }

    const next = rawJson[i + 1];
    if (next === undefined) {
      out += ch;
      continue;
    }

    // Properly escaped "\\" in JSON — preserve both backslashes untouched
    if (next === '\\') {
      out += '\\\\';
      i += 1;
      continue;
    }

    if (next === '"' || next === '/') {
      out += '\\' + next;
      i += 1;
      continue;
    }

    if (next === 'u') {
      const hex = rawJson.slice(i + 2, i + 6);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        out += '\\u' + hex;
        i += 5;
      } else {
        // e.g. "\uparrow", "\underline", "\upsilon"
        out += '\\\\u';
        i += 1;
      }
      continue;
    }

    const afterEscape = rawJson.slice(i + 1);
    const hasLetterAfter = /^[a-zA-Z]/.test(rawJson[i + 2] ?? '');

    if ((next === 'f' || next === 'r' || next === 'b') && hasLetterAfter) {
      // "\frac", "\forall", "\rightarrow", "\Rightarrow", "\rho", "\beta", "\bar", "\binom"
      out += '\\\\' + next;
      i += 1;
      continue;
    }

    if (next === 't' && hasLetterAfter) {
      if (inMath || TAB_LATEX_STEM_RE.test(afterEscape.slice(1))) {
        out += '\\\\t';
        i += 1;
        continue;
      }
      out += '\\t';
      i += 1;
      continue;
    }

    if (next === 'n' && hasLetterAfter) {
      if (NEWLINE_LATEX_STEM_RE.test(afterEscape.slice(1))) {
        out += '\\\\n';
        i += 1;
        continue;
      }
      out += '\\n';
      i += 1;
      continue;
    }

    if (!VALID_JSON_ESCAPE_CHARS.has(next)) {
      // e.g. "\Delta", "\alpha", "\cdot", "\sqrt", "\sum", "\left", "\{", "\$"
      out += '\\\\' + next;
      i += 1;
      continue;
    }

    out += '\\' + next;
    i += 1;
  }

  return out;
}

/**
 * Recovers control characters (\f -> \u000c, \r -> \u000d, \b -> \u0008, \t -> \u0009)
 * that may already exist in parsed strings (e.g. from older cached responses or
 * single-backslash JSON parses) back into proper LaTeX commands.
 */
export function repairCorruptedLatex(input: string): string {
  if (typeof input !== 'string' || !input) return '';

  let fixed = input
    // Form feed (\f) before a letter (e.g. "\u000crac" -> "\frac") or literal spade glyph before rac{
    .replace(/\u000c(?=[a-zA-Z])/g, '\\f')
    .replace(/[\u2660\uFFFD]rac(?=\s*\{)/g, '\\frac')
    // Backspace (\b) before a letter (e.g. "\u0008eta" -> "\beta", "\u0008ar" -> "\bar")
    .replace(/\u0008(?=[a-zA-Z])/g, '\\b')
    // Carriage return (\r) before a letter (e.g. "\u000dightarrow" -> "\rightarrow")
    .replace(/\u000d(?=[a-zA-Z])/g, '\\r')
    // Tab (\t) before unmistakable LaTeX command stems
    .replace(
      /\u0009(?=(?:times|text|textbf|textit|textrm|textsf|texttt|theta|Theta|tau|tan|tanh|tilde|triangle|top|to(?![a-zA-Z])|therefore|tfrac|tiny))/g,
      '\\t'
    );

  // Repair math-internal sequences where control characters or stripped prefixes remain inside $...$
  fixed = fixed.replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g, (mathToken) =>
    mathToken
      .replace(/\u0009(?=[a-zA-Z])/g, '\\t')
      .replace(/\n(?=(?:eq|abla|u|leq|geq|otin|atural|i|ewline)(?![a-zA-Z]))/g, '\\n')
      .replace(/(?<![\\a-zA-Z])ightarrow\b/g, '\\rightarrow')
      .replace(/(?<![\\a-zA-Z])Rightarrow\b/g, '\\Rightarrow')
      .replace(/(?<![\\a-zA-Z])rac(?=\s*\{)/g, '\\frac')
  );

  return fixed;
}

/**
 * Normalizes an extracted KaTeX expression before rendering.
 */
export function sanitizeMathExpression(expr: string): string {
  const repaired = repairCorruptedLatex(expr)
    .replace(/\u000c(?=[a-zA-Z])/g, '\\f')
    .replace(/\u0008(?=[a-zA-Z])/g, '\\b')
    .replace(/\u000d(?=[a-zA-Z])/g, '\\r')
    .replace(/\u0009(?=[a-zA-Z])/g, '\\t')
    .replace(/\n(?=(?:eq|abla|u|leq|geq|otin|atural|i|ewline)(?![a-zA-Z]))/g, '\\n')
    .replace(/(?<![\\a-zA-Z])ightarrow\b/g, '\\rightarrow')
    .replace(/(?<![\\a-zA-Z])Rightarrow\b/g, '\\Rightarrow')
    .replace(/(?<![\\a-zA-Z])[\u2660\uFFFD]?rac(?=\s*\{)/g, '\\frac')
    // Collapse accidental double-escaped commands like \\frac -> \frac without touching line breaks \\
    .replace(/\\\\([a-zA-Z]+)/g, '\\$1')
    .trim();

  return repaired;
}

/**
 * Produces readable plain text when a LaTeX expression fails KaTeX parsing
 * so the UI never displays raw ugly red KaTeX error spans.
 */
export function formatReadableMathFallback(expr: string): string {
  return sanitizeMathExpression(expr)
    .replace(/\\rightarrow|\\to\b/g, '→')
    .replace(/\\Rightarrow|\\implies\b/g, '⇒')
    .replace(/\\leftarrow/g, '←')
    .replace(/\\leftrightarrow/g, '↔')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\Sigma\b/g, 'Σ')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\leq\b/g, '≤')
    .replace(/\\geq\b/g, '≥')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1/$2)')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\ce\{([^{}]*)\}/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips $...$ / $$...$$ for SVG <text> nodes that cannot embed KaTeX HTML.
 */
export function stripMathForPlainSvg(input: string): string {
  if (typeof input !== 'string' || !input) return '';
  return repairCorruptedLatex(input).replace(/\$\$?([\s\S]*?)\$\$?/g, (_, inner: string) =>
    formatReadableMathFallback(inner)
  );
}

/**
 * Splits mixed prose + LaTeX math ($...$ or $$...$$) into safe render segments.
 * Currency strings like "$50" or "$ 10" stay plain text rather than triggering math mode.
 */
export function splitMathSegments(input: string): MathSegment[] {
  if (typeof input !== 'string' || !input) return [];

  const normalizedInput = repairCorruptedLatex(input);
  const segments: MathSegment[] = [];
  let cursor = 0;
  const len = normalizedInput.length;

  const pushText = (text: string) => {
    if (!text) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === 'text') {
      prev.content += text;
    } else {
      segments.push({ type: 'text', content: text });
    }
  };

  while (cursor < len) {
    const dollarIdx = normalizedInput.indexOf('$', cursor);
    if (dollarIdx === -1) {
      pushText(normalizedInput.slice(cursor));
      break;
    }

    // Escaped dollar \$
    if (dollarIdx > 0 && normalizedInput[dollarIdx - 1] === '\\') {
      pushText(normalizedInput.slice(cursor, dollarIdx - 1) + '$');
      cursor = dollarIdx + 1;
      continue;
    }

    // Block math $$...$$
    if (normalizedInput[dollarIdx + 1] === '$') {
      const closeIdx = normalizedInput.indexOf('$$', dollarIdx + 2);
      if (closeIdx !== -1) {
        const inner = normalizedInput.slice(dollarIdx + 2, closeIdx).trim();
        if (inner.length > 0) {
          pushText(normalizedInput.slice(cursor, dollarIdx));
          segments.push({ type: 'block-math', content: sanitizeMathExpression(inner) });
          cursor = closeIdx + 2;
          continue;
        }
      }
      pushText(normalizedInput.slice(cursor, dollarIdx + 2));
      cursor = dollarIdx + 2;
      continue;
    }

    // Inline math $...$
    // Must not start with whitespace and must not cross newlines
    const afterOpen = normalizedInput[dollarIdx + 1];
    if (!afterOpen || /\s/.test(afterOpen)) {
      pushText(normalizedInput.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    let closeIdx = dollarIdx + 1;
    let foundClose = false;
    while (closeIdx < len) {
      const ch = normalizedInput[closeIdx];
      if (ch === '\n') break;
      if (ch === '$' && normalizedInput[closeIdx - 1] !== '\\') {
        foundClose = true;
        break;
      }
      closeIdx++;
    }

    if (!foundClose || closeIdx === dollarIdx + 1) {
      pushText(normalizedInput.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    const innerRaw = normalizedInput.slice(dollarIdx + 1, closeIdx);
    // Avoid treating trailing-space "$50 and $100" pairs or pure numbers as math
    const endsWithSpace = /\s$/.test(innerRaw);
    const looksLikeCurrencyOnly = /^\d+(?:[.,]\d+)?(?:\s|$)/.test(innerRaw);
    if (endsWithSpace || looksLikeCurrencyOnly) {
      pushText(normalizedInput.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    pushText(normalizedInput.slice(cursor, dollarIdx));
    segments.push({ type: 'inline-math', content: sanitizeMathExpression(innerRaw) });
    cursor = closeIdx + 1;
  }

  return segments;
}
