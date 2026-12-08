import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  FileText,
  PencilLine,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useAtsAnalysis } from './hooks/useAtsAnalysis';
import { useDocumentExport } from './hooks/useDocumentExport';
import { usePilotWorkspace } from './hooks/usePilotWorkspace';
import { isTranslationsLoaded, loadTranslations, TRANSLATIONS } from './i18n/translations';
import type { DocumentMode, Language, LeftTab, RightTab } from './types/pilot';
import { AtsInspectorPane } from './components/AtsInspectorPane';
import { CoverLetterForm } from './components/CoverLetterForm';
import { HtmlEditorPane } from './components/HtmlEditorPane';
import { PilotForm } from './components/PilotForm';
import { PreviewPane } from './components/PreviewPane';
import { PrintGuideModal } from './components/PrintGuideModal';
import { ProfileManagerModal } from './components/ProfileManagerModal';
import { TopBar } from './components/TopBar';

export function App() {
  const [documentMode, setDocumentMode] = useState<DocumentMode>('cv');
  const [leftTab, setLeftTab] = useState<LeftTab>('form');
  const [rightTab, setRightTab] = useState<RightTab>('preview');
  const [mobileView, setMobileView] = useState<'form' | 'html' | 'preview' | 'ats' | 'plaintext'>(
    'preview'
  );
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [, setI18nVersion] = useState(0);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const {
    store,
    lang,
    activeProfile,
    updateActiveProfile,
    seedActiveCoverLetter,
    handleLangChange: workspaceHandleLangChange,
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
    handleImportProfile,
  } = usePilotWorkspace({ showToast, defaultLang: 'en' });

  useEffect(() => {
    if (lang === 'es' && !isTranslationsLoaded('es')) {
      let cancelled = false;
      void loadTranslations('es').then(() => {
        if (!cancelled) {
          setI18nVersion((v) => v + 1);
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [lang]);

  const t = TRANSLATIONS[lang];

  const {
    activeHtml,
    activeIsCustomHtml,
    showPrintModal,
    setShowPrintModal,
    handleHtmlChange,
    handleResyncHtmlFromForm,
    handleExportPdfClick,
    handleConfirmPrint,
    handleDownloadHtml,
  } = useDocumentExport({
    activeProfile,
    documentMode,
    lang,
    updateActiveProfile,
    showToast,
  });

  const atsReport = useAtsAnalysis({
    documentMode,
    activeHtml,
    pilotData: activeProfile.pilotData,
    targetKeywords: activeProfile.coverLetter.targetKeywords,
    lang,
  });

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

  const handleLangChange = useCallback(
    (nextLang: Language) => {
      if (nextLang === lang) return;
      void workspaceHandleLangChange(nextLang);
      if (nextLang === 'es' && !isTranslationsLoaded('es')) {
        void loadTranslations('es').then((esStrings) => {
          setI18nVersion((v) => v + 1);
          showToast(esStrings.toasts.languageChanged);
        });
      }
    },
    [lang, showToast, workspaceHandleLangChange]
  );

  const handleDocumentModeChange = useCallback(
    (nextMode: DocumentMode) => {
      setDocumentMode(nextMode);
      if (nextMode === 'cover-letter') {
        seedActiveCoverLetter();
      }
    },
    [seedActiveCoverLetter]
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
        onLoadPreset={(presetId) => {
          void handleLoadPreset(presetId);
        }}
        atsReport={atsReport}
        onOpenAtsInspector={() => {
          setRightTab('ats');
          setMobileView('ats');
        }}
        onExportPdf={handleExportPdfClick}
        onDownloadHtml={handleDownloadHtml}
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
          onSwitchProfile={(profileId) => handleSwitchProfile(profileId, documentMode)}
          onCreateProfile={(name, seedOption) => {
            void handleCreateProfile(name, seedOption, documentMode);
          }}
          onDuplicateProfile={handleDuplicateProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          onImportProfile={handleImportProfile}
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
