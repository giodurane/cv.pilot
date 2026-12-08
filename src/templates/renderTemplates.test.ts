import { describe, expect, it } from 'vitest';
import { PILOT_PRESETS, TEMPLATES } from '../data/presets';
import { analyzeHtmlForAts } from '../utils/atsAnalyzer';
import {
  getAviationSnippets,
  renderPilotTemplate,
  syncKnownFieldsFromHtml,
} from './renderTemplates';

describe('renderPilotTemplate', () => {
  it('renders ATS-100 valid HTML for every template, preset, and language combination', () => {
    for (const preset of PILOT_PRESETS) {
      for (const tpl of TEMPLATES) {
        for (const lang of ['en', 'es'] as const) {
          const html = renderPilotTemplate(tpl.id, preset.data[lang], tpl.defaultPageFormat, lang);
          const report = analyzeHtmlForAts(html, lang);

          expect(html).toContain(`<html lang="${lang}">`);
          expect(html).toContain(preset.data[lang].personal.fullName);
          expect(report.score).toBe(100);
          expect(report.errorCount).toBe(0);
        }
      }
    }
    expect(PILOT_PRESETS.map((p) => p.id)).toEqual(
      expect.arrayContaining(['flight-instructor-tri', 'corporate-bizjet-captain'])
    );
  });

  it('uses generic training center names in presets without referencing specific flight schools', () => {
    const brandedSchools = /FTEJerez|Flight Training Europe|BAA Training|European Flyers|Embry-Riddle|Politécnica/i;
    for (const preset of PILOT_PRESETS) {
      for (const lang of ['en', 'es'] as const) {
        const serialized = JSON.stringify(preset.data[lang].education);
        expect(serialized).not.toMatch(brandedSchools);
      }
    }
  });

  it('sets the @page size rule to A4', () => {
    const data = PILOT_PRESETS[0].data.en;
    const a4 = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');

    expect(a4).toContain('size: A4;');
    expect(TEMPLATES[0].id).toBe('cadet-frozen-atpl');
  });

  it('escapes HTML special characters in user input to prevent broken markup or XSS', () => {
    const data = structuredClone(PILOT_PRESETS[0].data.en);
    data.personal.fullName = 'CAPT <SCRIPT> & "TEST"';
    const html = renderPilotTemplate('easa-classic', data, 'A4', 'en');

    expect(html).toContain('CAPT &lt;SCRIPT&gt; &amp; "TEST"');
    expect(html).not.toContain('<SCRIPT>');
  });

  it('localizes section headings cleanly between English and Spanish across EASA templates', () => {
    const dataEn = PILOT_PRESETS[0].data.en;
    const dataEs = PILOT_PRESETS[0].data.es;

    expect(renderPilotTemplate('easa-classic', dataEn, 'A4', 'en')).toContain('Professional Profile');
    expect(renderPilotTemplate('easa-classic', dataEs, 'A4', 'es')).toContain('Perfil Profesional');

    expect(renderPilotTemplate('cadet-frozen-atpl', dataEn, 'A4', 'en')).toContain('Pilot Profile &amp; Objective');
    expect(renderPilotTemplate('cadet-frozen-atpl', dataEs, 'A4', 'es')).toContain('Objetivo y Perfil de Piloto');
  });

  it('renders FI hours, Medical Class 1 expiry/restrictions, and up to 3 ICAO languages', () => {
    const data = structuredClone(PILOT_PRESETS[0].data.en);
    data.flightHours.fi = '1,300';
    data.licenses.medicalExpiry = '10/2028';
    data.licenses.medicalRestrictions = 'VDL, TML';
    data.licenses.icaoLanguages = [
      { id: '1', language: 'English', level: 6, expiry: '' },
      { id: '2', language: 'Spanish', level: 6, expiry: '' },
      { id: '3', language: 'French', level: 4, expiry: '05/2028' },
    ];

    const html = renderPilotTemplate('easa-classic', data, 'A4', 'en');
    expect(html).toContain('<th scope="col">FI (Instructor)</th>');
    expect(html).toContain('1,300 h');
    expect(html).toContain('EASA Class 1 — Valid until 10/2028 — Restrictions: VDL, TML');
    expect(html).toContain('English — Level 6 (Permanent)');
    expect(html).toContain('French — Level 4 (Exp: 05/2028)');
  });

  it('omits empty hours columns and empty optional sections cleanly', () => {
    const data = structuredClone(PILOT_PRESETS[0].data.en);
    data.summary = '';
    data.experience = [];
    data.education = [];
    data.certifications = [];
    data.flightHours.picus = '0';

    const html = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');
    expect(html).not.toContain('Pilot Profile &amp; Objective');
    expect(html).not.toContain('Flight Training (ATO / MCC / UPRT)');
    expect(html).not.toContain('PICUS');
    expect(html).toContain('<th scope="col">Total Time (TT)</th>');
  });

  it('renders non-aviation roles in a separate Other Professional Experience section in EN and ES', () => {
    const dataEn = structuredClone(PILOT_PRESETS[0].data.en);
    dataEn.experience.push({
      id: 'exp-non-av',
      category: 'non-aviation',
      operator: 'Global Logistics Corp',
      role: 'Operations Team Lead',
      aircraft: '',
      location: 'Madrid, Spain',
      startDate: '01/2017',
      endDate: '02/2020',
      highlights: ['Led a 12-person operations team under strict SLA deadlines.'],
    });

    const htmlEn = renderPilotTemplate('easa-classic', dataEn, 'A4', 'en');
    expect(htmlEn).toContain('<h2>Flight &amp; Airline Experience</h2>');
    expect(htmlEn).toContain('<h2>Other Professional Experience</h2>');
    expect(htmlEn).toContain('Operations Team Lead');
    expect(htmlEn).toContain('Global Logistics Corp | Madrid, Spain | 01/2017 – 02/2020');
    expect(analyzeHtmlForAts(htmlEn, 'en').score).toBe(100);

    const htmlEs = renderPilotTemplate('easa-classic', dataEn, 'A4', 'es');
    expect(htmlEs).toContain('<h2>Otra Experiencia Profesional</h2>');
    expect(analyzeHtmlForAts(htmlEs, 'es').score).toBe(100);
  });

  it('supports custom section ordering, hiding sections, and compact/spacious density modes', () => {
    const data = PILOT_PRESETS[0].data.en;
    const html = renderPilotTemplate('easa-classic', data, 'A4', 'en', {
      density: 'compact',
      sectionOrder: [
        'hours',
        'licenses',
        'experience',
        'education',
        'certifications',
        'summary',
        'otherExperience',
      ],
      hiddenSections: ['summary', 'certifications'],
    });

    expect(html).not.toContain('<h2>Professional Profile</h2>');
    expect(html).not.toContain('<h2>Additional Certifications</h2>');

    const hoursIdx = html.indexOf('<h2>Flight Time Summary</h2>');
    const licensesIdx = html.indexOf('<h2>Licenses, Ratings &amp; Medical Certificate</h2>');
    expect(hoursIdx).toBeGreaterThan(-1);
    expect(hoursIdx).toBeLessThan(licensesIdx);

    // Compact density tightens margins and font size compared to spacious
    const spaciousHtml = renderPilotTemplate('easa-classic', data, 'A4', 'en', {
      density: 'spacious',
      sectionOrder: ['summary', 'licenses', 'hours', 'experience', 'otherExperience', 'education', 'certifications'],
      hiddenSections: [],
    });
    expect(html).toContain('margin: 9.5mm 12mm;');
    expect(spaciousHtml).toContain('margin: 15mm 17mm;');
  });

  it('renders candidate photo when provided and respects showPhoto toggle', () => {
    const samplePhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';
    const data = structuredClone(PILOT_PRESETS[0].data.en);
    data.personal.photo = samplePhoto;
    data.personal.showPhoto = true;

    const htmlWithPhoto = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');
    expect(htmlWithPhoto).toContain('<img class="cv-photo"');
    expect(htmlWithPhoto).toContain(samplePhoto);

    data.personal.showPhoto = false;
    const htmlHidden = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');
    expect(htmlHidden).not.toContain('class="cv-photo"');

    data.personal.photo = 'data:image/svg+xml;base64,PHN2Zz4=';
    data.personal.showPhoto = true;
    const htmlSvgBlocked = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');
    expect(htmlSvgBlocked).not.toContain('class="cv-photo"');
  });
});

describe('syncKnownFieldsFromHtml', () => {
  it('syncs edited data-field values back into PilotCVData and returns null when unchanged', () => {
    const base = PILOT_PRESETS[0].data.en;
    const html = renderPilotTemplate('easa-classic', base, 'A4', 'en');

    expect(syncKnownFieldsFromHtml(html, base)).toBeNull();

    const editedHtml = html
      .replaceAll(base.personal.fullName, 'CAPT. NEW NAME')
      .replace(base.licenses.endorsements, 'IR(A) ME, PBN');

    const synced = syncKnownFieldsFromHtml(editedHtml, base);
    expect(synced).not.toBeNull();
    expect(synced?.personal.fullName).toBe('CAPT. NEW NAME');
    expect(synced?.licenses.endorsements).toBe('IR(A) ME, PBN');
  });
});

describe('getAviationSnippets', () => {
  it('returns localized ATS-safe aviation HTML blocks for EN and ES', () => {
    const enSnippets = getAviationSnippets('en');
    const esSnippets = getAviationSnippets('es');

    expect(enSnippets.length).toBe(4);
    expect(esSnippets.length).toBe(4);
    expect(enSnippets[0].label).toContain('Hours');
    expect(esSnippets[0].label).toContain('Horas');
  });
});
