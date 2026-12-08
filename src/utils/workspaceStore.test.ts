import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PILOT_PRESETS } from '../data/presets';
import { renderPilotTemplate } from '../templates/renderTemplates';
import type { WorkspaceStore } from '../types/pilot';
import {
  WORKSPACE_V3_KEY,
  WORKSPACE_V4_KEY,
  createProfile,
  deleteProfile,
  duplicateProfile,
  exportProfileToJson,
  importProfileFromJson,
  loadWorkspaceStore,
  renameProfile,
  sanitizePhotoDataUrl,
  saveWorkspaceStore,
  switchProfile,
  upsertImportedProfile,
} from './workspaceStore';

describe('workspaceStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('loadWorkspaceStore & saveWorkspaceStore', () => {
    it('initializes a default v4 store in English when localStorage is empty', () => {
      const store = loadWorkspaceStore();
      const preset = PILOT_PRESETS[0];

      expect(store.schemaVersion).toBe(4);
      expect(store.lang).toBe('en');
      expect(store.profiles).toHaveLength(1);
      expect(store.activeProfileId).toBe(store.profiles[0].id);

      const profile = store.profiles[0];
      expect(profile.templateId).toBe('cadet-frozen-atpl');
      expect(profile.pageFormat).toBe('A4');
      expect(profile.activePresetId).toBe(preset.id);
      expect(profile.isCustomHtml).toBe(false);
      expect(profile.coverLetterHtml).toBe('');
      expect(profile.isCustomCoverLetterHtml).toBe(false);
      expect(profile.coverLetter.signature).toBe(preset.data.en.personal.fullName);
      expect(profile.htmlCode).toBe(
        renderPilotTemplate(
          preset.recommendedTemplate,
          preset.data.en,
          preset.recommendedFormat,
          'en',
          profile.layoutOptions
        )
      );
    });

    it('respects defaultLang when initializing a fresh store in Spanish', () => {
      const store = loadWorkspaceStore('es');

      expect(store.lang).toBe('es');
      expect(store.profiles[0].name).toBe('Perfil Principal');
      expect(store.profiles[0].pilotData.personal.fullName).toBe(
        PILOT_PRESETS[0].data.es.personal.fullName
      );
      expect(store.profiles[0].coverLetter.salutation).toContain('Estimado');
    });

    it('persists and reloads the v4 store via saveWorkspaceStore and loadWorkspaceStore', () => {
      const initial = loadWorkspaceStore('en');
      const withSecond = createProfile(initial, 'EASA Airline Application', {
        templateId: 'easa-classic',
        pageFormat: 'A4',
      });

      saveWorkspaceStore(withSecond);
      const reloaded = loadWorkspaceStore('es');

      expect(reloaded).toEqual(withSecond);
      expect(localStorage.getItem(WORKSPACE_V4_KEY)).not.toBeNull();
    });

    it('handles localStorage quota errors gracefully in saveWorkspaceStore', () => {
      const store = loadWorkspaceStore('en');
      vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });

      expect(() => saveWorkspaceStore(store)).not.toThrow();
    });

    it('migrates a valid v3 workspace (including legacy faa-major/Letter) into EASA A4 v4', () => {
      const preset = PILOT_PRESETS[1];
      const v3State = {
        lang: 'es',
        pilotData: preset.data.es,
        templateId: 'faa-major',
        pageFormat: 'Letter',
        htmlCode: '<!DOCTYPE html><html><body>Custom V3 CV</body></html>',
        isCustomHtml: true,
        activePresetId: null,
        layoutOptions: {
          density: 'compact',
          sectionOrder: ['summary', 'experience', 'licenses', 'hours', 'education', 'certifications'],
          hiddenSections: ['otherExperience'],
        },
      };
      localStorage.setItem(WORKSPACE_V3_KEY, JSON.stringify(v3State));

      const migrated = loadWorkspaceStore('en');

      expect(migrated.schemaVersion).toBe(4);
      expect(migrated.lang).toBe('es');
      expect(migrated.profiles).toHaveLength(1);

      const profile = migrated.profiles[0];
      expect(migrated.activeProfileId).toBe(profile.id);
      expect(profile.name).toBe(preset.data.es.personal.fullName);
      expect(profile.pilotData).toEqual(preset.data.es);
      expect(profile.templateId).toBe('cadet-frozen-atpl');
      expect(profile.pageFormat).toBe('A4');
      expect(profile.htmlCode).toBe(v3State.htmlCode);
      expect(profile.isCustomHtml).toBe(true);
      expect(profile.activePresetId).toBeNull();
      expect(profile.layoutOptions).toEqual(v3State.layoutOptions);
      expect(profile.coverLetterHtml).toBe('');
      expect(profile.isCustomCoverLetterHtml).toBe(false);

      const persistedV4 = localStorage.getItem(WORKSPACE_V4_KEY);
      expect(persistedV4).not.toBeNull();
      expect(JSON.parse(persistedV4 as string).schemaVersion).toBe(4);
    });

    it('normalizes partial layoutOptions during v3 migration', () => {
      const preset = PILOT_PRESETS[0];
      const partialV3 = {
        lang: 'en',
        pilotData: preset.data.en,
        templateId: 'cadet-frozen-atpl',
        pageFormat: 'A4',
        htmlCode: '<!DOCTYPE html><html><body>Cadet CV</body></html>',
        isCustomHtml: false,
        layoutOptions: {
          sectionOrder: [],
        },
      };
      localStorage.setItem(WORKSPACE_V3_KEY, JSON.stringify(partialV3));

      const migrated = loadWorkspaceStore();
      const profile = migrated.profiles[0];

      expect(profile.layoutOptions.density).toBe('standard');
      expect(profile.layoutOptions.sectionOrder.length).toBeGreaterThan(0);
      expect(profile.layoutOptions.hiddenSections).toEqual([]);
      expect(profile.activePresetId).toBeNull();
    });

    it('migrates minimal v3 workspace when pilotData.personal.location is missing', () => {
      localStorage.setItem(
        WORKSPACE_V3_KEY,
        JSON.stringify({
          pilotData: {
            personal: { fullName: 'Minimal Pilot' },
            licenses: { typeRatings: [] },
            flightHours: { breakdown: [] },
            summary: 'Summary',
            experience: [],
            education: [],
            certifications: [],
            languages: 'English',
          },
          templateId: 'easa-classic',
          pageFormat: 'A4',
          htmlCode: '<html><body>Minimal</body></html>',
        })
      );

      const migrated = loadWorkspaceStore('en');
      expect(migrated.schemaVersion).toBe(4);
      expect(migrated.profiles).toHaveLength(1);
      expect(migrated.profiles[0].name).toBe('Minimal Pilot');
      expect(migrated.profiles[0].pilotData.personal.location).toBe('');
      expect(migrated.profiles[0].coverLetter.location).toBe('');
      expect(migrated.profiles[0].coverLetter.signature).toBe('Minimal Pilot');
    });

    it('prefers v4 over v3 when both keys exist in localStorage', () => {
      const v4Store = createProfile(loadWorkspaceStore('en'), 'V4 Active');
      saveWorkspaceStore(v4Store);

      localStorage.setItem(
        WORKSPACE_V3_KEY,
        JSON.stringify({
          lang: 'es',
          pilotData: PILOT_PRESETS[0].data.es,
          templateId: 'easa-classic',
          pageFormat: 'A4',
          htmlCode: '<html><body>V3</body></html>',
          isCustomHtml: false,
          activePresetId: null,
          layoutOptions: { density: 'standard', sectionOrder: ['summary'], hiddenSections: [] },
        })
      );

      const loaded = loadWorkspaceStore();
      expect(loaded).toEqual(v4Store);
    });

    it('recovers cleanly from corrupted v4/v3 JSON and repairs invalid activeProfileId', () => {
      localStorage.setItem(WORKSPACE_V4_KEY, '{not-valid-json');
      localStorage.setItem(WORKSPACE_V3_KEY, '{also-broken');

      const fallback = loadWorkspaceStore('en');
      expect(fallback.schemaVersion).toBe(4);
      expect(fallback.profiles).toHaveLength(1);

      const validStore = loadWorkspaceStore('en');
      const brokenActive: WorkspaceStore = {
        ...validStore,
        activeProfileId: 'non-existent-id',
      };
      localStorage.setItem(WORKSPACE_V4_KEY, JSON.stringify(brokenActive));

      const repaired = loadWorkspaceStore('en');
      expect(repaired.activeProfileId).toBe(validStore.profiles[0].id);

      localStorage.setItem(
        WORKSPACE_V4_KEY,
        JSON.stringify({ schemaVersion: 4, lang: 'en', activeProfileId: 'x', profiles: [] })
      );
      const emptyProfilesFallback = loadWorkspaceStore('en');
      expect(emptyProfilesFallback.profiles).toHaveLength(1);
    });

    it('falls back safely when crypto.randomUUID is unavailable', () => {
      vi.stubGlobal('crypto', undefined);
      const store = loadWorkspaceStore('en');
      expect(store.profiles[0].id).toMatch(/^profile-/);
    });
  });

  describe('Profile CRUD', () => {
    it('createProfile appends a new profile, activates it, and does not mutate input store', () => {
      const store = loadWorkspaceStore('en');
      const originalCount = store.profiles.length;
      const originalActiveId = store.activeProfileId;

      const updated = createProfile(store, '  Ryanair Assessment  ', {
        templateId: 'easa-classic',
        pageFormat: 'A4',
      });

      expect(store.profiles).toHaveLength(originalCount);
      expect(store.activeProfileId).toBe(originalActiveId);

      expect(updated.profiles).toHaveLength(originalCount + 1);
      const created = updated.profiles[1];
      expect(created.name).toBe('Ryanair Assessment');
      expect(created.id).not.toBe(originalActiveId);
      expect(updated.activeProfileId).toBe(created.id);

      const blankNamed = createProfile(updated, '   ');
      expect(blankNamed.profiles[2].name).toBe('New Profile');
    });

    it('duplicateProfile deep-clones nested objects and activates the duplicate', () => {
      const store = loadWorkspaceStore('en');
      const source = store.profiles[0];

      const duplicatedStore = duplicateProfile(store, source.id, ' (Copy)');
      expect(duplicatedStore.profiles).toHaveLength(2);

      const copy = duplicatedStore.profiles[1];
      expect(copy.id).not.toBe(source.id);
      expect(copy.name).toBe(`${source.name} (Copy)`);
      expect(duplicatedStore.activeProfileId).toBe(copy.id);

      copy.pilotData.personal.fullName = 'MUTATED NAME';
      copy.layoutOptions.hiddenSections.push('summary');
      copy.coverLetter.companyName = 'MUTATED AIRLINE';

      expect(source.pilotData.personal.fullName).not.toBe('MUTATED NAME');
      expect(source.layoutOptions.hiddenSections).toEqual([]);
      expect(source.coverLetter.companyName).not.toBe('MUTATED AIRLINE');

      expect(duplicateProfile(store, 'missing-id')).toBe(store);
    });

    it('renameProfile trims and updates only the target profile and ignores empty names', () => {
      const store = createProfile(loadWorkspaceStore('en'), 'Second Profile');
      const targetId = store.profiles[1].id;

      const renamed = renameProfile(store, targetId, '  Lufthansa Captain  ');
      expect(renamed.profiles[1].name).toBe('Lufthansa Captain');
      expect(renamed.profiles[0].name).toBe(store.profiles[0].name);

      expect(renameProfile(renamed, targetId, '   ')).toBe(renamed);
      expect(renameProfile(renamed, 'missing-id', 'Valid Name')).toBe(renamed);
    });

    it('deleteProfile prevents deleting the last profile and reassigns activeProfileId when needed', () => {
      const single = loadWorkspaceStore('en');
      expect(deleteProfile(single, single.profiles[0].id)).toBe(single);

      const twoProfiles = createProfile(single, 'Profile B');
      const firstId = twoProfiles.profiles[0].id;
      const secondId = twoProfiles.profiles[1].id;
      expect(twoProfiles.activeProfileId).toBe(secondId);

      // Delete active profile -> reassigns to remaining profile
      const afterDeleteActive = deleteProfile(twoProfiles, secondId);
      expect(afterDeleteActive.profiles).toHaveLength(1);
      expect(afterDeleteActive.activeProfileId).toBe(firstId);

      // Delete non-active profile -> keeps activeProfileId
      const withActiveFirst = switchProfile(twoProfiles, firstId);
      const afterDeleteInactive = deleteProfile(withActiveFirst, secondId);
      expect(afterDeleteInactive.profiles).toHaveLength(1);
      expect(afterDeleteInactive.activeProfileId).toBe(firstId);
    });

    it('switchProfile activates an existing profile and ignores unknown IDs', () => {
      const store = createProfile(loadWorkspaceStore('en'), 'Profile B');
      const firstId = store.profiles[0].id;

      const switched = switchProfile(store, firstId);
      expect(switched.activeProfileId).toBe(firstId);
      expect(switchProfile(switched, firstId)).toBe(switched);
      expect(switchProfile(switched, 'unknown-id')).toBe(switched);
    });
  });

  describe('Profile JSON Export / Import', () => {
    it('exports a valid profile envelope and re-imports it cleanly with upsertImportedProfile', () => {
      const store = loadWorkspaceStore('en');
      const source = store.profiles[0];
      const json = exportProfileToJson(source);

      const imported = importProfileFromJson(json, 'en');
      expect(imported.ok).toBe(true);
      if (!imported.ok) return;

      expect(imported.profile.name).toBe(source.name);
      expect(imported.profile.pilotData).toEqual(source.pilotData);

      const updated = upsertImportedProfile(store, imported.profile);
      expect(updated.profiles).toHaveLength(2);
      expect(updated.profiles[1].id).not.toBe(source.id);
      expect(updated.activeProfileId).toBe(updated.profiles[1].id);
    });

    it('sanitizePhotoDataUrl accepts safe raster base64 data URLs and rejects SVG, scripts, or oversized strings', () => {
      const validJpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
      expect(sanitizePhotoDataUrl(validJpg)).toBe(validJpg);
      expect(sanitizePhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeUndefined();
      expect(sanitizePhotoDataUrl('javascript:alert(1)')).toBeUndefined();
      expect(sanitizePhotoDataUrl('https://evil.example/photo.jpg')).toBeUndefined();
      expect(sanitizePhotoDataUrl(`data:image/jpeg;base64,${'A'.repeat(210_000)}`)).toBeUndefined();
    });
  });
});
