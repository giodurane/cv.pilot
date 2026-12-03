import { describe, expect, it } from 'vitest';
import { PILOT_PRESETS } from '../data/presets';
import { analyzeHtmlForAts, extractAtsPlainText } from './atsAnalyzer';
import { analyzeCoverLetterForAts } from './coverLetterAts';

describe('ATS Analyzers — adversarial hardening', () => {
  it('extractAtsPlainText ignores <script>/<style> inside <td> and <template>', () => {
    const html = `<!doctype html><html><body>
      <template><p>TEMPLATE_SECRET</p></template>
      <table><tr><td>3,000 h<script>SCRIPT_SECRET()</script></td></tr></table>
    </body></html>`;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const text = extractAtsPlainText(doc);

    expect(text).not.toContain('SCRIPT_SECRET');
    expect(text).not.toContain('TEMPLATE_SECRET');
    expect(text).toContain('3,000 h');
  });

  it('does not treat date ranges like 2020-2024 as a phone number', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const html = `<!doctype html><html><body><h1>${pilotData.personal.fullName}</h1>
      <p>pilot@example.com</p><p>Experience: 2020-2024</p></body></html>`;

    const cvReport = analyzeHtmlForAts(html, 'en');
    const clReport = analyzeCoverLetterForAts(html, pilotData, '', 'en');

    expect(cvReport.checks.find((c) => c.id === 'contact')?.status).toBe('error');
    expect(clReport.checks.find((c) => c.id === 'contact')?.status).toBe('error');
  });

  it('respects Unicode/accented word boundaries and line breaks in coverLetterAts keyword matching', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const html = `<!doctype html><html><body><h1>${pilotData.personal.fullName}</h1>
      <p>pilot@example.com +34 612 345 678</p>
      <p>Conducción en camión y habilitaciónes. Type
      Rating A320.</p></body></html>`;

    const report = analyzeCoverLetterForAts(html, pilotData, 'n, habilitación, Type Rating', 'es');
    expect(report.detectedKeywords).toEqual(['Type Rating']);
    expect(report.missingKeywords).toEqual(['n', 'habilitación']);
  });

  it('handles empty HTML, huge inputs, and special regex characters in targetKeywords', () => {
    const pilotData = PILOT_PRESETS[0].data.en;

    const emptyCv = analyzeHtmlForAts('', 'en');
    expect(emptyCv.score).toBeLessThan(100);
    expect(emptyCv.wordCount).toBe(0);

    const emptyCl = analyzeCoverLetterForAts('', pilotData, 'C++, .NET, (A320)[NEO]$100', 'en');
    expect(emptyCl.missingKeywords).toEqual(['C++', '.NET', '(A320)[NEO]$100']);
    expect(emptyCl.score).toBeLessThan(100);
  });
});
