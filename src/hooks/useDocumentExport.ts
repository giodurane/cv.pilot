import { useCallback, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations';
import { renderCoverLetterTemplate } from '../templates/coverLetterTemplate';
import { renderPilotTemplate, syncKnownFieldsFromHtml } from '../templates/renderTemplates';
import type { CvProfile, DocumentMode, Language } from '../types/pilot';
import { downloadHtmlFile, printHtmlToVectorPdf } from '../utils/printPdf';

const SKIP_PRINT_GUIDE_KEY = 'cv-pilot:skip-print-guide';

export interface UseDocumentExportParams {
  activeProfile: CvProfile;
  documentMode: DocumentMode;
  lang: Language;
  updateActiveProfile: (updater: (profile: CvProfile) => CvProfile) => void;
  showToast: (message: string) => void;
}

export interface UseDocumentExportReturn {
  effectiveCoverLetterHtml: string;
  activeHtml: string;
  activeIsCustomHtml: boolean;
  showPrintModal: boolean;
  setShowPrintModal: (open: boolean) => void;
  handleHtmlChange: (nextHtml: string) => void;
  handleResyncHtmlFromForm: () => void;
  handleExportPdfClick: () => void;
  handleConfirmPrint: (skipFuture: boolean) => void;
  handleDownloadHtml: () => void;
}

export function useDocumentExport({
  activeProfile,
  documentMode,
  lang,
  updateActiveProfile,
  showToast,
}: UseDocumentExportParams): UseDocumentExportReturn {
  const [showPrintModal, setShowPrintModal] = useState(false);
  const t = TRANSLATIONS[lang];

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
    let skip = false;
    try {
      skip = localStorage.getItem(SKIP_PRINT_GUIDE_KEY) === 'true';
    } catch {
      skip = false;
    }
    if (skip) {
      triggerPdfPrint();
    } else {
      setShowPrintModal(true);
    }
  }, [triggerPdfPrint]);

  const handleConfirmPrint = useCallback(
    (skipFuture: boolean) => {
      if (skipFuture) {
        try {
          localStorage.setItem(SKIP_PRINT_GUIDE_KEY, 'true');
        } catch {
          // Ignore storage errors
        }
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

  return {
    effectiveCoverLetterHtml,
    activeHtml,
    activeIsCustomHtml,
    showPrintModal,
    setShowPrintModal,
    handleHtmlChange,
    handleResyncHtmlFromForm,
    handleExportPdfClick,
    handleConfirmPrint,
    handleDownloadHtml,
  };
}
