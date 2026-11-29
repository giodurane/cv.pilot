import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileUp,
  Plane,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { PILOT_PRESETS, TEMPLATES } from '../data/presets';
import type { AtsReport, PageFormat, TemplateId } from '../types/pilot';

interface TopBarProps {
  templateId: TemplateId;
  onTemplateChange: (id: TemplateId) => void;
  pageFormat: PageFormat;
  onPageFormatChange: (format: PageFormat) => void;
  onLoadPreset: (presetId: string) => void;
  atsReport: AtsReport;
  onOpenAtsInspector: () => void;
  onExportPdf: () => void;
  onDownloadHtml: () => void;
  onImportHtml: (html: string, filename: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  templateId,
  onTemplateChange,
  pageFormat,
  onPageFormatChange,
  onLoadPreset,
  atsReport,
  onOpenAtsInspector,
  onExportPdf,
  onDownloadHtml,
  onImportHtml,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportHtml(reader.result, file.name);
        setMobileMenuOpen(false);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Plane size={17} strokeWidth={2.2} />
            </div>
            <div className="brand-text">
              <span className="brand-name">
                cv<span>.pilot</span>
              </span>
              <span className="brand-sub">Editor ATS de Aviación</span>
            </div>
          </div>

          <div className="desktop-controls">
            <div className="control-group">
              <label htmlFor="template-select" className="control-label">
                Plantilla
              </label>
              <select
                id="template-select"
                className="select-input"
                value={templateId}
                onChange={(e) => onTemplateChange(e.target.value as TemplateId)}
              >
                {TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.shortName} ({tpl.region})
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="preset-select" className="control-label">
                Ejemplo
              </label>
              <select
                id="preset-select"
                className="select-input"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    onLoadPreset(e.target.value);
                    e.target.value = '';
                  }
                }}
              >
                <option value="" disabled>
                  Cargar perfil piloto...
                </option>
                {PILOT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="topbar-right">
          <div className="desktop-controls">
            <div className="segmented" role="group" aria-label="Formato de página">
              <button
                id="format-a4-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'A4' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('A4')}
                title="Formato A4 (210 × 297 mm — EASA / Internacional)"
              >
                A4
              </button>
              <button
                id="format-letter-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'Letter' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('Letter')}
                title="US Letter (8.5 × 11 in — FAA / Norteamérica)"
              >
                Letter
              </button>
            </div>
          </div>

          <button
            id="ats-score-pill"
            type="button"
            className={`ats-pill grade-${atsReport.grade}`}
            onClick={onOpenAtsInspector}
            title="Abrir diagnóstico completo de compatibilidad ATS"
          >
            {atsReport.errorCount > 0 ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
            <span className="mono">ATS {atsReport.score}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <div className="desktop-controls">
            <button
              id="import-html-btn"
              type="button"
              className="btn btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              title="Importar un archivo .html propio para validar ATS y generar PDF"
            >
              <FileUp size={14} />
              <span>Importar</span>
            </button>

            <button
              id="download-html-btn"
              type="button"
              className="btn btn-secondary"
              onClick={onDownloadHtml}
              title="Descargar el código HTML limpio"
            >
              <Download size={14} />
              <span>.HTML</span>
            </button>
          </div>

          <button
            id="mobile-options-btn"
            type="button"
            className="btn btn-secondary mobile-only-btn"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-options-drawer"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <Sliders size={14} />
            <span className="hide-xs">Opciones</span>
            {mobileMenuOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <button
            id="export-pdf-btn"
            type="button"
            className="btn btn-primary"
            onClick={onExportPdf}
            title="Exportar PDF vectorial 100% seleccionable y compatible con ATS"
          >
            <Printer size={15} />
            <span className="export-pdf-label-desktop">Exportar PDF (ATS)</span>
            <span className="export-pdf-label-mobile">PDF</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-options-drawer" className="mobile-drawer">
          <div className="mobile-drawer-grid">
            <div className="field">
              <label htmlFor="mobile-template-select">Plantilla ATS</label>
              <select
                id="mobile-template-select"
                className="select-input"
                style={{ width: '100%' }}
                value={templateId}
                onChange={(e) => {
                  onTemplateChange(e.target.value as TemplateId);
                  setMobileMenuOpen(false);
                }}
              >
                {TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.shortName} ({tpl.region})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="mobile-preset-select">Cargar perfil ejemplo</label>
              <select
                id="mobile-preset-select"
                className="select-input"
                style={{ width: '100%' }}
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    onLoadPreset(e.target.value);
                    e.target.value = '';
                    setMobileMenuOpen(false);
                  }
                }}
              >
                <option value="" disabled>
                  Elegir perfil...
                </option>
                {PILOT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mobile-drawer-actions">
            <div className="segmented" role="group" aria-label="Formato de página móvil">
              <button
                id="mobile-format-a4-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'A4' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('A4')}
              >
                A4
              </button>
              <button
                id="mobile-format-letter-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'Letter' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('Letter')}
              >
                Letter
              </button>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                id="mobile-import-html-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp size={13} />
                <span>Importar</span>
              </button>
              <button
                id="mobile-download-html-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onDownloadHtml();
                  setMobileMenuOpen(false);
                }}
              >
                <Download size={13} />
                <span>.HTML</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
