import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileUp,
  Globe,
  Plane,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { PILOT_PRESETS, TEMPLATES } from '../data/presets';
import { TRANSLATIONS } from '../i18n/translations';
import type { AtsReport, Language, PageFormat, TemplateId } from '../types/pilot';

interface TopBarProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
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
  lang,
  onLangChange,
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
  const t = TRANSLATIONS[lang];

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
              <span className="brand-sub">{t.brandSub}</span>
            </div>
          </div>

          <div className="desktop-controls">
            <div className="control-group">
              <label htmlFor="template-select" className="control-label">
                {t.topbar.template}
              </label>
              <select
                id="template-select"
                className="select-input"
                value={templateId}
                onChange={(e) => onTemplateChange(e.target.value as TemplateId)}
              >
                {TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.shortName[lang]} ({tpl.region[lang]})
                  </option>
                ))}
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="preset-select" className="control-label">
                {t.topbar.sample}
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
                  {t.topbar.loadSamplePlaceholder}
                </option>
                {PILOT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="topbar-right">
          {/* Language ES / EN Switcher — always accessible */}
          <div className="segmented lang-segmented" role="group" aria-label={t.topbar.languageAria}>
            <button
              id="lang-es-btn"
              type="button"
              className={`segmented-btn ${lang === 'es' ? 'active' : ''}`}
              onClick={() => onLangChange('es')}
              title="Español"
            >
              ES
            </button>
            <button
              id="lang-en-btn"
              type="button"
              className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => onLangChange('en')}
              title="English"
            >
              EN
            </button>
          </div>

          <div className="desktop-controls">
            <div className="segmented" role="group" aria-label={t.topbar.pageFormatAria}>
              <button
                id="format-a4-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'A4' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('A4')}
                title="A4 (210 × 297 mm — EASA / International)"
              >
                A4
              </button>
              <button
                id="format-letter-btn"
                type="button"
                className={`segmented-btn ${pageFormat === 'Letter' ? 'active' : ''}`}
                onClick={() => onPageFormatChange('Letter')}
                title="US Letter (8.5 × 11 in — FAA / North America)"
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
            title={t.topbar.atsTooltip}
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
              title={t.topbar.importTitle}
            >
              <FileUp size={14} />
              <span>{t.topbar.import}</span>
            </button>

            <button
              id="download-html-btn"
              type="button"
              className="btn btn-secondary"
              onClick={onDownloadHtml}
              title={t.topbar.downloadHtmlTitle}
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
            <span className="hide-xs">{t.topbar.options}</span>
            {mobileMenuOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <button
            id="export-pdf-btn"
            type="button"
            className="btn btn-primary"
            onClick={onExportPdf}
            title={t.topbar.exportPdfTitle}
          >
            <Printer size={15} />
            <span className="export-pdf-label-desktop">{t.topbar.exportPdfDesktop}</span>
            <span className="export-pdf-label-mobile">{t.topbar.exportPdfMobile}</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-options-drawer" className="mobile-drawer">
          <div className="mobile-drawer-grid">
            <div className="field">
              <label htmlFor="mobile-template-select">{t.topbar.mobileTemplateLabel}</label>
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
                    {tpl.shortName[lang]} ({tpl.region[lang]})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="mobile-preset-select">{t.topbar.mobilePresetLabel}</label>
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
                  {t.topbar.chooseProfile}
                </option>
                {PILOT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label[lang]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mobile-drawer-actions">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div className="segmented" role="group" aria-label={t.topbar.pageFormatAria}>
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

              <div className="segmented" role="group" aria-label={t.topbar.mobileLanguageLabel}>
                <button
                  id="mobile-lang-es-btn"
                  type="button"
                  className={`segmented-btn ${lang === 'es' ? 'active' : ''}`}
                  onClick={() => onLangChange('es')}
                >
                  <Globe size={11} style={{ marginRight: '3px', verticalAlign: '-1px' }} />
                  ES
                </button>
                <button
                  id="mobile-lang-en-btn"
                  type="button"
                  className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => onLangChange('en')}
                >
                  EN
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                id="mobile-import-html-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp size={13} />
                <span>{t.topbar.import}</span>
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
