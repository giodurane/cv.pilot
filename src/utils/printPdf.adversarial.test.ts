import { describe, expect, it } from 'vitest';
import { buildPrintableHtml, sanitizePreviewHtml, slugifyFilename } from './printPdf';

describe('printPdf — adversarial hardening', () => {
  it('strips <script> with whitespace in closing tag', () => {
    const dirty = '<div>OK</div><script>alert(1)</script >';
    const clean = sanitizePreviewHtml(dirty);
    expect(clean).not.toContain('alert(1)');
    expect(clean).not.toContain('<script');
  });

  it('strips slash-separated inline event handlers', () => {
    const dirty = '<img/src=x/onerror=alert(1)><svg/onload=alert(2)>';
    const clean = sanitizePreviewHtml(dirty);
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('onload');
  });

  it('strips javascript: URIs and iframe srcdoc payloads', () => {
    const dirty = '<a href="javascript:alert(1)">link</a><iframe srcdoc="<script>alert(1)</script>"></iframe>';
    const clean = sanitizePreviewHtml(dirty);
    expect(clean.toLowerCase()).not.toContain('javascript:');
    expect(clean.toLowerCase()).not.toContain('srcdoc');
  });

  it('handles empty, whitespace, and unicode/RTL strings in sanitizePreviewHtml & slugifyFilename', () => {
    expect(sanitizePreviewHtml('')).toBe('');
    expect(slugifyFilename('')).toBe('cv-piloto-ats');
    expect(slugifyFilename('   ---   ')).toBe('cv-piloto-ats');
    expect(slugifyFilename('طارق المنصور — A320')).toBe('a320');
  });

  it('buildPrintableHtml handles uppercase </HEAD> and preserves existing @page', () => {
    const html = '<HTML><HEAD><STYLE>@page { size: letter; }</STYLE></HEAD><BODY>Hi</BODY></HTML>';
    const printable = buildPrintableHtml(html, 'A4');
    expect(printable).toContain('data-cv-pilot-print="true"');
    expect(printable.match(/@page\s*\{/gi)?.length).toBe(1);
  });
});
