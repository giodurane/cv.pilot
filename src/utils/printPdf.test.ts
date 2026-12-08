import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildPrintableHtml,
  printHtmlToVectorPdf,
  sanitizePreviewHtml,
  slugifyFilename,
} from './printPdf';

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

  it('allows safe URI protocols (https, http, mailto, tel, data:image) and preserves @page/@media print', () => {
    const html = `<!DOCTYPE html><html><head><style>@page{size:A4}@media print{body{color:#111}}</style></head><body>
      <a href="https://pilot.example.com">Web</a>
      <a href="mailto:crew@example.com">Mail</a>
      <a href="tel:+34600112233">Tel</a>
      <img src="data:image/png;base64,iVBORw0KGgo=" alt="badge" />
    </body></html>`;

    const clean = sanitizePreviewHtml(html);
    expect(clean).toContain('href="https://pilot.example.com"');
    expect(clean).toContain('href="mailto:crew@example.com"');
    expect(clean).toContain('href="tel:+34600112233"');
    expect(clean).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(clean).toContain('@page{size:A4}');
    expect(clean).toContain('@media print');
  });
});

describe('buildPrintableHtml', () => {
  it('preserves existing @page rules and adds print color-adjust styles inside <head>', () => {
    const html = '<!doctype html><html><head><style>@page { size: A4; margin: 10mm; }</style></head><body><h1>CV</h1></body></html>';
    const printable = buildPrintableHtml(html, 'A4');

    expect(printable).toContain('print-color-adjust: exact');
    expect(printable.match(/@page\s*\{/g)?.length).toBe(1);
  });

  it('wraps raw HTML fragments and injects the A4 @page size', () => {
    const fragment = '<h1>PILOT</h1><p>ATPL(A)</p>';
    const printableA4 = buildPrintableHtml(fragment, 'A4');

    expect(printableA4).toContain('<!DOCTYPE html>');
    expect(printableA4).toContain('size: A4;');
  });
});

describe('printHtmlToVectorPdf', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    document.title = 'Original Title';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('prints via a hidden iframe (no window.open), awaits fonts.ready, and cleans up on afterprint', async () => {
    const openSpy = vi.spyOn(window, 'open');
    printHtmlToVectorPdf('<!DOCTYPE html><html><body><h1>CV</h1><script>evil()</script></body></html>', 'A4', 'pilot-cv');

    expect(openSpy).not.toHaveBeenCalled();
    expect(document.title).toBe('pilot-cv');

    const iframe = document.querySelector('iframe') as HTMLIFrameElement | null;
    expect(iframe).not.toBeNull();
    expect(iframe?.style.position).toBe('fixed');
    expect(iframe?.style.width).toBe('0px');
    expect(iframe?.style.height).toBe('0px');
    expect(iframe?.srcdoc).not.toContain('<script');

    const printMock = vi.fn();
    const focusMock = vi.fn();
    const listeners: Record<string, Array<() => void>> = {};
    Object.defineProperty(iframe, 'contentWindow', {
      value: {
        document: {
          fonts: { ready: Promise.resolve() },
          images: [],
        },
        focus: focusMock,
        print: printMock,
        addEventListener: (evt: string, cb: () => void) => {
          listeners[evt] = listeners[evt] ?? [];
          listeners[evt].push(cb);
        },
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    iframe?.onload?.(new Event('load'));
    await vi.advanceTimersByTimeAsync(0);

    expect(focusMock).toHaveBeenCalledTimes(1);
    expect(printMock).toHaveBeenCalledTimes(1);

    for (const cb of listeners.afterprint ?? []) cb();
    expect(document.title).toBe('Original Title');

    await vi.advanceTimersByTimeAsync(650);
    expect(document.querySelector('iframe')).toBeNull();
  });
});

describe('slugifyFilename', () => {
  it('normalizes accents, symbols, and falls back safely on empty input', () => {
    expect(slugifyFilename('Laura García Valverde — ATPL(A)')).toBe('laura-garcia-valverde-atpl-a');
    expect(slugifyFilename('   !!!   ')).toBe('cv-piloto-ats');
  });
});
