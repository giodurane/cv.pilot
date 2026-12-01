import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, PageFormat } from '../types/pilot';

interface PrintGuideModalProps {
  lang: Language;
  pageFormat: PageFormat;
  onConfirmPrint: (skipFuture: boolean) => void;
  onClose: () => void;
}

export const PrintGuideModal: React.FC<PrintGuideModalProps> = ({
  lang,
  pageFormat,
  onConfirmPrint,
  onClose,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const m = TRANSLATIONS[lang].printModal;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="print-guide-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="print-guide-title">{m.title}</h2>
          <button type="button" className="btn-danger-ghost" onClick={onClose} aria-label={m.close}>
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          {m.introBefore}
          <strong>{m.introStrong}</strong>
          {m.introAfter}
        </p>

        <ol className="modal-steps">
          <li>
            {m.step1Before}
            <strong>{m.step1Strong1}</strong>
            {m.step1Mid}
            <strong>{m.step1Strong2}</strong>
            {m.step1After}
          </li>
          <li>
            {m.step2Before}
            <strong>{pageFormat === 'Letter' ? 'US Letter' : 'A4'}</strong>
            {m.step2Mid}
            <strong>{m.step2Strong2}</strong>.
          </li>
          <li>
            {m.step3Before}
            <strong>{m.step3Strong1}</strong>
            {m.step3Mid1}
            <strong>{m.step3Strong2}</strong>
            {m.step3Mid2}
            <strong>{m.step3Strong3}</strong>
            {m.step3After}
          </li>
        </ol>

        <div className="modal-footer">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
            />
            <span>{m.dontShowAgain}</span>
          </label>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {m.cancel}
            </button>
            <button
              id="confirm-print-pdf-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => onConfirmPrint(dontShowAgain)}
            >
              <Printer size={15} />
              <span>{m.confirm}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
