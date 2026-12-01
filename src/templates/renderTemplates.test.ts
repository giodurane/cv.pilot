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

  it('sets the @page size rule according to A4 or Letter page format', () => {
    const data = PILOT_PRESETS[0].data.en;
    const a4 = renderPilotTemplate('easa-classic', data, 'A4', 'en');
    const letter = renderPilotTemplate('easa-classic', data, 'Letter', 'en');

    expect(a4).toContain('size: A4;');
    expect(letter).toContain('size: letter;');
  });

  it('escapes HTML special characters in user input to prevent broken markup or XSS', () => {
    const data = structuredClone(PILOT_PRESETS[0].data.en);
    data.personal.fullName = 'CAPT <SCRIPT> & "TEST"';
    const html = renderPilotTemplate('easa-classic', data, 'A4', 'en');

    expect(html).toContain('CAPT &lt;SCRIPT&gt; &amp; &quot;TEST&quot;');
    expect(html).not.toContain('<SCRIPT>');
  });

  it('localizes section headings cleanly between English and Spanish across all templates', () => {
    const dataEn = PILOT_PRESETS[0].data.en;
    const dataEs = PILOT_PRESETS[0].data.es;

    expect(renderPilotTemplate('easa-classic', dataEn, 'A4', 'en')).toContain('Professional Profile');
    expect(renderPilotTemplate('easa-classic', dataEs, 'A4', 'es')).toContain('Perfil Profesional');

    expect(renderPilotTemplate('faa-major', dataEn, 'Letter', 'en')).toContain('Executive Flight Summary');
    expect(renderPilotTemplate('faa-major', dataEs, 'Letter', 'es')).toContain('Resumen Ejecutivo de Vuelo');

    expect(renderPilotTemplate('cadet-frozen-atpl', dataEn, 'A4', 'en')).toContain('Pilot Profile &amp; Objective');
    expect(renderPilotTemplate('cadet-frozen-atpl', dataEs, 'A4', 'es')).toContain('Objetivo y Perfil de Piloto');
  });

  it('omits empty hours columns and empty optional sections cleanly', () => {
    const data = structuredClone(PILOT_PRESETS[1].data.en);
    data.summary = '';
    data.experience = [];
    data.education = [];
    data.certifications = [];
    data.languages = '';

    const html = renderPilotTemplate('cadet-frozen-atpl', data, 'A4', 'en');
    expect(html).not.toContain('Pilot Profile &amp; Objective');
    expect(html).not.toContain('Flight Training (ATO / MCC / UPRT)');
    expect(html).not.toContain('PICUS');
    expect(html).toContain('<th scope="col">Total Time (TT)</th>');
  });
});

describe('syncKnownFieldsFromHtml', () => {
  it('syncs edited data-field values back into PilotCVData and returns null when unchanged', () => {
    const base = PILOT_PRESETS[0].data.en;
    const html = renderPilotTemplate('easa-classic', base, 'A4', 'en');

    expect(syncKnownFieldsFromHtml(html, base)).toBeNull();

    const editedHtml = html
      .replaceAll(base.personal.fullName, 'CAPT. NEW NAME')
      .replace(base.languages, 'English (ICAO 6)');

    const synced = syncKnownFieldsFromHtml(editedHtml, base);
    expect(synced).not.toBeNull();
    expect(synced?.personal.fullName).toBe('CAPT. NEW NAME');
    expect(synced?.languages).toBe('English (ICAO 6)');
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
