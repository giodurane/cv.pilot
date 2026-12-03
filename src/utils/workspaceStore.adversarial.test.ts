import { beforeEach, describe, expect, it } from 'vitest';
import { PILOT_PRESETS } from '../data/presets';
import {
  WORKSPACE_V3_KEY,
  WORKSPACE_V4_KEY,
  createProfile,
  deleteProfile,
  exportWorkspaceBackupJson,
  importWorkspaceBackupJson,
  loadWorkspaceStore,
} from './workspaceStore';

describe('workspaceStore — adversarial hardening', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('does not pollute Object.prototype or retain __proto__ keys when importing malicious payloads', () => {
    const store = loadWorkspaceStore('en');
    const base = store.profiles[0];
    const maliciousJson = `{
      "app": "cv.pilot",
      "schemaVersion": 1,
      "__proto__": { "polluted": true },
      "profiles": [{
        "id": "p-proto",
        "name": "Proto Test",
        "templateId": "easa-classic",
        "pageFormat": "A4",
        "htmlCode": "<h1>Test</h1>",
        "pilotData": ${JSON.stringify(base.pilotData)}
      }]
    }`;

    const res = importWorkspaceBackupJson(maliciousJson, store, 'merge');
    expect(res.ok).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects partial pilotData with non-string personal fields or null array items', () => {
    const store = loadWorkspaceStore('en');
    const base = structuredClone(store.profiles[0]) as unknown as Record<string, unknown>;
    const pilotData = base.pilotData as Record<string, unknown>;
    (pilotData.personal as Record<string, unknown>).rankTitle = 12345;
    pilotData.experience = [null];

    const res = importWorkspaceBackupJson(
      JSON.stringify({ app: 'cv.pilot', schemaVersion: 1, profiles: [base] }),
      store,
      'merge'
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBe('invalid_schema');
    }
  });

  it('migrates v3 workspace when personal.location is null and respects defaultLang', () => {
    const v3 = {
      pilotData: {
        personal: { fullName: 'Legacy Pilot', location: null },
        licenses: { typeRatings: [] },
        flightHours: { breakdown: [] },
        summary: 'Summary',
        experience: [],
        education: [],
        certifications: [],
        languages: 'Spanish',
      },
      templateId: 'easa-classic',
      pageFormat: 'A4',
      htmlCode: '<html><body>Legacy</body></html>',
    };
    localStorage.setItem(WORKSPACE_V3_KEY, JSON.stringify(v3));

    const migrated = loadWorkspaceStore('es');
    expect(migrated.lang).toBe('es');
    expect(migrated.profiles[0].name).toBe('Legacy Pilot');
    expect(migrated.profiles[0].pilotData.personal.location).toBe('');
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

  it('handles huge profile names, unicode/RTL names, whitespace-only IDs, and empty merge store', () => {
    const store = loadWorkspaceStore('en');
    const rtlName = 'طارق المنصور ✈️ ' + 'A'.repeat(500);
    const updated = createProfile(store, rtlName);
    expect(updated.profiles[1].name).toBe(rtlName);

    const res = importWorkspaceBackupJson(
      JSON.stringify({
        app: 'cv.pilot',
        schemaVersion: 1,
        profiles: [{ ...store.profiles[0], id: '   ', name: 'Valid' }],
      }),
      store
    );
    expect(res).toEqual({ ok: false, error: 'invalid_schema' });

    const emptyCurrentStore = { ...store, profiles: [], activeProfileId: '' };
    const mergeEmptyRes = importWorkspaceBackupJson(
      JSON.stringify({
        app: 'cv.pilot',
        schemaVersion: 1,
        profiles: [store.profiles[0]],
      }),
      emptyCurrentStore,
      'merge'
    );
    expect(mergeEmptyRes.ok).toBe(true);
    if (mergeEmptyRes.ok) {
      expect(mergeEmptyRes.store.activeProfileId).toBe(store.profiles[0].id);
    }

    // deleteProfile never deletes the last profile even if called repeatedly
    expect(deleteProfile(store, store.profiles[0].id)).toBe(store);
    // exportWorkspaceBackupJson with unknown profileId falls back to workspace mode
    const exported = JSON.parse(exportWorkspaceBackupJson(store, 'unknown-id'));
    expect(exported.mode).toBe('workspace');
    expect(PILOT_PRESETS.length).toBeGreaterThan(0);
  });
});
