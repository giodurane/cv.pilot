import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  FileText,
  PencilLine,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { getDefaultCoverLetter } from './data/coverLetterPresets';
import { PILOT_PRESETS, TEMPLATES } from './data/presets';
import { TRANSLATIONS } from './i18n/translations';
import { renderCoverLetterTemplate } from './templates/coverLetterTemplate';
import {
  defaultSectionOrderForTemplate,
  renderPilotTemplate,
  syncKnownFieldsFromHtml,
} from './templates/renderTemplates';
import type {
  CoverLetterData,
  CvProfile,
  DensityMode,
  DocumentMode,
  Language,
  LayoutOptions,
  LeftTab,
  PageFormat,
  PilotCVData,
  RightTab,
  TemplateId,
  WorkspaceBackupImportResult,
  WorkspaceStore,
} from './types/pilot';
import { analyzeHtmlForAts } from './utils/atsAnalyzer';
import { analyzeCoverLetterForAts } from './utils/coverLetterAts';
import { downloadHtmlFile, printHtmlToVectorPdf } from './utils/printPdf';
import {
  createProfile,
  deleteProfile,
  duplicateProfile,
  exportWorkspaceBackupJson,
  importWorkspaceBackupJson,
  loadWorkspaceStore,
  renameProfile,
  saveWorkspaceStore,
  switchProfile,
} from './utils/workspaceStore';
import { AtsInspectorPane } from './components/AtsInspectorPane';
import { CoverLetterForm } from './components/CoverLetterForm';
import { HtmlEditorPane } from './components/HtmlEditorPane';
import { PilotForm } from './components/PilotForm';
import { PreviewPane } from './components/PreviewPane';
import { PrintGuideModal } from './components/PrintGuideModal';
import { ProfileManagerModal } from './components/ProfileManagerModal';
import { TopBar } from './components/TopBar';

const SKIP_PRINT_GUIDE_KEY = 'cv-pilot:skip-print-guide';

function slugifyFilename(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'profile';
}

