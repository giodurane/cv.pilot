import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildPrintableHtml,
  printHtmlToVectorPdf,
  sanitizePreviewHtml,
  slugifyFilename,
} from './printPdf';

describe('printPdf — adversarial hardening', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.title = 'CV Pilot';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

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

  it('strips javascript: URIs, data:text/html URIs, and dangerous embedded tags (iframe, object, embed, base, meta, form)', () => {
    const dirty = `
      <a href="javascript:alert(1)">link</a>
      <a href="&#x6a;avascript:alert(1)">entity-link</a>
      <a href="data:text/html,<script>alert(1)</script>">data-html</a>
      <iframe srcdoc="<script>alert(1)</script>"></iframe>
      <object data="https://evil.example/a.swf"></object>
      <embed src="https://evil.example/a.swf" />
      <base href="https://evil.example/" />
      <meta http-equiv="refresh" content="0;url=https://evil.example/" />
      <form action="https://evil.example/"><button>Submit</button></form>
    `;
    const clean = sanitizePreviewHtml(dirty);
    const lower = clean.toLowerCase();
    expect(lower).not.toContain('javascript:');
    expect(lower).not.toContain('data:text/html');
    expect(lower).not.toContain('srcdoc');
    expect(lower).not.toContain('<iframe');
    expect(lower).not.toContain('<object');
    expect(lower).not.toContain('<embed');
    expect(lower).not.toContain('<base');
    expect(lower).not.toContain('<meta');
    expect(lower).not.toContain('<form');
  });

  it('neutralizes dangerous CSS (@import, expression(), javascript:) inside <style> and inline style', () => {
    const dirty = `<!DOCTYPE html><html><head><style>
      @import url("https://evil.example/steal.css");
      h1 { color: #0f294a; width: ex/* */pression(alert(1)); background: url(javascript:alert(2)); }
    </style></head><body><p style="background:url(javascript:alert(3))">Safe</p></body></html>`;

    const clean = sanitizePreviewHtml(dirty);
    const lower = clean.toLowerCase();
    expect(clean).toContain('color: #0f294a');
    expect(lower).not.toContain('@import');
    expect(lower).not.toContain('expression(');
    expect(lower).not.toContain('javascript:');
  });

  it('cleans up hidden iframe via fallback timeout when afterprint never fires (Safari/iOS)', async () => {
    vi.useFakeTimers();
    printHtmlToVectorPdf('<h1>Test</h1>', 'A4', 'safari-test');

    const iframe = document.querySelector('iframe') as HTMLIFrameElement | null;
    expect(iframe).not.toBeNull();

    Object.defineProperty(iframe, 'contentWindow', {
      value: {
        document: { fonts: { ready: Promise.resolve() }, images: [] },
        focus: vi.fn(),
        print: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    iframe?.onload?.(new Event('load'));
    await vi.advanceTimersByTimeAsync(0);

    // afterprint never fires; advance past fallback (3000ms) + removal delay (600ms)
    await vi.advanceTimersByTimeAsync(3700);
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.title).toBe('CV Pilot');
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
