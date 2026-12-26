import React from 'react';

/**
 * Splits a mixed Traditional Chinese + Number/ASCII string (e.g. "500元券", "滿 3,000 元", "配件88折")
 * into tokens so numerals & Latin characters automatically render in angular mechanical
 * Chakra Petch italic typography with boosted scale, while Chinese renders in heavy Noto Sans TC.
 */
export function splitMotorsportTokens(text: string): Array<{ text: string; isAsciiNum: boolean }> {
  if (!text) return [];
  const regex = /([0-9A-Za-z$,.%+#/-]+)/g;
  const result: Array<{ text: string; isAsciiNum: boolean }> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      result.push({ text: text.slice(lastIdx, match.index), isAsciiNum: false });
    }
    result.push({ text: match[0], isAsciiNum: true });
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    result.push({ text: text.slice(lastIdx), isAsciiNum: false });
  }

  return result;
}

interface MixedMotorsportTextProps {
  text: string;
  className?: string;
  numClassName?: string;
  cjkClassName?: string;
}

export function MixedMotorsportText({
  text,
  className = '',
  numClassName = 'font-mecha italic font-bold text-[1.16em] tracking-tight mx-[0.03em]',
  cjkClassName = '',
}: MixedMotorsportTextProps) {
  const tokens = splitMotorsportTokens(text);

  return (
    <span className={className}>
      {tokens.map((tok, i) =>
        tok.isAsciiNum ? (
          <span key={i} className={numClassName}>
            {tok.text}
          </span>
        ) : (
          <span key={i} className={cjkClassName}>
            {tok.text}
          </span>
        )
      )}
    </span>
  );
}
