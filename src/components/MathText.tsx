import { Fragment } from 'react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import {
  formatReadableMathFallback,
  sanitizeMathExpression,
  splitMathSegments,
} from '../utils/mathFormat';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

function renderKatexHtml(expr: string, displayMode: boolean): string | null {
  try {
    const cleanedExpr = sanitizeMathExpression(expr);
    if (!cleanedExpr) return null;
    return katex.renderToString(cleanedExpr, {
      displayMode,
      throwOnError: true,
      strict: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return null;
  }
}

export function MathText({ text, className = '' }: MathTextProps) {
  if (typeof text !== 'string' || !text) {
    return null;
  }

  const segments = splitMathSegments(text);

  if (segments.length === 0) {
    return null;
  }

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <Fragment key={index}>{segment.content}</Fragment>;
        }
        if (segment.type === 'block-math') {
          const html = renderKatexHtml(segment.content, true);
          if (!html) {
            return (
              <span
                key={index}
                className="block my-1.5 font-mono text-sm text-[var(--text-primary)]"
              >
                {formatReadableMathFallback(segment.content)}
              </span>
            );
          }
          return (
            <span
              key={index}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        const html = renderKatexHtml(segment.content, false);
        if (!html) {
          return (
            <Fragment key={index}>
              {formatReadableMathFallback(segment.content)}
            </Fragment>
          );
        }
        return (
          <span
            key={index}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
