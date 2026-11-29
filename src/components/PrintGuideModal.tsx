import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { PageFormat } from '../types/pilot';

interface PrintGuideModalProps {
  pageFormat: PageFormat;
  onConfirmPrint: (skipFuture: boolean) => void;
  onClose: () => void;
}

export const PrintGuideModal: React.FC<PrintGuideModalProps> = ({
  pageFormat,
  onConfirmPrint,
  onClose,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="print-guide-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="print-guide-title">Exportar PDF Vectorial 100% ATS</h2>
          <button type="button" className="btn-danger-ghost" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          La impresión nativa del navegador genera texto <strong>100% vectorial y seleccionable</strong>{' '}
          (sin convertir tu CV en imagen), el formato más fiable para Workday, Taleo y portales de aerolíneas.
        </p>

        <ol className="modal-steps">
          <li>
            En <strong>Destino</strong>, selecciona <strong>Guardar como PDF</strong> (Save as PDF).
          </li>
          <li>
            Verifica que el tamaño de papel sea{' '}
            <strong>{pageFormat === 'Letter' ? 'US Letter' : 'A4'}</strong> y escala{' '}
            <strong>100% / Predeterminado</strong>.
          </li>
          <li>
            En <strong>Más ajustes</strong>, desactiva{' '}
            <strong>Encabezados y pies de página</strong> (para evitar que aparezca la fecha o URL en los bordes) y activa{' '}
            <strong>Gráficos de fondo</strong> si deseas conservar el sombreado sutil de cabeceras.
          </li>
        </ol>

        <div className="modal-footer">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
            />
            <span>No mostrar esta guía de nuevo</span>
          </label>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button
              id="confirm-print-pdf-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => onConfirmPrint(dontShowAgain)}
            >
              <Printer size={15} />
              <span>Generar PDF ahora</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
