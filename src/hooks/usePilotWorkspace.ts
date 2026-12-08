import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDefaultCoverLetter } from '../data/coverLetterPresets';
import { getCachedPresetById, loadPresetById, TEMPLATES } from '../data/presets';
import { TRANSLATIONS } from '../i18n/translations';
import { renderCoverLetterTemplate } from '../templates/coverLetterTemplate';
import { defaultSectionOrderForTemplate, renderPilotTemplate } from '../templates/renderTemplates';
import type {
  CoverLetterData,
  CvProfile,
  DensityMode,
  DocumentMode,
  Language,
  LayoutOptions,
  PilotCVData,
  PilotPreset,
  TemplateId,
  WorkspaceStore,
} from '../types/pilot';
import {
  createProfile,
  deleteProfile,
  duplicateProfile,
  importProfileFromJson,
  loadWorkspaceStore,
  renameProfile,
  saveWorkspaceStore,
  switchProfile,
  upsertImportedProfile,
} from '../utils/workspaceStore';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripPrototypePollutionKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypePollutionKeys(item)) as unknown as T;
  }
  if (typeof value === 'object' && value !== null) {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      clean[key] = stripPrototypePollutionKeys(val);
    }
    return clean as T;
  }
  return value;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function ensureCoverLetterSeeded(profile: CvProfile, lang: Language): CvProfile {
  const isBlankLetter =
    !profile.isCustomCoverLetterHtml &&
    !profile.coverLetterHtml.trim() &&
    !profile.coverLetter.opening.trim() &&
    !profile.coverLetter.body.trim();

  if (!isBlankLetter) return profile;

  const seededCoverLetter = getDefaultCoverLetter(lang, profile.pilotData);
  return {
    ...profile,
    coverLetter: seededCoverLetter,
    coverLetterHtml: renderCoverLetterTemplate(
      profile.pilotData,
      seededCoverLetter,
      profile.templateId,
      profile.pageFormat,
      lang
    ),
    isCustomCoverLetterHtml: false,
  };
}

export interface UsePilotWorkspaceParams {
  showToast: (message: string) => void;
  defaultLang?: Language;
}

export interface ImportJsonResult {
  ok: boolean;
  importedCount: number;
  error?: 'invalid-json' | 'invalid-schema';
}

export interface UsePilotWorkspaceReturn {
  store: WorkspaceStore;
  lang: Language;
  activeProfile: CvProfile;
  updateActiveProfile: (updater: (profile: CvProfile) => CvProfile) => void;
  seedActiveCoverLetter: () => void;
  handleLangChange: (nextLang: Language) => Promise<void>;
  handleFormChange: (nextData: PilotCVData) => void;
  handleCoverLetterChange: (nextCoverLetter: CoverLetterData) => void;
  handleGenerateCoverLetterFromProfile: () => void;
  handleLayoutChange: (nextLayout: LayoutOptions) => void;
  handleDensityChange: (nextDensity: DensityMode) => void;
  handleResetSectionOrder: () => void;
  handleTemplateChange: (nextTemplateId: TemplateId) => void;
  handleLoadPreset: (presetId: string) => Promise<void>;
  handleSwitchProfile: (profileId: string, documentMode?: DocumentMode) => void;
  handleCreateProfile: (
    name: string,
    seedOption: string,
    documentMode?: DocumentMode
  ) => Promise<void>;
  handleDuplicateProfile: (profileId: string) => void;
  handleRenameProfile: (profileId: string, newName: string) => void;
  handleDeleteProfile: (profileId: string) => void;
  exportProfileJson: (profileId?: string) => string | null;
  exportWorkspaceJson: () => string;
  importProfileJson: (rawJson: string) => ImportJsonResult;
  handleImportProfile: (profile: CvProfile) => void;
}

