import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { CoverLetterData, Language } from '../types/pilot';

interface CoverLetterFormProps {
  lang: Language;
  data: CoverLetterData;
  onChange: (next: CoverLetterData) => void;
  onGenerateFromProfile: () => void;
  isCustomHtml: boolean;
  onResyncHtmlFromForm: () => void;
}

export const CoverLetterForm: React.FC<CoverLetterFormProps> = ({
  lang,
  data,
  onChange,
  onGenerateFromProfile,
  isCustomHtml,
  onResyncHtmlFromForm,
}) => {
  const f = TRANSLATIONS[lang].form;
  const c = TRANSLATIONS[lang].coverLetter;

  const updateField = (field: keyof CoverLetterData, value: string) => {
    onChange({
      ...data,
      [field]: value,
    });
  };

  return (
    <div className="form-container">
      {isCustomHtml && (
        <div className="custom-html-notice">
          <span>{f.customHtmlNotice}</span>
          <button
            id="resync-cover-letter-from-form-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onResyncHtmlFromForm}
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>{f.syncHtmlBtn}</span>
          </button>
        </div>
      )}

      <div className="form-scroll">
        <div className="section-head-row" style={{ marginBottom: '14px' }}>
          <div>
            <h2 className="form-section-title">{c.title}</h2>
            <p className="form-section-desc" style={{ marginBottom: 0 }}>
              {c.desc}
            </p>
          </div>

          <button
            id="reset-cover-letter-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            title={c.generateFromProfileTitle}
            onClick={onGenerateFromProfile}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{c.generateFromProfileBtn}</span>
          </button>
        </div>

        <div className="field-grid">
          <div className="field">
            <label htmlFor="cl-recipientName">{c.recipientName}</label>
            <input
              id="cl-recipientName"
              type="text"
              className="input"
              value={data.recipientName}
              onChange={(e) => updateField('recipientName', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cl-companyName">{c.companyName}</label>
            <input
              id="cl-companyName"
              type="text"
              className="input"
              value={data.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cl-roleTitle">{c.roleTitle}</label>
            <input
              id="cl-roleTitle"
              type="text"
              className="input"
              value={data.roleTitle}
              onChange={(e) => updateField('roleTitle', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cl-location">{c.location}</label>
            <input
              id="cl-location"
              type="text"
              className="input"
              value={data.location}
              onChange={(e) => updateField('location', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cl-date">{c.date}</label>
            <input
              id="cl-date"
              type="text"
              className="input"
              value={data.date}
              onChange={(e) => updateField('date', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cl-signature">{c.signature}</label>
            <input
              id="cl-signature"
              type="text"
              className="input"
              value={data.signature}
              onChange={(e) => updateField('signature', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-subject">{c.subject}</label>
            <input
              id="cl-subject"
              type="text"
              className="input"
              value={data.subject}
              onChange={(e) => updateField('subject', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-salutation">{c.salutation}</label>
            <input
              id="cl-salutation"
              type="text"
              className="input"
              value={data.salutation}
              onChange={(e) => updateField('salutation', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-opening">{c.opening}</label>
            <textarea
              id="cl-opening"
              className="textarea"
              placeholder={c.openingPlaceholder}
              value={data.opening}
              onChange={(e) => updateField('opening', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-body">{c.body}</label>
            <textarea
              id="cl-body"
              className="textarea"
              style={{ minHeight: '140px' }}
              placeholder={c.bodyPlaceholder}
              value={data.body}
              onChange={(e) => updateField('body', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-closing">{c.closing}</label>
            <textarea
              id="cl-closing"
              className="textarea"
              value={data.closing}
              onChange={(e) => updateField('closing', e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="cl-targetKeywords">{c.targetKeywords}</label>
            <input
              id="cl-targetKeywords"
              type="text"
              className="input"
              value={data.targetKeywords}
              onChange={(e) => updateField('targetKeywords', e.target.value)}
            />
            <span className="csv-import-hint" style={{ margin: '2px 0 0' }}>
              {c.targetKeywordsHint}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
