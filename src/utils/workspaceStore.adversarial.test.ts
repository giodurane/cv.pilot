import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_EASA_AUTHORITY } from '../data/easaAuthorities';
import { PILOT_PRESETS } from '../data/presets';
import {
  MAX_PROFILE_IMPORT_BYTES,
  WORKSPACE_V3_KEY,
  WORKSPACE_V4_KEY,
  createProfile,
  deleteProfile,
  exportProfileToJson,
  importProfileFromJson,
  loadWorkspaceStore,
} from './workspaceStore';

describe('workspaceStore — adversarial hardening', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates v3 workspace when personal.location is null and normalizes legacy fields', () => {
    const v3 = {
      pilotData: {
        personal: { fullName: 'Legacy Pilot', location: null },
        licenses: {
          authority: 'EASA (Spain AESA)',
          medicalClass: 'EASA Class 1',
          icaoEnglish: 'ICAO Level 5',
          typeRatings: [],
        },
        flightHours: { breakdown: [] },
        summary: 'Summary',
        experience: [],
        education: [],
        certifications: [],
        languages: 'Spanish',
      },
      templateId: 'faa-major',
      pageFormat: 'Letter',
      htmlCode: '<html><body>Legacy</body></html>',
    };
    localStorage.setItem(WORKSPACE_V3_KEY, JSON.stringify(v3));

    const migrated = loadWorkspaceStore('es');
    expect(migrated.lang).toBe('es');
    expect(migrated.profiles[0].name).toBe('Legacy Pilot');
    expect(migrated.profiles[0].templateId).toBe('cadet-frozen-atpl');
    expect(migrated.profiles[0].pageFormat).toBe('A4');
    expect(migrated.profiles[0].pilotData.personal.location).toBe('');
    expect(migrated.profiles[0].pilotData.licenses.authority).toBe(DEFAULT_EASA_AUTHORITY);
    expect(migrated.profiles[0].pilotData.licenses.icaoLanguages[0].level).toBe(5);
    expect(migrated.profiles[0].pilotData.flightHours.fi).toBe('');
  });

  it('deduplicates duplicate profile IDs in corrupted v4 localStorage', () => {
    const initial = loadWorkspaceStore('en');
    const p1 = initial.profiles[0];
    const p2 = { ...structuredClone(p1), name: 'Duplicate ID Profile' };
    localStorage.setItem(
      WORKSPACE_V4_KEY,
      JSON.stringify({
        schemaVersion: 4,
        lang: 'en',
        activeProfileId: p1.id,
        profiles: [p1, p2],
      })
    );

    const loaded = loadWorkspaceStore('en');
    const ids = loaded.profiles.map((p) => p.id);
    expect(new Set(ids).size).toBe(loaded.profiles.length);
  });

  it('strips unexpected properties and sanitizes XSS in imported JSON profiles', () => {
    const store = loadWorkspaceStore('en');
    const exported = JSON.parse(exportProfileToJson(store.profiles[0]));
    exported.profile.unexpectedTopLevel = 'evil';
    exported.profile.pilotData.unexpectedNested = { exploit: true };
    exported.profile.pilotData.personal.injectedField = 'bad';
    exported.profile.pilotData.licenses.injectedLicense = 'bad';
    exported.profile.pilotData.flightHours.injectedHours = '9999';
    exported.profile.htmlCode = '<!DOCTYPE html><html><body><h1>Safe</h1><script>alert(1)</script></body></html>';
    exported.profile.coverLetterHtml = '<p onclick="evil()">Cover</p><iframe src="https://evil.example"></iframe>';

    const res = importProfileFromJson(JSON.stringify(exported), 'en');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect('unexpectedTopLevel' in res.profile).toBe(false);
    expect('unexpectedNested' in res.profile.pilotData).toBe(false);
    expect('injectedField' in res.profile.pilotData.personal).toBe(false);
    expect('injectedLicense' in res.profile.pilotData.licenses).toBe(false);
    expect('injectedHours' in res.profile.pilotData.flightHours).toBe(false);
    expect(res.profile.htmlCode).not.toContain('<script');
    expect(res.profile.coverLetterHtml).not.toContain('onclick');
    expect(res.profile.coverLetterHtml).not.toContain('<iframe');
  });

  it('rejects empty, malformed, oversized, or schema-incompatible JSON imports', () => {
    expect(importProfileFromJson('', 'en').ok).toBe(false);
    expect(importProfileFromJson('{not-json', 'es').ok).toBe(false);
    expect(importProfileFromJson('{"schemaVersion":99,"profile":{}}', 'en').ok).toBe(false);
    expect(importProfileFromJson('{"id":"x","name":"y"}', 'en').ok).toBe(false);
    expect(importProfileFromJson('a'.repeat(MAX_PROFILE_IMPORT_BYTES + 1), 'en').ok).toBe(false);
  });

  it('handles huge profile names, unicode/RTL names, and never deletes the last profile', () => {
    const store = loadWorkspaceStore('en');
    const rtlName = 'طارق المنصور ✈️ ' + 'A'.repeat(500);
    const updated = createProfile(store, rtlName);
    expect(updated.profiles[1].name).toBe(rtlName);

    expect(deleteProfile(store, store.profiles[0].id)).toBe(store);
    expect(PILOT_PRESETS.length).toBeGreaterThan(0);
  });
});