function downloadJsonFile(jsonText: string, filename: string): void {
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function ensureCoverLetterSeeded(profile: CvProfile, lang: Language): CvProfile {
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

export function App() {
  const [store, setStore] = useState<WorkspaceStore>(() => loadWorkspaceStore('en'));
  const [documentMode, setDocumentMode] = useState<DocumentMode>('cv');

  const [leftTab, setLeftTab] = useState<LeftTab>('form');
  const [rightTab, setRightTab] = useState<RightTab>('preview');
  const [mobileView, setMobileView] = useState<'form' | 'html' | 'preview' | 'ats' | 'plaintext'>(
    'preview'
  );
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const lang = store.lang;
  const activeProfile = useMemo(
    () => store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0],
    [store.activeProfileId, store.profiles]
  );

  const t = TRANSLATIONS[lang];

  const handleSelectMobileView = useCallback(
    (view: 'form' | 'html' | 'preview' | 'ats' | 'plaintext') => {
      setMobileView(view);
      if (view === 'form' || view === 'html') {
        setLeftTab(view);
      } else {
        setRightTab(view);
      }
    },
    []
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Persist multi-profile workspace store to localStorage (v4)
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

  const effectiveCoverLetterHtml = useMemo(() => {
    if (activeProfile.isCustomCoverLetterHtml || activeProfile.coverLetterHtml.trim().length > 0) {
      return activeProfile.coverLetterHtml;
    }
    return renderCoverLetterTemplate(
      activeProfile.pilotData,
      activeProfile.coverLetter,
      activeProfile.templateId,
      activeProfile.pageFormat,
      lang
    );
  }, [
    activeProfile.coverLetter,
    activeProfile.coverLetterHtml,
    activeProfile.isCustomCoverLetterHtml,
    activeProfile.pageFormat,
    activeProfile.pilotData,
    activeProfile.templateId,
    lang,
  ]);

  const activeHtml = documentMode === 'cv' ? activeProfile.htmlCode : effectiveCoverLetterHtml;
  const activeIsCustomHtml =
    documentMode === 'cv' ? activeProfile.isCustomHtml : activeProfile.isCustomCoverLetterHtml;

  // Live ATS validation report for the active document mode
  const atsReport = useMemo(() => {
    if (documentMode === 'cover-letter') {
      return analyzeCoverLetterForAts(
        effectiveCoverLetterHtml,
        activeProfile.pilotData,
        activeProfile.coverLetter.targetKeywords,
        lang
      );
    }
    return analyzeHtmlForAts(activeProfile.htmlCode, lang);
  }, [
    activeProfile.coverLetter.targetKeywords,
    activeProfile.htmlCode,
    activeProfile.pilotData,
    documentMode,
    effectiveCoverLetterHtml,
    lang,
  ]);

  const handleLangChange = useCallback(
    (nextLang: Language) => {
      setStore((prev) => {
        if (nextLang === prev.lang) return prev;
        const currentActive =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
        if (!currentActive) return { ...prev, lang: nextLang };

        let nextPilotData = currentActive.pilotData;
        if (currentActive.activePresetId) {
          const preset = PILOT_PRESETS.find((p) => p.id === currentActive.activePresetId);
          if (
            preset &&
            JSON.stringify(currentActive.pilotData) === JSON.stringify(preset.data[prev.lang])
          ) {
            nextPilotData = preset.data[nextLang];
          }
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

      if (nextLang !== lang) {
        showToast(TRANSLATIONS[nextLang].toasts.languageChanged);
      }
    },
    [lang, showToast]
  );

  const handleDocumentModeChange = useCallback(
    (nextMode: DocumentMode) => {
      setDocumentMode(nextMode);
      if (nextMode === 'cover-letter') {
        updateActiveProfile((profile) => ensureCoverLetterSeeded(profile, lang));
      }
    },
    [lang, updateActiveProfile]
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

  const handleHtmlChange = useCallback(
    (nextHtml: string) => {
      if (documentMode === 'cover-letter') {
        updateActiveProfile((profile) => ({
          ...profile,
          coverLetterHtml: nextHtml,
          isCustomCoverLetterHtml: true,
        }));
        return;
      }

      updateActiveProfile((profile) => {
        const synced = syncKnownFieldsFromHtml(nextHtml, profile.pilotData);
        return {
          ...profile,
          htmlCode: nextHtml,
          isCustomHtml: true,
          pilotData: synced ?? profile.pilotData,
          activePresetId: synced ? null : profile.activePresetId,
        };
      });
    },
    [documentMode, updateActiveProfile]
  );

  const handleResyncHtmlFromForm = useCallback(() => {
    if (documentMode === 'cover-letter') {
      updateActiveProfile((profile) => ({
        ...profile,
        coverLetterHtml: renderCoverLetterTemplate(
          profile.pilotData,
          profile.coverLetter,
          profile.templateId,
          profile.pageFormat,
          lang
        ),
        isCustomCoverLetterHtml: false,
      }));
    } else {
      updateActiveProfile((profile) => ({
        ...profile,
        htmlCode: renderPilotTemplate(
          profile.templateId,
          profile.pilotData,
          profile.pageFormat,
          lang,
          profile.layoutOptions
        ),
        isCustomHtml: false,
      }));
    }
    showToast(t.toasts.syncedFromForm);
  }, [documentMode, lang, showToast, t.toasts.syncedFromForm, updateActiveProfile]);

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

  const handlePageFormatChange = useCallback(
    (nextFormat: PageFormat) => {
      const cssSize = nextFormat === 'Letter' ? 'letter' : 'A4';
      updateActiveProfile((profile) => {
        const nextHtmlCode = profile.isCustomHtml
          ? profile.htmlCode.replace(/(@page\s*\{[^}]*size\s*:\s*)(A4|letter)/i, `$1${cssSize}`)
          : renderPilotTemplate(
              profile.templateId,
              profile.pilotData,
              nextFormat,
              lang,
              profile.layoutOptions
            );

        let nextCoverLetterHtml = profile.coverLetterHtml;
        if (profile.coverLetterHtml.trim().length > 0) {
          nextCoverLetterHtml = profile.isCustomCoverLetterHtml
            ? profile.coverLetterHtml.replace(
                /(@page\s*\{[^}]*size\s*:\s*)(A4|letter)/i,
                `$1${cssSize}`
              )
            : renderCoverLetterTemplate(
                profile.pilotData,
                profile.coverLetter,
                profile.templateId,
                nextFormat,
                lang
              );
        }

        return {
          ...profile,
          pageFormat: nextFormat,
          htmlCode: nextHtmlCode,
          coverLetterHtml: nextCoverLetterHtml,
        };
      });
    },
    [lang, updateActiveProfile]
  );

  const handleLoadPreset = useCallback(
    (presetId: string) => {
      const preset = PILOT_PRESETS.find((p) => p.id === presetId);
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

  // Profile Manager handlers
  const handleSwitchProfile = useCallback(
    (profileId: string) => {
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
    [documentMode, showToast, store.profiles, t.toasts]
  );

  const handleCreateProfile = useCallback(
    (name: string, seedOption: string) => {
      const resolvedName = name.trim() || t.profiles.defaultNewProfileName;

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
        } else {
          const preset = PILOT_PRESETS.find((p) => p.id === seedOption);
          if (preset) {
            nextStore = createProfile(prev, resolvedName, {
              pilotData: preset.data[prev.lang],
              templateId: preset.recommendedTemplate,
              pageFormat: preset.recommendedFormat,
              activePresetId: preset.id,
            });
          } else {
            nextStore = createProfile(prev, resolvedName);
          }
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
    [documentMode, showToast, t.profiles.defaultNewProfileName, t.toasts]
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

  // JSON Backup Export & Import
  const handleExportWorkspaceJson = useCallback(() => {
    const json = exportWorkspaceBackupJson(store);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(json, `cv-pilot-backup-${dateStamp}.json`);
    showToast(t.toasts.jsonExported);
  }, [showToast, store, t.toasts.jsonExported]);

  const handleExportActiveProfileJson = useCallback(() => {
    const json = exportWorkspaceBackupJson(store, activeProfile.id);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(json, `${slugifyFilename(activeProfile.name)}-backup-${dateStamp}.json`);
    showToast(t.toasts.jsonExported);
  }, [activeProfile.id, activeProfile.name, showToast, store, t.toasts.jsonExported]);

  const handleImportBackupJson = useCallback(
    (jsonText: string, mode: 'merge' | 'replace' = 'merge'): WorkspaceBackupImportResult => {
      const result = importWorkspaceBackupJson(jsonText, store, mode);
      if (!result.ok) {
        if (result.error === 'invalid_json') {
          showToast(t.toasts.jsonImportInvalidJson);
        } else if (result.error === 'empty_profiles') {
          showToast(t.toasts.jsonImportEmptyProfiles);
        } else {
          showToast(t.toasts.jsonImportInvalidSchema);
        }
        return result;
      }
      setStore(result.store);
      showToast(t.toasts.jsonImported(result.importedCount, mode));
      return result;
    },
    [showToast, store, t.toasts]
  );

  const triggerPdfPrint = useCallback(() => {
    const fullName = activeProfile.pilotData.personal.fullName.trim();
    if (documentMode === 'cover-letter') {
      const filename = fullName
        ? t.exportNames.coverLetterPdfWithName(fullName)
        : t.exportNames.coverLetterPdfDefault;
      printHtmlToVectorPdf(effectiveCoverLetterHtml, activeProfile.pageFormat, filename);
      return;
    }

    const filename = fullName ? t.exportNames.cvPdfWithName(fullName) : t.exportNames.cvPdfDefault;
    printHtmlToVectorPdf(activeProfile.htmlCode, activeProfile.pageFormat, filename);
  }, [
    activeProfile.htmlCode,
    activeProfile.pageFormat,
    activeProfile.pilotData.personal.fullName,
    documentMode,
    effectiveCoverLetterHtml,
    t.exportNames,
  ]);

  const handleExportPdfClick = useCallback(() => {
    const skip = localStorage.getItem(SKIP_PRINT_GUIDE_KEY) === 'true';
    if (skip) {
      triggerPdfPrint();
    } else {
      setShowPrintModal(true);
    }
  }, [triggerPdfPrint]);

  const handleConfirmPrint = useCallback(
    (skipFuture: boolean) => {
      if (skipFuture) {
        localStorage.setItem(SKIP_PRINT_GUIDE_KEY, 'true');
      }
      setShowPrintModal(false);
      triggerPdfPrint();
    },
    [triggerPdfPrint]
  );

  const handleDownloadHtml = useCallback(() => {
    const fullName = activeProfile.pilotData.personal.fullName.trim();
    if (documentMode === 'cover-letter') {
      const base = fullName
        ? `${fullName}-${t.exportNames.coverLetterHtmlSlug}-ats`
        : t.exportNames.coverLetterHtmlDefault;
      downloadHtmlFile(effectiveCoverLetterHtml, base);
    } else {
      downloadHtmlFile(activeProfile.htmlCode, fullName || t.exportNames.cvHtmlDefault);
    }
    showToast(t.toasts.htmlDownloaded);
  }, [
    activeProfile.htmlCode,
    activeProfile.pilotData.personal.fullName,
    documentMode,
    effectiveCoverLetterHtml,
    showToast,
    t.exportNames,
    t.toasts.htmlDownloaded,
  ]);

  const handleImportHtml = useCallback(
    (importedHtml: string, filename: string) => {
      if (documentMode === 'cover-letter') {
        updateActiveProfile((profile) => ({
          ...profile,
          coverLetterHtml: importedHtml,
          isCustomCoverLetterHtml: true,
        }));
      } else {
        updateActiveProfile((profile) => {
          const synced = syncKnownFieldsFromHtml(importedHtml, profile.pilotData);
          return {
            ...profile,
            htmlCode: importedHtml,
            isCustomHtml: true,
            pilotData: synced ?? profile.pilotData,
            activePresetId: null,
          };
        });
      }
      setLeftTab('html');
      setRightTab('preview');
      setMobileView('html');
      showToast(t.toasts.htmlImported(filename));
    },
    [documentMode, showToast, t.toasts, updateActiveProfile]
  );

  const atsBadgeClass =
    atsReport.errorCount > 0 ? 'error' : atsReport.warningCount > 0 ? 'warn' : 'pass';
  const isMobileLeftActive = mobileView === 'form' || mobileView === 'html';
  const formTabLabel = documentMode === 'cover-letter' ? t.tabs.coverLetterFormFull : t.tabs.formFull;

  return (
    <div className="app-shell">
      <TopBar
        lang={lang}
        onLangChange={handleLangChange}
        activeProfileName={activeProfile.name}
        onOpenProfileManager={() => setShowProfileModal(true)}
        documentMode={documentMode}
        onDocumentModeChange={handleDocumentModeChange}
        templateId={activeProfile.templateId}
        onTemplateChange={handleTemplateChange}
        pageFormat={activeProfile.pageFormat}
        onPageFormatChange={handlePageFormatChange}
        onLoadPreset={handleLoadPreset}
        atsReport={atsReport}
        onOpenAtsInspector={() => {
          setRightTab('ats');
          setMobileView('ats');
        }}
        onExportPdf={handleExportPdfClick}
        onDownloadHtml={handleDownloadHtml}
        onImportHtml={handleImportHtml}
      />

      {/* Mobile & portrait tablet unified navigation bar */}
      <nav className="mobile-tab-strip" aria-label={t.tabs.preview}>
        <button
          id="mtab-preview"
          type="button"
          aria-pressed={mobileView === 'preview'}
          className={`tab-btn ${mobileView === 'preview' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('preview')}
        >
          <Eye size={14} />
          <span>{t.tabs.preview}</span>
        </button>
        <button
          id="mtab-form"
          type="button"
          aria-pressed={mobileView === 'form'}
          className={`tab-btn ${mobileView === 'form' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('form')}
        >
          <SlidersHorizontal size={14} />
          <span>{t.tabs.form}</span>
        </button>
        <button
          id="mtab-html"
          type="button"
          aria-pressed={mobileView === 'html'}
          className={`tab-btn ${mobileView === 'html' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('html')}
        >
          <Code2 size={14} />
          <span>{t.tabs.html}</span>
        </button>
        <button
          id="mtab-ats"
          type="button"
          aria-pressed={mobileView === 'ats'}
          className={`tab-btn ${mobileView === 'ats' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('ats')}
        >
          <ShieldCheck size={14} />
          <span>{t.tabs.ats}</span>
          <span className={`tab-badge ${atsBadgeClass}`}>{atsReport.score}</span>
        </button>
        <button
          id="mtab-plaintext"
          type="button"
          aria-pressed={mobileView === 'plaintext'}
          className={`tab-btn ${mobileView === 'plaintext' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('plaintext')}
        >
          <FileText size={14} />
          <span>{t.tabs.plaintext}</span>
        </button>
      </nav>

      <main className="workspace">
        {/* LEFT PANE: DUAL FORM + HTML CODE EDITOR */}
        <section
          className={`pane pane-left ${isMobileLeftActive ? 'mobile-active' : 'mobile-hidden'}`}
          aria-label={formTabLabel}
        >
          <div className="pane-header desktop-pane-header">
            <div className="tab-bar" role="tablist" aria-label={t.tabs.leftPaneAria}>
              <button
                id="tab-form"
                role="tab"
                type="button"
                aria-selected={leftTab === 'form'}
                aria-controls="left-tabpanel"
                className={`tab-btn ${leftTab === 'form' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('form')}
              >
                <SlidersHorizontal size={14} />
                <span>{formTabLabel}</span>
              </button>
              <button
                id="tab-html"
                role="tab"
                type="button"
                aria-selected={leftTab === 'html'}
                aria-controls="left-tabpanel"
                className={`tab-btn ${leftTab === 'html' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('html')}
              >
                <Code2 size={14} />
                <span>{t.tabs.htmlFull}</span>
              </button>
            </div>

            <div className={`sync-badge ${activeIsCustomHtml ? 'custom' : 'synced'}`}>
              {activeIsCustomHtml ? <PencilLine size={12} /> : <CheckCircle2 size={12} />}
              <span>{activeIsCustomHtml ? t.tabs.customHtml : t.tabs.synced}</span>
            </div>
          </div>

          <div
            id="left-tabpanel"
            role="tabpanel"
            aria-labelledby={leftTab === 'form' ? 'tab-form' : 'tab-html'}
            style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          >
            {leftTab === 'form' ? (
              documentMode === 'cv' ? (
                <PilotForm
                  lang={lang}
                  data={activeProfile.pilotData}
                  onChange={handleFormChange}
                  layoutOptions={activeProfile.layoutOptions}
                  onLayoutChange={handleLayoutChange}
                  onResetSectionOrder={handleResetSectionOrder}
                  onNotify={showToast}
                  isCustomHtml={activeProfile.isCustomHtml}
                  onResyncHtmlFromForm={handleResyncHtmlFromForm}
                />
              ) : (
                <CoverLetterForm
                  lang={lang}
                  data={activeProfile.coverLetter}
                  onChange={handleCoverLetterChange}
                  onGenerateFromProfile={handleGenerateCoverLetterFromProfile}
                  isCustomHtml={activeProfile.isCustomCoverLetterHtml}
                  onResyncHtmlFromForm={handleResyncHtmlFromForm}
                />
              )
            ) : (
              <HtmlEditorPane
                lang={lang}
                value={activeHtml}
                onChange={handleHtmlChange}
                isCustomHtml={activeIsCustomHtml}
                onResyncFromForm={handleResyncHtmlFromForm}
                documentMode={documentMode}
              />
            )}
          </div>

          <footer className="pane-footer">
            <span>
              {t.footer.developedBy} (
              <a
                href="https://github.com/giodurane"
                target="_blank"
                rel="noopener noreferrer"
              >
                @giodurane
              </a>
              )
            </span>
            <a
              href="https://github.com/giodurane/cv.pilot/blob/main/LICENSE"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.footer.licenseLabel}
            </a>
          </footer>
        </section>

        {/* RIGHT PANE: LIVE PREVIEW + ATS VALIDATOR + PLAIN TEXT VIEW */}
        <section
          className={`pane pane-right ${!isMobileLeftActive ? 'mobile-active' : 'mobile-hidden'}`}
          aria-label={t.tabs.previewFull}
        >
          <div className="pane-header desktop-pane-header">
            <div className="tab-bar" role="tablist" aria-label={t.tabs.rightPaneAria}>
              <button
                id="tab-preview"
                role="tab"
                type="button"
                aria-selected={rightTab === 'preview'}
                aria-controls="right-tabpanel"
                className={`tab-btn ${rightTab === 'preview' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('preview')}
              >
                <Eye size={14} />
                <span>{t.tabs.previewFull}</span>
              </button>

              <button
                id="tab-ats"
                role="tab"
                type="button"
                aria-selected={rightTab === 'ats'}
                aria-controls="right-tabpanel"
                className={`tab-btn ${rightTab === 'ats' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('ats')}
              >
                <ShieldCheck size={14} />
                <span>{t.tabs.atsFull}</span>
                <span className={`tab-badge ${atsBadgeClass}`}>{atsReport.score}</span>
              </button>

              <button
                id="tab-plaintext"
                role="tab"
                type="button"
                aria-selected={rightTab === 'plaintext'}
                aria-controls="right-tabpanel"
                className={`tab-btn ${rightTab === 'plaintext' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('plaintext')}
              >
                <FileText size={14} />
                <span>{t.tabs.plaintextFull}</span>
              </button>
            </div>
          </div>

          <div
            id="right-tabpanel"
            role="tabpanel"
            aria-labelledby={
              rightTab === 'preview' ? 'tab-preview' : rightTab === 'ats' ? 'tab-ats' : 'tab-plaintext'
            }
            style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
          >
            {rightTab === 'preview' && (
              <PreviewPane
                lang={lang}
                html={activeHtml}
                pageFormat={activeProfile.pageFormat}
                density={activeProfile.layoutOptions.density}
                onDensityChange={handleDensityChange}
                documentMode={documentMode}
              />
            )}
            {rightTab === 'ats' && (
              <AtsInspectorPane
                lang={lang}
                report={atsReport}
                mode="ats"
                documentMode={documentMode}
              />
            )}
            {rightTab === 'plaintext' && (
              <AtsInspectorPane
                lang={lang}
                report={atsReport}
                mode="plaintext"
                documentMode={documentMode}
              />
            )}
          </div>
        </section>
      </main>

      {showProfileModal && (
        <ProfileManagerModal
          lang={lang}
          profiles={store.profiles}
          activeProfileId={activeProfile.id}
          onSwitchProfile={handleSwitchProfile}
          onCreateProfile={handleCreateProfile}
          onDuplicateProfile={handleDuplicateProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          onExportWorkspaceJson={handleExportWorkspaceJson}
          onExportActiveProfileJson={handleExportActiveProfileJson}
          onImportJson={handleImportBackupJson}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showPrintModal && (
        <PrintGuideModal
          lang={lang}
          pageFormat={activeProfile.pageFormat}
          onConfirmPrint={handleConfirmPrint}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
