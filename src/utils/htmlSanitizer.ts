import DOMPurify from 'dompurify';

const FORBIDDEN_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'base',
  'meta',
  'link',
  'form',
  'noscript',
];

const FORBIDDEN_ATTRS = ['srcdoc', 'formaction'];

const SAFE_URI_REGEXP =
  /^(?:(?:https?|mailto|tel):|data:image\/(?:png|jpeg|jpg|gif|webp|avif|bmp|x-icon|svg\+xml)(?:;[a-z0-9=+-]+)*,|#)/i;

/**
 * Strips dangerous CSS constructs (expression, javascript:/vbscript:/data:text/html URLs,
 * @import, -moz-binding, behavior) while preserving safe CV layout rules like @page and @media print.
 */
export function sanitizeCssText(css: string): string {
  if (!css) return '';

  // Remove CSS comments first so obfuscated payloads like `ex/* */pression(` cannot bypass checks
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

  return withoutComments
    .replace(/@import\b[^;]*(?:;|$)/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, 'none')
    .replace(/expression\s*\(/gi, 'none(')
    .replace(/(?:javascript|vbscript)\s*:/gi, 'blocked:')
    .replace(/data\s*:\s*text\/html/gi, 'blocked:')
    .replace(/-moz-binding\s*:[^;]*(?:;|$)/gi, '')
    .replace(/behavior\s*:[^;]*(?:;|$)/gi, '');
}

let hooksRegistered = false;

function ensureHooks(): void {
  if (hooksRegistered) return;
  hooksRegistered = true;

  DOMPurify.addHook('afterSanitizeElements', (currentNode) => {
    if (
      currentNode &&
      currentNode.nodeName &&
      currentNode.nodeName.toUpperCase() === 'STYLE'
    ) {
      currentNode.textContent = sanitizeCssText(currentNode.textContent ?? '');
    }
  });

  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    if (!data || !data.attrName) return;
    const lowerName = data.attrName.toLowerCase();
    if (lowerName.startsWith('on')) {
      data.keepAttr = false;
      return;
    }
    if (lowerName === 'style' && typeof data.attrValue === 'string') {
      data.attrValue = sanitizeCssText(data.attrValue);
    }
  });
}

/**
 * Sanitizes HTML documents and fragments using DOMPurify.
 * Preserves full-document structure (<!DOCTYPE html>, <html>, <head>, <style>, @page, @media print)
 * when given a full document, and preserves fragments when given a fragment.
 */
export function sanitizeHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  ensureHooks();

  const isFullDocument = /^\s*(?:<!doctype\b|<html\b)|<head\b|<body\b/i.test(rawHtml);
  const hasDoctype = /^\s*<!doctype\s+html\b/i.test(rawHtml);
  const htmlLangMatch = isFullDocument
    ? rawHtml.match(/<html\b[^>]*\blang\s*=\s*["']([a-z]{2}(?:-[A-Z]{2})?)["']/i)
    : null;

  let sanitized = DOMPurify.sanitize(rawHtml, {
    WHOLE_DOCUMENT: isFullDocument,
    ADD_TAGS: ['style'],
    ADD_ATTR: ['scope', 'lang'],
    ADD_URI_SAFE_ATTR: ['scope', 'lang'],
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: FORBIDDEN_ATTRS,
    ALLOW_DATA_ATTR: true,
    ALLOWED_URI_REGEXP: SAFE_URI_REGEXP,
  });

  if (htmlLangMatch && /^[\s\S]*?<html>/i.test(sanitized)) {
    sanitized = sanitized.replace(/<html>/i, `<html lang="${htmlLangMatch[1]}">`);
  }

  if (hasDoctype && !/^\s*<!doctype\b/i.test(sanitized)) {
    return `<!DOCTYPE html>\n${sanitized}`;
  }

  return sanitized;
}
