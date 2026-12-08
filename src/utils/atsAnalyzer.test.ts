import { describe, expect, it } from 'vitest';
import { PILOT_PRESETS } from '../data/presets';
import { renderPilotTemplate } from '../templates/renderTemplates';
import { analyzeHtmlForAts, extractAtsPlainText } from './atsAnalyzer';

const CLEAN_CV_HTML = renderPilotTemplate(
  'easa-classic',
  PILOT_PRESETS[1].data.en,
  'A4',
  'en'
);

function findCheck(html: string, id: string, lang: 'en' | 'es' = 'en') {
  const report = analyzeHtmlForAts(html, lang);
  const check = report.checks.find((c) => c.id === id);
  if (!check) throw new Error(`Missing check ${id}`);
  return { report, check };
}

describe('extractAtsPlainText', () => {
  it('extracts text strictly in DOM reading order while stripping scripts, styles, and media', () => {
    const html = `<!doctype html><html><head><style>body{color:red}</style></head><body>
      <script>alert('x')</script>
      <h1>JANE DOE</h1>
      <img src="photo.jpg" alt="hidden" />
      <svg><text>Ignored SVG</text></svg>
      <p>Line one<br/>Line two</p>
      <table><tr><th>TT</th><th>PIC</th></tr><tr><td>3,000 h</td><td>1,200 h</td></tr></table>
      <ul><li>EASA ATPL(A)</li></ul>
    </body></html>`;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const text = extractAtsPlainText(doc);

    expect(text).toContain('JANE DOE');
    expect(text).toContain('Line one\nLine two');
    expect(text).toContain('TT | PIC');
    expect(text).toContain('3,000 h | 1,200 h');
    expect(text).toContain('- EASA ATPL(A)');
    expect(text).not.toContain('alert');
    expect(text).not.toContain('color:red');
    expect(text).not.toContain('Ignored SVG');
  });
});

