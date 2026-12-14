/**
 * Pure, deterministic HTML5 / CSS / JS optimization helpers for generated static sites.
 * Zero external runtime dependencies — safe across all Node/Electron builds and strict CSP.
 */

/**
 * Minifies generated CSS safely while preserving string literals, url(...), calc(...) spacing,
 * and progressive-enhancement fallback declarations.
 */
export function optimizeCss(rawCss: string): string {
  if (!rawCss) return '';

  // Tokenize strings and url(...) literals so we never corrupt data URIs or font names
  const literals: string[] = [];
  const placeholder = (i: number) => `__VSL_CSS_LIT_${i}__`;

  let out = rawCss.replace(
    /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\(\s*(?:[^)'"]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*\)/g,
    (match) => {
      if (match.startsWith('/*')) {
        // Strip comments (preserve /*! important license comments if any)
        return match.startsWith('/*!') ? match : '';
      }
      const idx = literals.push(match) - 1;
      return placeholder(idx);
    }
  );

  // Collapse whitespace around structural punctuation while keeping calc() operator spaces intact
  out = out
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .replace(/\s*>\s*/g, '>')
    .replace(/\s*~\s*/g, '~')
    .trim();

  // Restore string & url() literals
  out = out.replace(/__VSL_CSS_LIT_(\d+)__/g, (_m, idxStr) => literals[Number(idxStr)] ?? '');

  return out;
}

/**
 * Safely compacts ES5-compatible browser JavaScript by stripping full-line comments,
 * block comments (outside strings/regexes), and redundant indentation without risking
 * ASI (Automatic Semicolon Insertion) breakage or string corruption.
 */
export function optimizeJs(rawJs: string): string {
  if (!rawJs) return '';

  const lines = rawJs.split(/\r?\n/);
  const kept: string[] = [];
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) continue;

    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx === -1) continue;
      line = line.slice(endIdx + 2).trim();
      inBlockComment = false;
      if (!line) continue;
    }

    // Skip single-line comment lines safely (never strips URLs inside strings)
    if (line.startsWith('//')) continue;

    // Strip block comments starting at line start
    if (line.startsWith('/*') && !line.startsWith('/*!')) {
      const endIdx = line.indexOf('*/', 2);
      if (endIdx === -1) {
        inBlockComment = true;
        continue;
      }
      line = line.slice(endIdx + 2).trim();
      if (!line) continue;
    }

    kept.push(line);
  }

  return kept.join('\n');
}

/**
 * Minifies generated HTML5 documents while preserving <pre>, <code>, <textarea>, <script>, and <style>
 * blocks verbatim so code snippets, JSON bootstraps, and preformatted prose are never altered.
 */
export function optimizeHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  const protectedBlocks: string[] = [];
  const token = (i: number) => `<!--VSL_KEEP_${i}-->`;

  let html = rawHtml.replace(
    /<(pre|code|textarea|script|style)(\b[^>]*)?>[\s\S]*?<\/\1>/gi,
    (match) => {
      const idx = protectedBlocks.push(match) - 1;
      return token(idx);
    }
  );

  // Strip non-IE HTML comments (except our placeholder tokens)
  html = html.replace(/<!--(?!VSL_KEEP_\d+-->)(?!\[if)[\s\S]*?-->/g, '');

  // Collapse whitespace between tags and leading line indentation
  html = html
    .replace(/>\s+</g, '><')
    .replace(/\r?\n\s+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  // Restore protected blocks verbatim
  html = html.replace(/<!--VSL_KEEP_(\d+)-->/g, (_m, idxStr) => protectedBlocks[Number(idxStr)] ?? '');

  return html;
}
