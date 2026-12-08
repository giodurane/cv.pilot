import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_EASA_AUTHORITY } from '../data/easaAuthorities';
import { PILOT_PRESETS } from '../data/presets';
import {
  WORKSPACE_V3_KEY,
  WORKSPACE_V4_KEY,
  createProfile,
  deleteProfile,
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

  it('handles huge profile names, unicode/RTL names, and never deletes the last profile', () => {
    const store = loadWorkspaceStore('en');
    const rtlName = 'طارق المنصور ✈️ ' + 'A'.repeat(500);
    const updated = createProfile(store, rtlName);
    expect(updated.profiles[1].name).toBe(rtlName);

    expect(deleteProfile(store, store.profiles[0].id)).toBe(store);
    expect(PILOT_PRESETS.length).toBeGreaterThan(0);
  });
});