describe('analyzeHtmlForAts', () => {
  it('scores a clean aviation template 100/100 with excellent grade in both EN and ES', () => {
    const enReport = analyzeHtmlForAts(CLEAN_CV_HTML, 'en');
    expect(enReport.score).toBe(100);
    expect(enReport.grade).toBe('excellent');
    expect(enReport.gradeLabel).toContain('Excellent');
    expect(enReport.errorCount).toBe(0);
    expect(enReport.warningCount).toBe(0);
    expect(enReport.detectedKeywords).toHaveLength(7);
    expect(enReport.missingKeywords).toHaveLength(0);

    const esHtml = renderPilotTemplate('easa-classic', PILOT_PRESETS[0].data.es, 'A4', 'es');
    const esReport = analyzeHtmlForAts(esHtml, 'es');
    expect(esReport.score).toBe(100);
    expect(esReport.gradeLabel).toContain('Excelente');
    expect(esReport.detectedKeywords).toHaveLength(7);
  });

  it('penalizes images, SVGs, and canvases as critical ATS errors', () => {
    const html = CLEAN_CV_HTML.replace('</main>', '<img src="face.png" /><svg></svg></main>');
    const { report, check } = findCheck(html, 'no-media');
    expect(check.status).toBe('error');
    expect(check.impact).toBe(18);
    expect(report.score).toBe(82);
  });

  it('detects nested tables, merged cells, and excessive table usage', () => {
    const nested = CLEAN_CV_HTML.replace(
      '</main>',
      '<table><tr><td><table><tr><td>Nested</td></tr></table></td></tr></table></main>'
    );
    expect(findCheck(nested, 'tables').check.status).toBe('error');

    const colspan = CLEAN_CV_HTML.replace('<th scope="col">PIC</th>', '<th scope="col" colspan="2">PIC</th>');
    expect(findCheck(colspan, 'tables').check.status).toBe('error');

    const fourTables = CLEAN_CV_HTML.replace(
      '</main>',
      '<table><tr><td>1</td></tr></table><table><tr><td>2</td></tr></table></main>'
    );
    expect(findCheck(fourTables, 'tables').check.status).toBe('warning');
  });

  it('flags multi-column CSS layouts as errors and flexbox as warning', () => {
    const gridHtml = CLEAN_CV_HTML.replace('</style>', '.cols { display: grid; float: left; position: absolute; column-count: 2; }</style>');
    const { check: gridCheck } = findCheck(gridHtml, 'layout-columns');
    expect(gridCheck.status).toBe('error');
    expect(gridCheck.message).toContain('display: grid');
    expect(gridCheck.message).toContain('float');
    expect(gridCheck.message).toContain('position: absolute/fixed');
    expect(gridCheck.message).toContain('column-count');

    const flexHtml = CLEAN_CV_HTML.replace('</style>', '.row { display: flex; }</style>');
    expect(findCheck(flexHtml, 'layout-columns').check.status).toBe('warning');
  });

  it('warns on custom non-standard fonts while accepting standard ATS fonts', () => {
    const customFont = CLEAN_CV_HTML.replace('Arial, Helvetica, sans-serif', '"Papyrus", fantasy');
    const { check } = findCheck(customFont, 'fonts');
    expect(check.status).toBe('warning');
    expect(check.message).toContain('Papyrus');
  });

  it('warns on CSS pseudo-element content and <header>/<footer> tags', () => {
    const withTraps = CLEAN_CV_HTML
      .replace('</style>', 'li::before { content: "• "; }</style>')
      .replace('<div class="cv-top">', '<header class="cv-top">')
      .replace('</div>', '</header>');
    const { check } = findCheck(withTraps, 'css-traps');
    expect(check.status).toBe('warning');
    expect(check.message).toContain('::before/::after');
    expect(check.message).toContain('<header>');
  });

  it('warns when emojis or icon-font glyphs appear in text', () => {
    const emojiHtml = CLEAN_CV_HTML.replaceAll('CARLOS MENDOZA RUIZ', '✈️ CARLOS MENDOZA RUIZ');
    expect(findCheck(emojiHtml, 'special-chars').check.status).toBe('warning');
  });

  it('validates semantic heading hierarchy (single h1 + multiple h2)', () => {
    const noH1 = CLEAN_CV_HTML.replace(/<h1[^>]*>.*?<\/h1>/s, '<p>NAME</p>');
    expect(findCheck(noH1, 'headings').check.status).toBe('error');

    const twoH1 = CLEAN_CV_HTML.replace('</main>', '<h1>Second</h1></main>');
    expect(findCheck(twoH1, 'headings').check.status).toBe('warning');
  });

  it('flags missing email or phone in extracted text', () => {
    const noEmail = CLEAN_CV_HTML.replace('carlos.mendoza.pilot@example.com', 'no-email');
    const { check } = findCheck(noEmail, 'contact');
    expect(check.status).toBe('error');
    expect(check.message).toContain('email');
  });

  it('evaluates aviation keyword coverage and document word count boundaries', () => {
    const bareHtml = '<!doctype html><html><body><h1>JOHN SMITH</h1><h2>Summary</h2><h2>Work</h2><p>john@example.com +1 555 010 2020 Software engineer building web apps.</p></body></html>';
    const report = analyzeHtmlForAts(bareHtml, 'en');
    expect(report.checks.find((c) => c.id === 'aviation-keywords')?.status).toBe('error');
    expect(report.checks.find((c) => c.id === 'length')?.status).toBe('warning');
    expect(report.missingKeywords.length).toBeGreaterThanOrEqual(5);

    const longFiller = Array.from({ length: 1000 }, () => 'flight').join(' ');
    const longHtml = CLEAN_CV_HTML.replace('</main>', `<p>${longFiller}</p></main>`);
    expect(findCheck(longHtml, 'length').check.status).toBe('warning');
  });

  it('classifies good, needs-work, and critical grades accurately', () => {
    const withFlex = CLEAN_CV_HTML.replace('</style>', '.r{display:flex;}</style>');
    expect(analyzeHtmlForAts(withFlex, 'en').grade).toBe('good');

    const withOneError = CLEAN_CV_HTML.replace('+34 000 000 000', 'no-phone');
    const needsWork = analyzeHtmlForAts(withOneError, 'en');
    expect(needsWork.grade).toBe('needs-work');
    expect(needsWork.checks.find((c) => c.id === 'contact')?.message).toContain('phone');

    const broken = `<html><head><style>body{display:grid;font-family:ComicPapyrus;}</style></head>
      <body><img src="x"/><svg></svg><p>Too short</p></body></html>`;
    const report = analyzeHtmlForAts(broken, 'en');
    expect(report.grade).toBe('critical');
    expect(report.errorCount).toBeGreaterThanOrEqual(2);
    expect(report.score).toBeLessThan(60);
  });

  it('treats a single candidate photo (img.cv-photo) as an advisory warning instead of an error', () => {
    const withPhoto = CLEAN_CV_HTML.replace(
      '<div class="cv-top">',
      '<div class="cv-top"><img class="cv-photo" src="data:image/jpeg;base64,AAAA" alt="" />'
    );
    const report = analyzeHtmlForAts(withPhoto, 'en');
    const mediaCheck = report.checks.find((c) => c.id === 'no-media');
    expect(mediaCheck?.status).toBe('warning');
    expect(report.score).toBe(95);
    expect(report.grade).toBe('good');
  });
});
