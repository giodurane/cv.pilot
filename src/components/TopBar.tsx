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

const TemplateSelect: React.FC<{
  id: string;
  lang: Language;
  value: TemplateId;
  fullWidth?: boolean;
  onSelect: (id: TemplateId) => void;
}> = ({ id, lang, value, fullWidth, onSelect }) => (
  <select
    id={id}
    className="select-input"
    style={fullWidth ? { width: '100%' } : undefined}
    value={value}
    onChange={(e) => onSelect(e.target.value as TemplateId)}
  >
    {TEMPLATES.map((tpl) => (
      <option key={tpl.id} value={tpl.id}>
        {tpl.shortName[lang]} ({tpl.region[lang]})
      </option>
    ))}
  </select>
);

const PresetSelect: React.FC<{
  id: string;
  lang: Language;
  placeholder: string;
  fullWidth?: boolean;
  onSelect: (presetId: string) => void;
}> = ({ id, lang, placeholder, fullWidth, onSelect }) => (
  <select
    id={id}
    className="select-input"
    style={fullWidth ? { width: '100%' } : undefined}
    defaultValue=""
    onChange={(e) => {
      if (e.target.value) {
        onSelect(e.target.value);
        e.target.value = '';
      }
    }}
  >
    <option value="" disabled>
      {placeholder}
    </option>
    {PILOT_PRESETS.map((preset) => (
      <option key={preset.id} value={preset.id}>
        {preset.label[lang]}
      </option>
    ))}
  </select>
);

const PageFormatToggle: React.FC<{
  idPrefix: string;
  ariaLabel: string;
  pageFormat: PageFormat;
  onChange: (format: PageFormat) => void;
}> = ({ idPrefix, ariaLabel, pageFormat, onChange }) => (
  <div className="segmented" role="group" aria-label={ariaLabel}>
    <button
      id={`${idPrefix}-a4-btn`}
      type="button"
      className={`segmented-btn ${pageFormat === 'A4' ? 'active' : ''}`}
      onClick={() => onChange('A4')}
      title="A4 (210 × 297 mm — EASA / International)"
    >
      A4
    </button>
    <button
      id={`${idPrefix}-letter-btn`}
      type="button"
      className={`segmented-btn ${pageFormat === 'Letter' ? 'active' : ''}`}
      onClick={() => onChange('Letter')}
      title="US Letter (8.5 × 11 in — FAA / North America)"
    >
      Letter
    </button>
  </div>
);

const LanguageToggle: React.FC<{
  idPrefix: string;
  ariaLabel: string;
  className?: string;
  showGlobe?: boolean;
  lang: Language;
  onChange: (lang: Language) => void;
}> = ({ idPrefix, ariaLabel, className, showGlobe, lang, onChange }) => (
  <div className={`segmented ${className ?? ''}`.trim()} role="group" aria-label={ariaLabel}>
    <button
      id={`${idPrefix}-en-btn`}
      type="button"
      className={`segmented-btn ${lang === 'en' ? 'active' : ''}`}
      onClick={() => onChange('en')}
      title="English"
    >
      {showGlobe && <Globe size={11} style={{ marginRight: '3px', verticalAlign: '-1px' }} />}
      EN
    </button>
    <button
      id={`${idPrefix}-es-btn`}
      type="button"
      className={`segmented-btn ${lang === 'es' ? 'active' : ''}`}
      onClick={() => onChange('es')}
      title="Español"
    >
      ES
    </button>
  </div>
);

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
              <TemplateSelect
                id="template-select"
                lang={lang}
                value={templateId}
                onSelect={onTemplateChange}
              />
            </div>

            <div className="control-group">
              <label htmlFor="preset-select" className="control-label">
                {t.topbar.sample}
              </label>
              <PresetSelect
                id="preset-select"
                lang={lang}
                placeholder={t.topbar.loadSamplePlaceholder}
                onSelect={onLoadPreset}
              />
            </div>
          </div>
        </div>

        <div className="topbar-right">
          <LanguageToggle
            idPrefix="lang"
            ariaLabel={t.topbar.languageAria}
            className="lang-segmented"
            lang={lang}
            onChange={onLangChange}
          />

          <div className="desktop-controls">
            <PageFormatToggle
              idPrefix="format"
              ariaLabel={t.topbar.pageFormatAria}
              pageFormat={pageFormat}
              onChange={onPageFormatChange}
            />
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
              <TemplateSelect
                id="mobile-template-select"
                lang={lang}
                value={templateId}
                fullWidth
                onSelect={(id) => {
                  onTemplateChange(id);
                  setMobileMenuOpen(false);
                }}
              />
            </div>

            <div className="field">
              <label htmlFor="mobile-preset-select">{t.topbar.mobilePresetLabel}</label>
              <PresetSelect
                id="mobile-preset-select"
                lang={lang}
                placeholder={t.topbar.chooseProfile}
                fullWidth
                onSelect={(id) => {
                  onLoadPreset(id);
                  setMobileMenuOpen(false);
                }}
              />
            </div>
          </div>

          <div className="mobile-drawer-actions">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <PageFormatToggle
                idPrefix="mobile-format"
                ariaLabel={t.topbar.pageFormatAria}
                pageFormat={pageFormat}
                onChange={onPageFormatChange}
              />
              <LanguageToggle
                idPrefix="mobile-lang"
                ariaLabel={t.topbar.mobileLanguageLabel}
                showGlobe
                lang={lang}
                onChange={onLangChange}
              />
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