export function usePilotWorkspace({
  showToast,
  defaultLang = 'en',
}: UsePilotWorkspaceParams): UsePilotWorkspaceReturn {
  const [store, setStore] = useState<WorkspaceStore>(() => loadWorkspaceStore(defaultLang));

  const lang = store.lang;
  const activeProfile = useMemo(
    () => store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0],
    [store.activeProfileId, store.profiles]
  );

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    saveWorkspaceStore(store);
  }, [store]);

  const updateActiveProfile = useCallback(
    (updater: (profile: CvProfile) => CvProfile) => {
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? { ...updater(p), updatedAt: now } : p
        ),
      }));
    },
    []
  );

  const seedActiveCoverLetter = useCallback(() => {
    updateActiveProfile((profile) => ensureCoverLetterSeeded(profile, lang));
  }, [lang, updateActiveProfile]);

  const handleLangChange = useCallback(
    async (nextLang: Language) => {
      if (nextLang === lang) return;

      let resolvedPreset: PilotPreset | undefined;
      if (activeProfile.activePresetId) {
        resolvedPreset =
          getCachedPresetById(activeProfile.activePresetId) ??
          (await loadPresetById(activeProfile.activePresetId));
      }

      setStore((prev) => {
        if (nextLang === prev.lang) return prev;
        const currentActive =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
        if (!currentActive) return { ...prev, lang: nextLang };

        let nextPilotData = currentActive.pilotData;
        if (
          currentActive.activePresetId &&
          resolvedPreset &&
          resolvedPreset.id === currentActive.activePresetId &&
          JSON.stringify(currentActive.pilotData) === JSON.stringify(resolvedPreset.data[prev.lang])
        ) {
          nextPilotData = resolvedPreset.data[nextLang];
        }

        const nextHtmlCode = currentActive.isCustomHtml
          ? currentActive.htmlCode
          : renderPilotTemplate(
              currentActive.templateId,
              nextPilotData,
              currentActive.pageFormat,
              nextLang,
              currentActive.layoutOptions
            );

        const defaultPrevCoverLetter = getDefaultCoverLetter(prev.lang, currentActive.pilotData);
        const isUntouchedDefaultCoverLetter =
          JSON.stringify(currentActive.coverLetter) === JSON.stringify(defaultPrevCoverLetter);
        const nextCoverLetter = isUntouchedDefaultCoverLetter
          ? getDefaultCoverLetter(nextLang, nextPilotData)
          : currentActive.coverLetter;

        const nextCoverLetterHtml =
          !currentActive.isCustomCoverLetterHtml && currentActive.coverLetterHtml.trim().length > 0
            ? renderCoverLetterTemplate(
                nextPilotData,
                nextCoverLetter,
                currentActive.templateId,
                currentActive.pageFormat,
                nextLang
              )
            : currentActive.coverLetterHtml;

        const now = new Date().toISOString();
        return {
          ...prev,
          lang: nextLang,
          profiles: prev.profiles.map((p) =>
            p.id === currentActive.id
              ? {
                  ...p,
                  pilotData: nextPilotData,
                  htmlCode: nextHtmlCode,
                  coverLetter: nextCoverLetter,
                  coverLetterHtml: nextCoverLetterHtml,
                  updatedAt: now,
                }
              : p
          ),
        };
      });

      showToast(TRANSLATIONS[nextLang].toasts.languageChanged);
    },
    [activeProfile.activePresetId, lang, showToast]
  );

  const handleFormChange = useCallback(
    (nextData: PilotCVData) => {
      updateActiveProfile((profile) => {
        const nextHtmlCode = profile.isCustomHtml
          ? profile.htmlCode
          : renderPilotTemplate(
              profile.templateId,
              nextData,
              profile.pageFormat,
              lang,
              profile.layoutOptions
            );
        const nextCoverLetterHtml =
          !profile.isCustomCoverLetterHtml && profile.coverLetterHtml.trim().length > 0
            ? renderCoverLetterTemplate(
                nextData,
                profile.coverLetter,
                profile.templateId,
                profile.pageFormat,
                lang
              )
            : profile.coverLetterHtml;

        return {
          ...profile,
          pilotData: nextData,
          activePresetId: null,
          htmlCode: nextHtmlCode,
          coverLetterHtml: nextCoverLetterHtml,
        };
      });
    },
    [lang, updateActiveProfile]
  );

  const handleCoverLetterChange = useCallback(
    (nextCoverLetter: CoverLetterData) => {
      updateActiveProfile((profile) => ({
        ...profile,
        coverLetter: nextCoverLetter,
        coverLetterHtml: profile.isCustomCoverLetterHtml
          ? profile.coverLetterHtml
          : renderCoverLetterTemplate(
              profile.pilotData,
              nextCoverLetter,
              profile.templateId,
              profile.pageFormat,
              lang
            ),
      }));
    },
    [lang, updateActiveProfile]
  );

  const handleGenerateCoverLetterFromProfile = useCallback(() => {
    updateActiveProfile((profile) => {
      const generated = getDefaultCoverLetter(lang, profile.pilotData);
      return {
        ...profile,
        coverLetter: generated,
        coverLetterHtml: renderCoverLetterTemplate(
          profile.pilotData,
          generated,
          profile.templateId,
          profile.pageFormat,
          lang
        ),
        isCustomCoverLetterHtml: false,
      };
    });
    showToast(t.toasts.coverLetterGenerated);
  }, [lang, showToast, t.toasts.coverLetterGenerated, updateActiveProfile]);

  const handleLayoutChange = useCallback(
    (nextLayout: LayoutOptions) => {
      updateActiveProfile((profile) => ({
        ...profile,
        layoutOptions: nextLayout,
        htmlCode: profile.isCustomHtml
          ? profile.htmlCode
          : renderPilotTemplate(
              profile.templateId,
              profile.pilotData,
              profile.pageFormat,
              lang,
              nextLayout
            ),
      }));
    },
    [lang, updateActiveProfile]
  );

  const handleDensityChange = useCallback(
    (nextDensity: DensityMode) => {
      updateActiveProfile((profile) => {
        const nextLayout: LayoutOptions = { ...profile.layoutOptions, density: nextDensity };
        return {
          ...profile,
          layoutOptions: nextLayout,
          htmlCode: profile.isCustomHtml
            ? profile.htmlCode
            : renderPilotTemplate(
                profile.templateId,
                profile.pilotData,
                profile.pageFormat,
                lang,
                nextLayout
              ),
        };
      });
    },
    [lang, updateActiveProfile]
  );

  const handleResetSectionOrder = useCallback(() => {
    updateActiveProfile((profile) => {
      const nextLayout: LayoutOptions = {
        ...profile.layoutOptions,
        sectionOrder: defaultSectionOrderForTemplate(profile.templateId),
        hiddenSections: [],
      };
      return {
        ...profile,
        layoutOptions: nextLayout,
        htmlCode: profile.isCustomHtml
          ? profile.htmlCode
          : renderPilotTemplate(
              profile.templateId,
              profile.pilotData,
              profile.pageFormat,
              lang,
              nextLayout
            ),
      };
    });
  }, [lang, updateActiveProfile]);

  const handleTemplateChange = useCallback(
    (nextTemplateId: TemplateId) => {
      const meta = TEMPLATES.find((tpl) => tpl.id === nextTemplateId);
      updateActiveProfile((profile) => {
        const nextFormat = meta?.defaultPageFormat ?? profile.pageFormat;
        const isDefaultOrder =
          JSON.stringify(profile.layoutOptions.sectionOrder) ===
          JSON.stringify(defaultSectionOrderForTemplate(profile.templateId));
        const nextLayout: LayoutOptions = isDefaultOrder
          ? {
              ...profile.layoutOptions,
              sectionOrder: defaultSectionOrderForTemplate(nextTemplateId),
            }
          : profile.layoutOptions;

        const nextCoverLetterHtml =
          profile.coverLetterHtml.trim().length > 0 && !profile.isCustomCoverLetterHtml
            ? renderCoverLetterTemplate(
                profile.pilotData,
                profile.coverLetter,
                nextTemplateId,
                nextFormat,
                lang
              )
            : profile.coverLetterHtml;

        return {
          ...profile,
          templateId: nextTemplateId,
          pageFormat: nextFormat,
          layoutOptions: nextLayout,
          htmlCode: renderPilotTemplate(
            nextTemplateId,
            profile.pilotData,
            nextFormat,
            lang,
            nextLayout
          ),
          isCustomHtml: false,
          coverLetterHtml: nextCoverLetterHtml,
        };
      });
      showToast(t.toasts.templateApplied(meta?.name[lang] ?? nextTemplateId));
    },
    [lang, showToast, t.toasts, updateActiveProfile]
  );

  const handleLoadPreset = useCallback(
    async (presetId: string) => {
      const preset = getCachedPresetById(presetId) ?? (await loadPresetById(presetId));
      if (!preset) return;

      const localizedData = preset.data[lang];
      const nextLayout: LayoutOptions = {
        density: 'standard',
        sectionOrder: defaultSectionOrderForTemplate(preset.recommendedTemplate),
        hiddenSections: [],
      };
      updateActiveProfile((profile) => ({
        ...profile,
        pilotData: localizedData,
        activePresetId: preset.id,
        templateId: preset.recommendedTemplate,
        pageFormat: preset.recommendedFormat,
        layoutOptions: nextLayout,
        htmlCode: renderPilotTemplate(
          preset.recommendedTemplate,
          localizedData,
          preset.recommendedFormat,
          lang,
          nextLayout
        ),
        isCustomHtml: false,
        coverLetterHtml:
          !profile.isCustomCoverLetterHtml && profile.coverLetterHtml.trim().length > 0
            ? renderCoverLetterTemplate(
                localizedData,
                profile.coverLetter,
                preset.recommendedTemplate,
                preset.recommendedFormat,
                lang
              )
            : profile.coverLetterHtml,
      }));
      showToast(t.toasts.presetLoaded(preset.label[lang]));
    },
    [lang, showToast, t.toasts, updateActiveProfile]
  );

  const handleSwitchProfile = useCallback(
    (profileId: string, documentMode: DocumentMode = 'cv') => {
      const target = store.profiles.find((p) => p.id === profileId);
      if (!target) return;
      setStore((prev) => {
        const switched = switchProfile(prev, profileId);
        if (documentMode !== 'cover-letter') return switched;
        return {
          ...switched,
          profiles: switched.profiles.map((p) =>
            p.id === switched.activeProfileId ? ensureCoverLetterSeeded(p, prev.lang) : p
          ),
        };
      });
      showToast(t.toasts.profileSwitched(target.name));
    },
    [showToast, store.profiles, t.toasts]
  );

  const handleCreateProfile = useCallback(
    async (name: string, seedOption: string, documentMode: DocumentMode = 'cv') => {
      const resolvedName = name.trim() || t.profiles.defaultNewProfileName;
      let resolvedPreset: PilotPreset | undefined;
      if (seedOption !== 'current' && seedOption !== 'blank') {
        resolvedPreset = getCachedPresetById(seedOption) ?? (await loadPresetById(seedOption));
      }

      setStore((prev) => {
        let nextStore: WorkspaceStore;
        if (seedOption === 'current') {
          const current =
            prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
          nextStore = createProfile(prev, resolvedName, {
            pilotData: current.pilotData,
            templateId: current.templateId,
            pageFormat: current.pageFormat,
            htmlCode: current.htmlCode,
            isCustomHtml: current.isCustomHtml,
            activePresetId: current.activePresetId,
            layoutOptions: current.layoutOptions,
            coverLetter: current.coverLetter,
            coverLetterHtml: current.coverLetterHtml,
            isCustomCoverLetterHtml: current.isCustomCoverLetterHtml,
          });
        } else if (resolvedPreset) {
          nextStore = createProfile(prev, resolvedName, {
            pilotData: resolvedPreset.data[prev.lang],
            templateId: resolvedPreset.recommendedTemplate,
            pageFormat: resolvedPreset.recommendedFormat,
            activePresetId: resolvedPreset.id,
          });
        } else {
          nextStore = createProfile(prev, resolvedName);
        }

        if (documentMode !== 'cover-letter') return nextStore;
        return {
          ...nextStore,
          profiles: nextStore.profiles.map((p) =>
            p.id === nextStore.activeProfileId ? ensureCoverLetterSeeded(p, prev.lang) : p
          ),
        };
      });

      showToast(t.toasts.profileCreated(resolvedName));
    },
    [showToast, t.profiles.defaultNewProfileName, t.toasts]
  );

  const handleDuplicateProfile = useCallback(
    (profileId: string) => {
      const target = store.profiles.find((p) => p.id === profileId);
      if (!target) return;
      setStore((prev) => duplicateProfile(prev, profileId, t.profiles.copySuffix));
      showToast(t.toasts.profileDuplicated(target.name));
    },
    [showToast, store.profiles, t.profiles.copySuffix, t.toasts]
  );

  const handleRenameProfile = useCallback(
    (profileId: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      setStore((prev) => renameProfile(prev, profileId, trimmed));
      showToast(t.toasts.profileRenamed(trimmed));
    },
    [showToast, t.toasts]
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      if (store.profiles.length <= 1) {
        showToast(t.toasts.cannotDeleteLastProfile);
        return;
      }
      const target = store.profiles.find((p) => p.id === profileId);
      setStore((prev) => deleteProfile(prev, profileId));
      if (target) {
        showToast(t.toasts.profileDeleted(target.name));
      }
    },
    [showToast, store.profiles, t.toasts]
  );

  const exportProfileJson = useCallback(
    (profileId?: string): string | null => {
      const target = profileId
        ? store.profiles.find((p) => p.id === profileId)
        : activeProfile;
      if (!target) return null;
      return JSON.stringify(target, null, 2);
    },
    [activeProfile, store.profiles]
  );

  const exportWorkspaceJson = useCallback((): string => {
    return JSON.stringify(store, null, 2);
  }, [store]);

  const importProfileJson = useCallback(
    (rawJson: string): ImportJsonResult => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        return { ok: false, importedCount: 0, error: 'invalid-json' };
      }

      const sanitized = stripPrototypePollutionKeys(parsed);
      if (!isPlainRecord(sanitized)) {
        return { ok: false, importedCount: 0, error: 'invalid-schema' };
      }

      if (sanitized.schemaVersion === 4 && Array.isArray(sanitized.profiles)) {
        const importedProfiles: CvProfile[] = [];
        for (const item of sanitized.profiles) {
          if (!isPlainRecord(item) || 'profile' in item) continue;
          const result = importProfileFromJson(JSON.stringify(item), lang);
          if (result.ok) {
            importedProfiles.push(result.profile);
          }
        }
        if (importedProfiles.length === 0) {
          return { ok: false, importedCount: 0, error: 'invalid-schema' };
        }

        setStore((prev) => {
          let nextStore = prev;
          for (const profile of importedProfiles) {
            nextStore = upsertImportedProfile(nextStore, profile);
          }
          return nextStore;
        });

        return { ok: true, importedCount: importedProfiles.length };
      }

      const singleResult = importProfileFromJson(rawJson, lang);
      if (!singleResult.ok) {
        return { ok: false, importedCount: 0, error: 'invalid-schema' };
      }

      setStore((prev) => upsertImportedProfile(prev, singleResult.profile));
      return { ok: true, importedCount: 1 };
    },
    [lang]
  );

  const handleImportProfile = useCallback((profile: CvProfile) => {
    setStore((prev) => upsertImportedProfile(prev, profile));
  }, []);

  return {
    store,
    lang,
    activeProfile,
    updateActiveProfile,
    seedActiveCoverLetter,
    handleLangChange,
    handleFormChange,
    handleCoverLetterChange,
    handleGenerateCoverLetterFromProfile,
    handleLayoutChange,
    handleDensityChange,
    handleResetSectionOrder,
    handleTemplateChange,
    handleLoadPreset,
    handleSwitchProfile,
    handleCreateProfile,
    handleDuplicateProfile,
    handleRenameProfile,
    handleDeleteProfile,
    exportProfileJson,
    exportWorkspaceJson,
    importProfileJson,
    handleImportProfile,
  };
}
