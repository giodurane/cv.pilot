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
import { PILOT_PRESETS, TEMPLATES } from './data/presets';
import { TRANSLATIONS } from './i18n/translations';
import type {
  DensityMode,
  Language,
  LayoutOptions,
  LeftTab,
  PageFormat,
  PilotCVData,
  RightTab,
  TemplateId,
} from './types/pilot';
import {
  defaultSectionOrderForTemplate,
  renderPilotTemplate,
  syncKnownFieldsFromHtml,
} from './templates/renderTemplates';
import { analyzeHtmlForAts } from './utils/atsAnalyzer';
import { downloadHtmlFile, printHtmlToVectorPdf } from './utils/printPdf';
import { TopBar } from './components/TopBar';
import { PilotForm } from './components/PilotForm';
import { HtmlEditorPane } from './components/HtmlEditorPane';
import { PreviewPane } from './components/PreviewPane';
import { AtsInspectorPane } from './components/AtsInspectorPane';
import { PrintGuideModal } from './components/PrintGuideModal';

const STORAGE_KEY = 'cv-pilot:workspace:v3';
const SKIP_PRINT_GUIDE_KEY = 'cv-pilot:skip-print-guide';

interface PersistedState {
  lang: Language;
  pilotData: PilotCVData;
  templateId: TemplateId;
  pageFormat: PageFormat;
  htmlCode: string;
  isCustomHtml: boolean;
  activePresetId: string | null;
  layoutOptions: LayoutOptions;
}

function defaultLayoutForTemplate(templateId: TemplateId): LayoutOptions {
  return {
    density: 'standard',
    sectionOrder: defaultSectionOrderForTemplate(templateId),
    hiddenSections: [],
  };
}

