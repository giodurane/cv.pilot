import type { PageFormat } from '../types/pilot';
import { sanitizeHtml } from './htmlSanitizer';

const FONT_WAIT_TIMEOUT_MS = 1500;
const IMAGE_WAIT_TIMEOUT_MS = 2000;
const AFTERPRINT_FALLBACK_TIMEOUT_MS = 3000;

/**
 * Sanitizes HTML using DOMPurify for safe iframe preview and printing
 * while preserving safe semantic HTML, <style>, @page, and @media print rules.
 */
export function sanitizePreviewHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml);
}

/**
 * Ensures the HTML document has a proper @page print rule matching the chosen
 * page format (A4) and clean print color rendering.
 */
export function buildPrintableHtml(rawHtml: string, _pageFormat: PageFormat = 'A4'): string {
  const safeHtml = sanitizePreviewHtml(rawHtml);
  const pageSize = 'A4';
  const hasPageRule = /@page\s*\{/i.test(safeHtml);

  const printOverrideStyle = `<style data-cv-pilot-print="true">
    ${hasPageRule ? '' : `@page { size: ${pageSize}; margin: 13mm 15mm; }`}
    @media print {
      html, body {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        background: #ffffff !important;
      }
    }
  </style>`;

  if (/<\/head>/i.test(safeHtml)) {
    return safeHtml.replace(/<\/head>/i, `${printOverrideStyle}\n</head>`);
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>CV Aeronáutico ATS</title>
  ${printOverrideStyle}
</head>
<body>
${safeHtml}
</body>
</html>`;
}

function waitWithTimeout(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve();
      }
    }, timeoutMs);

    promise.then(
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve();
        }
      },
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve();
        }
      }
    );
  });
}

async function waitForDocumentAssets(doc: Document | null | undefined): Promise<void> {
  if (!doc) return;

  const fontsReady = (doc as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready;
  if (fontsReady && typeof fontsReady.then === 'function') {
    await waitWithTimeout(fontsReady, FONT_WAIT_TIMEOUT_MS);
  }

  const images = Array.from(doc.images ?? []).filter((img) => !img.complete);
  if (images.length > 0) {
    const imagePromises = images.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        })
    );
    await waitWithTimeout(Promise.all(imagePromises), IMAGE_WAIT_TIMEOUT_MS);
  }
}

/**
 * Prints ONLY the user's CV HTML in an isolated hidden iframe so the browser's
 * "Save as PDF" produces a crisp 100% selectable vector ATS PDF with zero UI chrome.
 */
export function printHtmlToVectorPdf(rawHtml: string, pageFormat: PageFormat, filenameHint?: string): void {
  const printableHtml = buildPrintableHtml(rawHtml, pageFormat);
  const previousTitle = document.title;

  if (filenameHint) {
    document.title = filenameHint;
  }

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  document.body.appendChild(iframe);

  let cleaned = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    document.title = previousTitle;
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 600);
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }

    const handleAfterPrint = () => {
      win.removeEventListener('afterprint', handleAfterPrint);
      cleanup();
    };

    win.addEventListener('afterprint', handleAfterPrint);

    void waitForDocumentAssets(win.document).then(() => {
      if (cleaned) return;
      // Fallback cleanup for Safari/iOS where `afterprint` may not fire reliably
      fallbackTimer = setTimeout(() => {
        win.removeEventListener('afterprint', handleAfterPrint);
        cleanup();
      }, AFTERPRINT_FALLBACK_TIMEOUT_MS);

      try {
        win.focus();
        win.print();
      } catch {
        win.removeEventListener('afterprint', handleAfterPrint);
        cleanup();
      }
    });
  };

  iframe.srcdoc = printableHtml;
}

export function slugifyFilename(baseFilename: string): string {
  return (
    baseFilename
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'cv-piloto-ats'
  );
}

export function downloadHtmlFile(html: string, baseFilename: string): void {
  const safeName = slugifyFilename(baseFilename);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
