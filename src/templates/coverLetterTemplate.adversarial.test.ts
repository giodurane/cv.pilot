import { describe, expect, it } from 'vitest';
import { getDefaultCoverLetter } from '../data/coverLetterPresets';
import { PILOT_PRESETS } from '../data/presets';
import type { TemplateId } from '../types/pilot';
import { renderCoverLetterTemplate } from './coverLetterTemplate';

describe('coverLetterTemplate — adversarial hardening', () => {
  it('falls back safely when templateId is a prototype property like "toString"', () => {
    const pilotData = PILOT_PRESETS[0].data.en;
    const coverLetter = getDefaultCoverLetter('en', pilotData);

    const html = renderCoverLetterTemplate(
      pilotData,
      coverLetter,
      'toString' as unknown as TemplateId,
      'A4',
      'en'
    );

    expect(html).not.toContain('margin: undefined;');
    expect(html).not.toContain('font-family: undefined;');
  });

  it('escapes HTML/CSS injection across all cover letter and pilot fields', () => {
    const pilotData = structuredClone(PILOT_PRESETS[0].data.en);
    pilotData.personal.rankTitle = '</style><script>alert(1)</script>';
    pilotData.licenses.licenseType = '<img src=x onerror=alert(1)>';

    const coverLetter = getDefaultCoverLetter('en', pilotData);
    coverLetter.roleTitle = 'Captain <svg onload=alert(1)>';
    coverLetter.closing = 'Regards "</div><script>evil()</script>"';

    const html = renderCoverLetterTemplate(pilotData, coverLetter, 'easa-classic', 'A4', 'en');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<svg onload');
    expect(html).not.toContain('<img src=x');
  });

  it('handles empty fields, RTL unicode, and large body without throwing', () => {
    const pilotData = structuredClone(PILOT_PRESETS[0].data.en);
    pilotData.personal.fullName = '';
    const coverLetter = getDefaultCoverLetter('en', pilotData);
    coverLetter.salutation = 'مرحبا فريق التوظيف،';
    coverLetter.body = Array.from({ length: 100 }, (_, i) => `Paragraph ${i} line 1\nline 2`).join('\n\n');

    const html = renderCoverLetterTemplate(pilotData, coverLetter, 'cadet-frozen-atpl', 'A4', 'en');
    expect(html).toContain('<h1>Cover Letter</h1>');
    expect(html).toContain('مرحبا فريق التوظيف،');
    expect(html).toContain('Paragraph 99 line 1<br />line 2');
  });
});