function loadInitialState(): PersistedState {
  const defaultPreset = PILOT_PRESETS[0];
  const defaultLang: Language = 'en';
  const defaultLayout = defaultLayoutForTemplate(defaultPreset.recommendedTemplate);
  const fallback: PersistedState = {
    lang: defaultLang,
    pilotData: defaultPreset.data[defaultLang],
    templateId: defaultPreset.recommendedTemplate,
    pageFormat: defaultPreset.recommendedFormat,
    htmlCode: renderPilotTemplate(
      defaultPreset.recommendedTemplate,
      defaultPreset.data[defaultLang],
      defaultPreset.recommendedFormat,
      defaultLang,
      defaultLayout
    ),
    isCustomHtml: false,
    activePresetId: defaultPreset.id,
    layoutOptions: defaultLayout,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed.pilotData || !parsed.templateId || !parsed.pageFormat || !parsed.htmlCode) {
      return fallback;
    }
    const lang: Language = parsed.lang === 'es' ? 'es' : 'en';
    const layoutOptions: LayoutOptions = {
      density: parsed.layoutOptions?.density ?? 'standard',
      sectionOrder:
        parsed.layoutOptions?.sectionOrder && parsed.layoutOptions.sectionOrder.length > 0
          ? parsed.layoutOptions.sectionOrder
          : defaultSectionOrderForTemplate(parsed.templateId),
      hiddenSections: parsed.layoutOptions?.hiddenSections ?? [],
    };
    return {
      lang,
      pilotData: parsed.pilotData,
      templateId: parsed.templateId,
      pageFormat: parsed.pageFormat,
      htmlCode: parsed.htmlCode,
      isCustomHtml: Boolean(parsed.isCustomHtml),
      activePresetId: parsed.activePresetId ?? null,
      layoutOptions,
    };
  } catch {
    return fallback;
  }
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [lang, setLang] = useState<Language>(initial.lang);
  const [pilotData, setPilotData] = useState<PilotCVData>(initial.pilotData);
  const [templateId, setTemplateId] = useState<TemplateId>(initial.templateId);
  const [pageFormat, setPageFormat] = useState<PageFormat>(initial.pageFormat);
  const [htmlCode, setHtmlCode] = useState<string>(initial.htmlCode);
  const [isCustomHtml, setIsCustomHtml] = useState<boolean>(initial.isCustomHtml);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.activePresetId);
  const [layoutOptions, setLayoutOptions] = useState<LayoutOptions>(initial.layoutOptions);

  const [leftTab, setLeftTab] = useState<LeftTab>('form');
  const [rightTab, setRightTab] = useState<RightTab>('preview');
  const [mobileView, setMobileView] = useState<'form' | 'html' | 'preview' | 'ats' | 'plaintext'>(
    'preview'
  );
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      const state: PersistedState = {
        lang,
        pilotData,
        templateId,
        pageFormat,
        htmlCode,
        isCustomHtml,
        activePresetId,
        layoutOptions,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [activePresetId, htmlCode, isCustomHtml, lang, layoutOptions, pageFormat, pilotData, templateId]);

  // Live ATS validation report
  const atsReport = useMemo(() => analyzeHtmlForAts(htmlCode, lang), [htmlCode, lang]);

  const handleLangChange = useCallback(
    (nextLang: Language) => {
      if (nextLang === lang) return;

      let nextData = pilotData;

      // If the user hasn't customized the active preset data, swap smoothly to the preset's translated version
      if (activePresetId) {
        const preset = PILOT_PRESETS.find((p) => p.id === activePresetId);
        if (preset && JSON.stringify(pilotData) === JSON.stringify(preset.data[lang])) {
          nextData = preset.data[nextLang];
          setPilotData(nextData);
        }
      }

      setLang(nextLang);

      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, nextData, pageFormat, nextLang, layoutOptions));
      }

      showToast(TRANSLATIONS[nextLang].toasts.languageChanged);
    },
    [activePresetId, isCustomHtml, lang, layoutOptions, pageFormat, pilotData, showToast, templateId]
  );

  const handleFormChange = useCallback(
    (nextData: PilotCVData) => {
      setPilotData(nextData);
      setActivePresetId(null);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, nextData, pageFormat, lang, layoutOptions));
      }
    },
    [isCustomHtml, lang, layoutOptions, pageFormat, templateId]
  );

  const handleLayoutChange = useCallback(
    (nextLayout: LayoutOptions) => {
      setLayoutOptions(nextLayout);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, pilotData, pageFormat, lang, nextLayout));
      }
    },
    [isCustomHtml, lang, pageFormat, pilotData, templateId]
  );

  const handleDensityChange = useCallback(
    (nextDensity: DensityMode) => {
      const nextLayout: LayoutOptions = { ...layoutOptions, density: nextDensity };
      setLayoutOptions(nextLayout);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, pilotData, pageFormat, lang, nextLayout));
      }
    },
    [isCustomHtml, lang, layoutOptions, pageFormat, pilotData, templateId]
  );

  const handleResetSectionOrder = useCallback(() => {
    const nextLayout: LayoutOptions = {
      ...layoutOptions,
      sectionOrder: defaultSectionOrderForTemplate(templateId),
      hiddenSections: [],
    };
    setLayoutOptions(nextLayout);
    if (!isCustomHtml) {
      setHtmlCode(renderPilotTemplate(templateId, pilotData, pageFormat, lang, nextLayout));
    }
  }, [isCustomHtml, lang, layoutOptions, pageFormat, pilotData, templateId]);

  const handleHtmlChange = useCallback((nextHtml: string) => {
    setHtmlCode(nextHtml);
    setIsCustomHtml(true);

    // Lightweight reverse sync for tagged fields so form stays aligned when editing inline text
    setPilotData((prev) => {
      const synced = syncKnownFieldsFromHtml(nextHtml, prev);
      if (synced) {
        setActivePresetId(null);
        return synced;
      }
      return prev;
    });
  }, []);

  const handleResyncHtmlFromForm = useCallback(() => {
    setHtmlCode(renderPilotTemplate(templateId, pilotData, pageFormat, lang, layoutOptions));
    setIsCustomHtml(false);
    showToast(t.toasts.syncedFromForm);
  }, [lang, layoutOptions, pageFormat, pilotData, showToast, t.toasts.syncedFromForm, templateId]);

  const handleTemplateChange = useCallback(
    (nextTemplateId: TemplateId) => {
      const meta = TEMPLATES.find((tpl) => tpl.id === nextTemplateId);
      const nextFormat = meta?.defaultPageFormat ?? pageFormat;
      const isDefaultOrder =
        JSON.stringify(layoutOptions.sectionOrder) ===
        JSON.stringify(defaultSectionOrderForTemplate(templateId));
      const nextLayout: LayoutOptions = isDefaultOrder
        ? { ...layoutOptions, sectionOrder: defaultSectionOrderForTemplate(nextTemplateId) }
        : layoutOptions;

      setTemplateId(nextTemplateId);
      setPageFormat(nextFormat);
      setLayoutOptions(nextLayout);
      setHtmlCode(renderPilotTemplate(nextTemplateId, pilotData, nextFormat, lang, nextLayout));
      setIsCustomHtml(false);
      showToast(t.toasts.templateApplied(meta?.name[lang] ?? nextTemplateId));
    },
    [lang, layoutOptions, pageFormat, pilotData, showToast, t.toasts, templateId]
  );

  const handlePageFormatChange = useCallback(
    (nextFormat: PageFormat) => {
      setPageFormat(nextFormat);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, pilotData, nextFormat, lang, layoutOptions));
      } else {
        const cssSize = nextFormat === 'Letter' ? 'letter' : 'A4';
        setHtmlCode((prev) =>
          prev.replace(/(@page\s*\{[^}]*size\s*:\s*)(A4|letter)/i, `$1${cssSize}`)
        );
      }
    },
    [isCustomHtml, lang, layoutOptions, pilotData, templateId]
  );

  const handleLoadPreset = useCallback(
    (presetId: string) => {
      const preset = PILOT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const localizedData = preset.data[lang];
      const nextLayout = defaultLayoutForTemplate(preset.recommendedTemplate);
      setPilotData(localizedData);
      setActivePresetId(preset.id);
      setTemplateId(preset.recommendedTemplate);
      setPageFormat(preset.recommendedFormat);
      setLayoutOptions(nextLayout);
      setHtmlCode(
        renderPilotTemplate(
          preset.recommendedTemplate,
          localizedData,
          preset.recommendedFormat,
          lang,
          nextLayout
        )
      );
      setIsCustomHtml(false);
      showToast(t.toasts.presetLoaded(preset.label[lang]));
    },
    [lang, showToast, t.toasts]
  );

  const triggerPdfPrint = useCallback(() => {
    const filename = pilotData.personal.fullName
      ? `${pilotData.personal.fullName} - Pilot CV ATS`
      : lang === 'en'
        ? 'Pilot Resume ATS'
        : 'CV Piloto ATS';
    printHtmlToVectorPdf(htmlCode, pageFormat, filename);
  }, [htmlCode, lang, pageFormat, pilotData.personal.fullName]);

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
    downloadHtmlFile(htmlCode, pilotData.personal.fullName || 'cv-piloto-ats');
    showToast(t.toasts.htmlDownloaded);
  }, [htmlCode, pilotData.personal.fullName, showToast, t.toasts.htmlDownloaded]);

  const handleImportHtml = useCallback(
    (importedHtml: string, filename: string) => {
      setHtmlCode(importedHtml);
      setIsCustomHtml(true);
      setActivePresetId(null);
      setLeftTab('html');
      setRightTab('preview');
      setMobileView('html');
      showToast(t.toasts.htmlImported(filename));
    },
    [showToast, t.toasts]
  );

  const atsBadgeClass =
    atsReport.errorCount > 0 ? 'error' : atsReport.warningCount > 0 ? 'warn' : 'pass';
  const isMobileLeftActive = mobileView === 'form' || mobileView === 'html';

  return (
    <div className="app-shell">
      <TopBar
        lang={lang}
        onLangChange={handleLangChange}
        templateId={templateId}
        onTemplateChange={handleTemplateChange}
        pageFormat={pageFormat}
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
          className={`tab-btn ${mobileView === 'preview' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('preview')}
        >
          <Eye size={14} />
          <span>{t.tabs.preview}</span>
        </button>
        <button
          id="mtab-form"
          type="button"
          className={`tab-btn ${mobileView === 'form' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('form')}
        >
          <SlidersHorizontal size={14} />
          <span>{t.tabs.form}</span>
        </button>
        <button
          id="mtab-html"
          type="button"
          className={`tab-btn ${mobileView === 'html' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('html')}
        >
          <Code2 size={14} />
          <span>{t.tabs.html}</span>
        </button>
        <button
          id="mtab-ats"
          type="button"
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
          aria-label={t.tabs.formFull}
        >
          <div className="pane-header desktop-pane-header">
            <div className="tab-bar" role="tablist">
              <button
                id="tab-form"
                role="tab"
                type="button"
                aria-selected={leftTab === 'form'}
                className={`tab-btn ${leftTab === 'form' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('form')}
              >
                <SlidersHorizontal size={14} />
                <span>{t.tabs.formFull}</span>
              </button>
              <button
                id="tab-html"
                role="tab"
                type="button"
                aria-selected={leftTab === 'html'}
                className={`tab-btn ${leftTab === 'html' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('html')}
              >
                <Code2 size={14} />
                <span>{t.tabs.htmlFull}</span>
              </button>
            </div>

            <div className={`sync-badge ${isCustomHtml ? 'custom' : 'synced'}`}>
              {isCustomHtml ? <PencilLine size={12} /> : <CheckCircle2 size={12} />}
              <span>{isCustomHtml ? t.tabs.customHtml : t.tabs.synced}</span>
            </div>
          </div>

          {leftTab === 'form' ? (
            <PilotForm
              lang={lang}
              data={pilotData}
              onChange={handleFormChange}
              layoutOptions={layoutOptions}
              onLayoutChange={handleLayoutChange}
              onResetSectionOrder={handleResetSectionOrder}
              onNotify={showToast}
              isCustomHtml={isCustomHtml}
              onResyncHtmlFromForm={handleResyncHtmlFromForm}
            />
          ) : (
            <HtmlEditorPane
              lang={lang}
              value={htmlCode}
              onChange={handleHtmlChange}
              isCustomHtml={isCustomHtml}
              onResyncFromForm={handleResyncHtmlFromForm}
            />
          )}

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
            <div className="tab-bar" role="tablist">
              <button
                id="tab-preview"
                role="tab"
                type="button"
                aria-selected={rightTab === 'preview'}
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
                className={`tab-btn ${rightTab === 'plaintext' ? 'active' : ''}`}
                onClick={() => handleSelectMobileView('plaintext')}
              >
                <FileText size={14} />
                <span>{t.tabs.plaintextFull}</span>
              </button>
            </div>
          </div>

          {rightTab === 'preview' && (
            <PreviewPane
              lang={lang}
              html={htmlCode}
              pageFormat={pageFormat}
              density={layoutOptions.density}
              onDensityChange={handleDensityChange}
            />
          )}
          {rightTab === 'ats' && <AtsInspectorPane lang={lang} report={atsReport} mode="ats" />}
          {rightTab === 'plaintext' && (
            <AtsInspectorPane lang={lang} report={atsReport} mode="plaintext" />
          )}
        </section>
      </main>

      {showPrintModal && (
        <PrintGuideModal
          lang={lang}
          pageFormat={pageFormat}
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
