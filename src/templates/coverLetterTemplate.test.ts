import { describe, expect, it } from 'vitest';
import { getDefaultCoverLetter } from '../data/coverLetterPresets';
import { PILOT_PRESETS, TEMPLATES } from '../data/presets';
import { analyzeCoverLetterForAts } from '../utils/coverLetterAts';
import { buildPrintableHtml } from '../utils/printPdf';
import { renderCoverLetterTemplate } from './coverLetterTemplate';

describe('renderCoverLetterTemplate & getDefaultCoverLetter', () => {
  it('renders ATS-100 valid HTML across all 3 templates, 2 formats, and 2 languages', () => {
    const formats = ['A4', 'Letter'] as const;
    const languages = ['en', 'es'] as const;

    for (const tpl of TEMPLATES) {
      for (const format of formats) {
        for (const lang of languages) {
          const pilotData = PILOT_PRESETS[0].data[lang];
          const coverLetter = getDefaultCoverLetter(lang, pilotData);
          const html = renderCoverLetterTemplate(pilotData, coverLetter, tpl.id, format, lang);
          const report = analyzeCoverLetterForAts(html, pilotData, coverLetter.targetKeywords, lang);

          expect(html).toContain(`<html lang="${lang}">`);
          expect(html).toContain('<div class="letter-top">');
          expect(html).not.toContain('<header');
          expect(html).not.toContain('<footer');
          expect(html).toContain(pilotData.personal.fullName);
          expect(html).toContain(coverLetter.companyName);
          expect(html).toContain(coverLetter.salutation);
          expect(html).toContain(coverLetter.signature);
          expect(report.score).toBe(100);
          expect(report.errorCount).toBe(0);
          expect(report.grade).toBe('excellent');
          expect(report.wordCount).toBeGreaterThanOrEqual(180);
          expect(report.wordCount).toBeLessThanOrEqual(320);
        }
      }
    }
  });

  it('produces ATS-100 cover letters for every pilot preset in EN and ES without branded flight school names', () => {
    const brandedSchools = /FTEJerez|Flight Training Europe|BAA Training|European Flyers|Embry-Riddle|Politécnica/i;

    for (const preset of PILOT_PRESETS) {
      for (const lang of ['en', 'es'] as const) {
        const pilotData = preset.data[lang];
        const coverLetter = getDefaultCoverLetter(lang, pilotData);
        const serialized = JSON.stringify(coverLetter);

        expect(serialized).not.toMatch(brandedSchools);

        const html = renderCoverLetterTemplate(
          pilotData,
          coverLetter,
          preset.recommendedTemplate,
          preset.recommendedFormat,
          lang
        );
        const report = analyzeCoverLetterForAts(html, pilotData, coverLetter.targetKeywords, lang);

        expect(report.score).toBe(100);
        expect(report.missingKeywords).toEqual([]);
      }
    }
  });

  it('sets @page size rules for A4 and Letter and stays compatible with buildPrintableHtml', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);

    const a4Html = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');
    const letterHtml = renderCoverLetterTemplate(pilotData, coverLetter, 'faa-major', 'Letter', 'en');

    expect(a4Html).toContain('size: A4;');
    expect(letterHtml).toContain('size: letter;');

    const printableA4 = buildPrintableHtml(a4Html, 'A4');
    const printableLetter = buildPrintableHtml(letterHtml, 'Letter');

    expect(printableA4.match(/@page\s*\{/gi)?.length).toBe(1);
    expect(printableLetter.match(/@page\s*\{/gi)?.length).toBe(1);
    expect(printableA4).toContain('print-color-adjust: exact');
  });

  it('applies template-specific typography, alignment, and contact separators', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);

    const easa = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');
    const faa = renderCoverLetterTemplate(pilotData, coverLetter, 'faa-major', 'Letter', 'en');
    const cadet = renderCoverLetterTemplate(pilotData, coverLetter, 'cadet-frozen-atpl', 'A4', 'en');

    expect(easa).toContain('font-family: Arial, Helvetica, sans-serif;');
    expect(easa).toContain('text-align: left;');
    expect(easa).toContain('#0f294a');

    expect(faa).toContain('font-family: Calibri, Arial, Helvetica, sans-serif;');
    expect(faa).toContain('text-align: center;');
    expect(faa).toContain('  |  ');

    expect(cadet).toContain(' · ');
    expect(cadet).toContain('#1e3a5f');
  });

  it('escapes HTML special characters in all user-supplied fields to prevent XSS', () => {
    const pilotData = structuredClone(PILOT_PRESETS[0].data.en);
    pilotData.personal.fullName = 'CAPT <script>alert(1)</script> & "TEST"';

    const coverLetter = getDefaultCoverLetter('en', pilotData);
    coverLetter.recipientName = 'HR <img src=x onerror=alert(1)>';
    coverLetter.companyName = 'Airlines & Co "Global"';
    coverLetter.subject = "Subject <script> & 'quote'";
    coverLetter.body = 'Paragraph 1 <script>evil()</script>\n\nParagraph 2 & more';
    coverLetter.signature = 'Signed <b>Pilot</b>';

    const html = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img ');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;TEST&quot;');
    expect(html).toContain('HR &lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('Airlines &amp; Co &quot;Global&quot;');
    expect(html).toContain('Subject &lt;script&gt; &amp; &#39;quote&#39;');
    expect(html).toContain('Signed &lt;b&gt;Pilot&lt;/b&gt;');
  });

  it('splits multi-paragraph body text cleanly and omits empty optional fields without undefined', () => {
    const pilotData = structuredClone(PILOT_PRESETS[1].data.en);
    pilotData.personal.rightToWork = '';
    pilotData.personal.availability = '';
    pilotData.personal.linkedin = '';

    const coverLetter = getDefaultCoverLetter('en', pilotData);
    coverLetter.recipientName = '';
    coverLetter.companyName = '';
    coverLetter.roleTitle = '';
    coverLetter.location = '';
    coverLetter.date = '';
    coverLetter.subject = '';
    coverLetter.body = 'First paragraph line 1\nFirst paragraph line 2\n\nSecond paragraph content';

    const html = renderCoverLetterTemplate(pilotData, coverLetter, 'cadet-frozen-atpl', 'A4', 'en');

    expect(html).not.toContain('undefined');
    expect(html).not.toContain('<section class="letter-meta">');
    expect(html).not.toContain('<section class="letter-subject">');
    expect(html).toContain('<p>First paragraph line 1<br />First paragraph line 2</p>');
    expect(html).toContain('<p>Second paragraph content</p>');
  });
});
