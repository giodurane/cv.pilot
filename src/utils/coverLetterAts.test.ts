import { describe, expect, it } from 'vitest';
import { getDefaultCoverLetter } from '../data/coverLetterPresets';
import { PILOT_PRESETS } from '../data/presets';
import { renderCoverLetterTemplate } from '../templates/coverLetterTemplate';
import { analyzeCoverLetterForAts } from './coverLetterAts';

describe('analyzeCoverLetterForAts', () => {
  it('scores 100/100 (excellent) on clean default cover letters in EN and ES', () => {
    for (const lang of ['en', 'es'] as const) {
      const pilotData = PILOT_PRESETS[0].data[lang];
      const coverLetter = getDefaultCoverLetter(lang, pilotData);
      const html = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', lang);
      const report = analyzeCoverLetterForAts(html, pilotData, coverLetter.targetKeywords, lang);

      expect(report.score).toBe(100);
      expect(report.grade).toBe('excellent');
      expect(report.gradeLabel).toBe(lang === 'en' ? 'Excellent · ATS Ready' : 'Excelente · Listo para ATS');
      expect(report.errorCount).toBe(0);
      expect(report.warningCount).toBe(0);
      expect(report.missingKeywords).toEqual([]);
      expect(report.detectedKeywords.length).toBeGreaterThan(0);
    }
  });

  it('flags media elements, nested tables, multiple tables, and risky CSS layouts', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);
    const cleanHtml = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');

    const mediaHtml = cleanHtml.replace('<main>', '<main><img src="avatar.jpg" alt="photo" /><svg></svg>');
    const mediaReport = analyzeCoverLetterForAts(mediaHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(mediaReport.checks.find((c) => c.id === 'no-media')?.status).toBe('error');

    const nestedTableHtml = cleanHtml.replace(
      '<main>',
      '<main><table><tr><td colspan="2"><table><tr><td>x</td></tr></table></td></tr></table>'
    );
    const nestedTableReport = analyzeCoverLetterForAts(nestedTableHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(nestedTableReport.checks.find((c) => c.id === 'tables')?.status).toBe('error');

    const multiTableHtml = cleanHtml.replace(
      '<main>',
      '<main><table><tr><td>A</td></tr></table><table><tr><td>B</td></tr></table>'
    );
    const multiTableReport = analyzeCoverLetterForAts(multiTableHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(multiTableReport.checks.find((c) => c.id === 'tables')?.status).toBe('warning');

    const gridHtml = cleanHtml.replace('main { max-width: 100%; }', 'main { display: grid; float: left; }');
    const gridReport = analyzeCoverLetterForAts(gridHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(gridReport.checks.find((c) => c.id === 'layout-columns')?.status).toBe('error');

    const flexHtml = cleanHtml.replace('main { max-width: 100%; }', 'main { display: flex; }');
    const flexReport = analyzeCoverLetterForAts(flexHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(flexReport.checks.find((c) => c.id === 'layout-columns')?.status).toBe('warning');
  });

  it('detects non-standard fonts, CSS/DOM traps (<header>/<footer>/::before), and emojis', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);
    const cleanHtml = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');

    const fontHtml = cleanHtml.replace('Arial, Helvetica, sans-serif', 'Papyrus, fantasy');
    const fontReport = analyzeCoverLetterForAts(fontHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(fontReport.checks.find((c) => c.id === 'fonts')?.status).toBe('warning');

    const trapHtml = cleanHtml
      .replace('<div class="letter-top">', '<header class="letter-top">')
      .replace('</style>', '.salutation::before { content: "• "; }\n</style>');
    const trapReport = analyzeCoverLetterForAts(trapHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(trapReport.checks.find((c) => c.id === 'css-traps')?.status).toBe('warning');

    const emojiHtml = cleanHtml.replace('Dear Flight Crew Recruitment Team,', '✈️ Dear Flight Crew Recruitment Team,');
    const emojiReport = analyzeCoverLetterForAts(emojiHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(emojiReport.checks.find((c) => c.id === 'special-chars')?.status).toBe('warning');
  });

  it('validates headings (allowing 1 <h1> and 0+ <h2>), contact info, and letter structure', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);
    const cleanHtml = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');

    const noH1Html = cleanHtml.replace(/<h1>.*?<\/h1>/s, '<p>Name Only</p>');
    const noH1Report = analyzeCoverLetterForAts(noH1Html, pilotData, coverLetter.targetKeywords, 'en');
    expect(noH1Report.checks.find((c) => c.id === 'headings')?.status).toBe('error');

    const twoH1Html = cleanHtml.replace('</h1>', '</h1><h1>Duplicate</h1>');
    const twoH1Report = analyzeCoverLetterForAts(twoH1Html, pilotData, coverLetter.targetKeywords, 'en');
    expect(twoH1Report.checks.find((c) => c.id === 'headings')?.status).toBe('warning');

    const noContactHtml = cleanHtml
      .replace(pilotData.personal.email, 'invalid-email')
      .replace(pilotData.personal.phone, 'n/a');
    const noContactReport = analyzeCoverLetterForAts(noContactHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(noContactReport.checks.find((c) => c.id === 'contact')?.status).toBe('error');

    const noSignOffHtml = cleanHtml
      .replace('<p class="salutation">Dear Flight Crew Recruitment Team,</p>', '')
      .replace('<p class="sign-off">Sincerely,</p>', '');
    const noSignOffReport = analyzeCoverLetterForAts(noSignOffHtml, pilotData, coverLetter.targetKeywords, 'en');
    expect(noSignOffReport.checks.find((c) => c.id === 'letter-structure')?.status).toBe('warning');
  });

  it('performs boundary-aware keyword matching across comma/semicolon/newline lists', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const html = `<!DOCTYPE html><html lang="en"><head><style>body{font-family:Arial;}</style></head><body><main>
      <h1>${pilotData.personal.fullName}</h1>
      <p>${pilotData.personal.email} | ${pilotData.personal.phone}</p>
      <p class="salutation">Dear Recruitment Team,</p>
      <p>This topic discusses my EASA ATPL(A) license, A320 type rating, and Part-ORO CRM compliance across commercial airline operations with extensive simulator checks and instrument proficiency.</p>
      <p>${'Safety and standard operating procedures remain my highest operational priority during every sector. '.repeat(12)}</p>
      <p class="sign-off">Sincerely,</p>
      <p class="signature-name">${pilotData.personal.fullName}</p>
    </main></body></html>`;

    const report = analyzeCoverLetterForAts(
      html,
      pilotData,
      'ATPL(A); A320\nPart-ORO, CRM, PIC, B787',
      'en'
    );

    expect(report.detectedKeywords).toEqual(['ATPL(A)', 'A320', 'Part-ORO', 'CRM']);
    // "PIC" must NOT falsely match "topic"
    expect(report.missingKeywords).toEqual(['PIC', 'B787']);
    expect(report.checks.find((c) => c.id === 'target-keywords')?.status).toBe('warning');

    const emptyKeywordsReport = analyzeCoverLetterForAts(html, pilotData, '   ', 'en');
    expect(emptyKeywordsReport.detectedKeywords).toEqual([]);
    expect(emptyKeywordsReport.missingKeywords).toEqual([]);
    expect(emptyKeywordsReport.checks.find((c) => c.id === 'target-keywords')?.status).toBe('pass');
  });

  it('enforces word count bounds (140-480), pilot identity consistency, and EN/ES grade classification', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const shortHtml = `<!DOCTYPE html><html lang="en"><head><style>body{font-family:Arial;}</style></head><body><main>
      <h1>${pilotData.personal.fullName}</h1>
      <p>${pilotData.personal.email} | ${pilotData.personal.phone}</p>
      <p class="salutation">Dear Team,</p>
      <p>Short aviation letter.</p>
      <p class="sign-off">Sincerely,</p>
      <p class="signature-name">${pilotData.personal.fullName}</p>
    </main></body></html>`;

    const shortReport = analyzeCoverLetterForAts(shortHtml, pilotData, '', 'en');
    expect(shortReport.wordCount).toBeLessThan(140);
    expect(shortReport.checks.find((c) => c.id === 'length')?.status).toBe('warning');
    expect(shortReport.grade).toBe('good');

    const longBody = Array.from({ length: 500 }, () => 'safety').join(' ');
    const longHtml = shortHtml.replace('Short aviation letter.', longBody);
    const longReport = analyzeCoverLetterForAts(longHtml, pilotData, '', 'es');
    expect(longReport.wordCount).toBeGreaterThan(480);
    expect(longReport.checks.find((c) => c.id === 'length')?.status).toBe('warning');
    expect(longReport.gradeLabel).toBe('Muy bueno · Mejoras menores');

    const mismatchPilot = structuredClone(pilotData);
    mismatchPilot.personal.fullName = 'Different Captain Name';
    const mismatchReport = analyzeCoverLetterForAts(shortHtml, mismatchPilot, '', 'en');
    expect(mismatchReport.checks.find((c) => c.id === 'pilot-identity')?.status).toBe('warning');

    // Critical grade check (multiple errors)
    const criticalHtml = '<html><body><img src="x.png" /><table><tr><td colspan="2">bad</td></tr></table></body></html>';
    const criticalEn = analyzeCoverLetterForAts(criticalHtml, pilotData, 'A320, CRM, TEM', 'en');
    const criticalEs = analyzeCoverLetterForAts(criticalHtml, pilotData, 'A320, CRM, TEM', 'es');
    expect(criticalEn.grade).toBe('critical');
    expect(criticalEn.gradeLabel).toBe('High ATS Rejection Risk');
    expect(criticalEs.grade).toBe('critical');
    expect(criticalEs.gradeLabel).toBe('Riesgo alto de rechazo ATS');
  });
});
