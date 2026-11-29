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
import type { LeftTab, PageFormat, PilotCVData, RightTab, TemplateId } from './types/pilot';
import { renderPilotTemplate, syncKnownFieldsFromHtml } from './templates/renderTemplates';
import { analyzeHtmlForAts } from './utils/atsAnalyzer';
import { downloadHtmlFile, printHtmlToVectorPdf } from './utils/printPdf';
import { TopBar } from './components/TopBar';
import { PilotForm } from './components/PilotForm';
import { HtmlEditorPane } from './components/HtmlEditorPane';
import { PreviewPane } from './components/PreviewPane';
import { AtsInspectorPane } from './components/AtsInspectorPane';
import { PrintGuideModal } from './components/PrintGuideModal';

const STORAGE_KEY = 'cv-pilot:workspace:v1';
const SKIP_PRINT_GUIDE_KEY = 'cv-pilot:skip-print-guide';

interface PersistedState {
  pilotData: PilotCVData;
  templateId: TemplateId;
  pageFormat: PageFormat;
  htmlCode: string;
  isCustomHtml: boolean;
}

function loadInitialState(): PersistedState {
  const defaultPreset = PILOT_PRESETS[0];
  const fallback: PersistedState = {
    pilotData: defaultPreset.data,
    templateId: defaultPreset.recommendedTemplate,
    pageFormat: defaultPreset.recommendedFormat,
    htmlCode: renderPilotTemplate(
      defaultPreset.recommendedTemplate,
      defaultPreset.data,
      defaultPreset.recommendedFormat
    ),
    isCustomHtml: false,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed.pilotData || !parsed.templateId || !parsed.pageFormat || !parsed.htmlCode) {
      return fallback;
    }
    return {
      pilotData: parsed.pilotData,
      templateId: parsed.templateId,
      pageFormat: parsed.pageFormat,
      htmlCode: parsed.htmlCode,
      isCustomHtml: Boolean(parsed.isCustomHtml),
    };
  } catch {
    return fallback;
  }
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [pilotData, setPilotData] = useState<PilotCVData>(initial.pilotData);
  const [templateId, setTemplateId] = useState<TemplateId>(initial.templateId);
  const [pageFormat, setPageFormat] = useState<PageFormat>(initial.pageFormat);
  const [htmlCode, setHtmlCode] = useState<string>(initial.htmlCode);
  const [isCustomHtml, setIsCustomHtml] = useState<boolean>(initial.isCustomHtml);

  const [leftTab, setLeftTab] = useState<LeftTab>('form');
  const [rightTab, setRightTab] = useState<RightTab>('preview');
  const [mobileView, setMobileView] = useState<'form' | 'html' | 'preview' | 'ats' | 'plaintext'>('preview');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      const state: PersistedState = {
        pilotData,
        templateId,
        pageFormat,
        htmlCode,
        isCustomHtml,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [pilotData, templateId, pageFormat, htmlCode, isCustomHtml]);

  // Live ATS validation report
  const atsReport = useMemo(() => analyzeHtmlForAts(htmlCode), [htmlCode]);

  const handleFormChange = useCallback(
    (nextData: PilotCVData) => {
      setPilotData(nextData);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, nextData, pageFormat));
      }
    },
    [isCustomHtml, pageFormat, templateId]
  );

  const handleHtmlChange = useCallback((nextHtml: string) => {
    setHtmlCode(nextHtml);
    setIsCustomHtml(true);

    // Lightweight reverse sync for tagged fields so form stays aligned when editing inline text
    setPilotData((prev) => syncKnownFieldsFromHtml(nextHtml, prev) ?? prev);
  }, []);

  const handleResyncHtmlFromForm = useCallback(() => {
    setHtmlCode(renderPilotTemplate(templateId, pilotData, pageFormat));
    setIsCustomHtml(false);
    showToast('HTML sincronizado con los datos del formulario');
  }, [pageFormat, pilotData, showToast, templateId]);

  const handleTemplateChange = useCallback(
    (nextTemplateId: TemplateId) => {
      const meta = TEMPLATES.find((t) => t.id === nextTemplateId);
      const nextFormat = meta?.defaultPageFormat ?? pageFormat;
      setTemplateId(nextTemplateId);
      setPageFormat(nextFormat);
      setHtmlCode(renderPilotTemplate(nextTemplateId, pilotData, nextFormat));
      setIsCustomHtml(false);
      showToast(`Plantilla aplicada: ${meta?.name ?? nextTemplateId}`);
    },
    [pageFormat, pilotData, showToast]
  );

  const handlePageFormatChange = useCallback(
    (nextFormat: PageFormat) => {
      setPageFormat(nextFormat);
      if (!isCustomHtml) {
        setHtmlCode(renderPilotTemplate(templateId, pilotData, nextFormat));
      } else {
        // Update @page size in custom HTML if present
        const cssSize = nextFormat === 'Letter' ? 'letter' : 'A4';
        setHtmlCode((prev) =>
          prev.replace(/(@page\s*\{[^}]*size\s*:\s*)(A4|letter)/i, `$1${cssSize}`)
        );
      }
    },
    [isCustomHtml, pilotData, templateId]
  );

  const handleLoadPreset = useCallback(
    (presetId: string) => {
      const preset = PILOT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setPilotData(preset.data);
      setTemplateId(preset.recommendedTemplate);
      setPageFormat(preset.recommendedFormat);
      setHtmlCode(
        renderPilotTemplate(preset.recommendedTemplate, preset.data, preset.recommendedFormat)
      );
      setIsCustomHtml(false);
      showToast(`Perfil cargado: ${preset.label}`);
    },
    [showToast]
  );

  const triggerPdfPrint = useCallback(() => {
    const filename = pilotData.personal.fullName
      ? `${pilotData.personal.fullName} - Pilot CV ATS`
      : 'CV Piloto ATS';
    printHtmlToVectorPdf(htmlCode, pageFormat, filename);
  }, [htmlCode, pageFormat, pilotData.personal.fullName]);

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
    showToast('Archivo .html descargado');
  }, [htmlCode, pilotData.personal.fullName, showToast]);

  const handleImportHtml = useCallback(
    (importedHtml: string, filename: string) => {
      setHtmlCode(importedHtml);
      setIsCustomHtml(true);
      setLeftTab('html');
      setRightTab('preview');
      setMobileView('html');
      showToast(`HTML importado: ${filename}`);
    },
    [showToast]
  );

  const atsBadgeClass =
    atsReport.errorCount > 0 ? 'error' : atsReport.warningCount > 0 ? 'warn' : 'pass';
  const isMobileLeftActive = mobileView === 'form' || mobileView === 'html';

  return (
    <div className="app-shell">
      <TopBar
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
      <nav className="mobile-tab-strip" aria-label="Navegación principal móvil">
        <button
          id="mtab-preview"
          type="button"
          className={`tab-btn ${mobileView === 'preview' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('preview')}
        >
          <Eye size={14} />
          <span>Vista Previa</span>
        </button>
        <button
          id="mtab-form"
          type="button"
          className={`tab-btn ${mobileView === 'form' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('form')}
        >
          <SlidersHorizontal size={14} />
          <span>Formulario</span>
        </button>
        <button
          id="mtab-html"
          type="button"
          className={`tab-btn ${mobileView === 'html' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('html')}
        >
          <Code2 size={14} />
          <span>HTML</span>
        </button>
        <button
          id="mtab-ats"
          type="button"
          className={`tab-btn ${mobileView === 'ats' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('ats')}
        >
          <ShieldCheck size={14} />
          <span>ATS</span>
          <span className={`tab-badge ${atsBadgeClass}`}>{atsReport.score}</span>
        </button>
        <button
          id="mtab-plaintext"
          type="button"
          className={`tab-btn ${mobileView === 'plaintext' ? 'active' : ''}`}
          onClick={() => handleSelectMobileView('plaintext')}
        >
          <FileText size={14} />
          <span>Texto ATS</span>
        </button>
      </nav>

      <main className="workspace">
        {/* LEFT PANE: DUAL FORM + HTML CODE EDITOR */}
        <section
          className={`pane pane-left ${isMobileLeftActive ? 'mobile-active' : 'mobile-hidden'}`}
          aria-label="Editor de contenido y HTML"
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
                <span>Formulario Piloto</span>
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
                <span>Editor HTML</span>
              </button>
            </div>

            <div className={`sync-badge ${isCustomHtml ? 'custom' : 'synced'}`}>
              {isCustomHtml ? <PencilLine size={12} /> : <CheckCircle2 size={12} />}
              <span>{isCustomHtml ? 'HTML personalizado' : 'Sincronizado'}</span>
            </div>
          </div>

          {leftTab === 'form' ? (
            <PilotForm
              data={pilotData}
              onChange={handleFormChange}
              isCustomHtml={isCustomHtml}
              onResyncHtmlFromForm={handleResyncHtmlFromForm}
            />
          ) : (
            <HtmlEditorPane
              value={htmlCode}
              onChange={handleHtmlChange}
              isCustomHtml={isCustomHtml}
              onResyncFromForm={handleResyncHtmlFromForm}
            />
          )}
        </section>

        {/* RIGHT PANE: LIVE PREVIEW + ATS VALIDATOR + PLAIN TEXT VIEW */}
        <section
          className={`pane pane-right ${!isMobileLeftActive ? 'mobile-active' : 'mobile-hidden'}`}
          aria-label="Vista previa y diagnóstico ATS"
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
                <span>Vista Previa PDF</span>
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
                <span>Validador ATS</span>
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
                <span>Así lo lee un ATS</span>
              </button>
            </div>
          </div>

          {rightTab === 'preview' && <PreviewPane html={htmlCode} pageFormat={pageFormat} />}
          {rightTab === 'ats' && <AtsInspectorPane report={atsReport} mode="ats" />}
          {rightTab === 'plaintext' && <AtsInspectorPane report={atsReport} mode="plaintext" />}
        </section>
      </main>

      {showPrintModal && (
        <PrintGuideModal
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
