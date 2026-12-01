import { describe, expect, it } from 'vitest';
import { buildPrintableHtml, sanitizePreviewHtml, slugifyFilename } from './printPdf';

describe('sanitizePreviewHtml', () => {
  it('strips script tags and inline event handlers while keeping styles and content', () => {
    const dirty = `<!doctype html><html><head><style>h1{color:#000}</style><script>window.evil=1</script></head>
      <body onload="evil()"><h1 onclick="steal()">PILOT</h1></body></html>`;

    const clean = sanitizePreviewHtml(dirty);
    expect(clean).toContain('<style>h1{color:#000}</style>');
    expect(clean).toContain('<h1>PILOT</h1>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onload=');
    expect(clean).not.toContain('onclick=');
  });
});

describe('buildPrintableHtml', () => {
  it('preserves existing @page rules and adds print color-adjust styles inside <head>', () => {
    const html = '<!doctype html><html><head><style>@page { size: A4; margin: 10mm; }</style></head><body><h1>CV</h1></body></html>';
    const printable = buildPrintableHtml(html, 'A4');

    expect(printable).toContain('print-color-adjust: exact');
    expect(printable.match(/@page\s*\{/g)?.length).toBe(1);
  });

  it('wraps raw HTML fragments and injects the selected @page size', () => {
    const fragment = '<h1>PILOT</h1><p>ATPL(A)</p>';
    const printableLetter = buildPrintableHtml(fragment, 'Letter');
    const printableA4 = buildPrintableHtml(fragment, 'A4');

    expect(printableLetter).toContain('<!DOCTYPE html>');
    expect(printableLetter).toContain('size: letter;');
    expect(printableA4).toContain('size: A4;');
  });
});

describe('slugifyFilename', () => {
  it('normalizes accents, symbols, and falls back safely on empty input', () => {
    expect(slugifyFilename('Laura García Valverde — ATPL(A)')).toBe('laura-garcia-valverde-atpl-a');
    expect(slugifyFilename('   !!!   ')).toBe('cv-piloto-ats');
  });
});
