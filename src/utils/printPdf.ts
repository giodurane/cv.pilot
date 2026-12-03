import type { PageFormat } from '../types/pilot';

/**
 * Removes executable scripts/event handlers for safe iframe preview and printing
 * while preserving all semantic HTML and CSS styles.
 */
export function sanitizePreviewHtml(rawHtml: string): string {
  const withoutScripts = rawHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  return withoutScripts.replace(
    /<([a-z][a-z0-9-]*)([\s/](?:[^>"']|"[^"]*"|'[^']*')*)>/gi,
    (_full, tagName: string, attrs: string) => {
      const cleanedAttrs = attrs
        .replace(/[\s/]+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s/>]+)/gi, (match) =>
          match.startsWith('/') ? ' ' : ''
        )
        .replace(/[\s/]+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s/>]+)/gi, (match) =>
          match.startsWith('/') ? ' ' : ''
        )
        .replace(
          /(\b(?:href|src|action|formaction|xlink:href|data|poster)\s*=\s*)(?:"\s*(?:javascript|vbscript):[^"]*"|'\s*(?:javascript|vbscript):[^']*'|(?:javascript|vbscript):[^\s>]+)/gi,
          '$1""'
        );
      return `<${tagName}${cleanedAttrs}>`;
    }
  );
}

/**
 * Ensures the HTML document has a proper @page print rule matching the chosen
 * page format (A4 or Letter) and clean print color rendering.
 */
export function buildPrintableHtml(rawHtml: string, pageFormat: PageFormat): string {
  const safeHtml = sanitizePreviewHtml(rawHtml);
  const pageSize = pageFormat === 'Letter' ? 'letter' : 'A4';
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

  const cleanup = () => {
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

    setTimeout(() => {
      try {
        win.focus();
        win.print();
      } catch {
        cleanup();
      }
    }, 120);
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
