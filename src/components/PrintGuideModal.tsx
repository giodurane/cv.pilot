import React, { useEffect, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, PageFormat } from '../types/pilot';

interface PrintGuideModalProps {
  lang: Language;
  pageFormat: PageFormat;
  onConfirmPrint: (skipFuture: boolean) => void;
  onClose: () => void;
}

function isPointerOutside(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export const PrintGuideModal: React.FC<PrintGuideModalProps> = ({
  lang,
  pageFormat,
  onConfirmPrint,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const m = TRANSLATIONS[lang].printModal;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }

    // Fallback for browsers without native closedby="any" support (e.g. Safari)
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isPointerOutside(e, dialog);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isPointerOutside(e, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="print-dialog"
      aria-labelledby="print-guide-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id="print-guide-title">{m.title}</h1>
        <button
          type="button"
          className="btn-danger-ghost"
          onClick={() => dialogRef.current?.close()}
          aria-label={m.close}
        >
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
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            {m.cancel}
          </button>
          <button
            id="confirm-print-pdf-btn"
            type="button"
            className="btn btn-primary"
            autoFocus
            onClick={() => onConfirmPrint(dontShowAgain)}
          >
            <Printer size={15} />
            <span>{m.confirm}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
};
