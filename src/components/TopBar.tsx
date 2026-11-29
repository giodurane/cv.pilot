import React, { useRef } from 'react';
import {
  Download,
  FileUp,
  Plane,
  Printer,
  ShieldAlert,
  ShieldCheck,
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportHtml(reader.result, file.name);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <header className="topbar">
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

      <div className="topbar-right">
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

        <button
          id="ats-score-pill"
          type="button"
          className={`ats-pill grade-${atsReport.grade}`}
          onClick={onOpenAtsInspector}
          title="Abrir diagnóstico completo de compatibilidad ATS"
        >
          {atsReport.errorCount > 0 ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
          <span className="mono">ATS {atsReport.score}/100</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".html,.htm"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        <button
          id="import-html-btn"
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInputRef.current?.click()}
          title="Importar un archivo .html propio para validar ATS y generar PDF"
        >
          <FileUp size={14} />
          <span>Importar HTML</span>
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

        <button
          id="export-pdf-btn"
          type="button"
          className="btn btn-primary"
          onClick={onExportPdf}
          title="Exportar PDF vectorial 100% seleccionable y compatible con ATS"
        >
          <Printer size={15} />
          <span>Exportar PDF (ATS)</span>
        </button>
      </div>
    </header>
  );
};
