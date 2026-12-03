import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Minimize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { DensityMode, DocumentMode, Language, PageFormat } from '../types/pilot';
import { buildPrintableHtml } from '../utils/printPdf';

interface PreviewPaneProps {
  lang: Language;
  html: string;
  pageFormat: PageFormat;
  density: DensityMode;
  onDensityChange: (density: DensityMode) => void;
  documentMode?: DocumentMode;
}

// Exact CSS pixel equivalents at 96 DPI:
// A4: 210mm x 297mm = 794px x 1123px
// US Letter: 8.5in x 11in = 816px x 1056px
const PAGE_DIMENSIONS: Record<PageFormat, { width: number; height: number }> = {
  A4: { width: 794, height: 1123 },
  Letter: { width: 816, height: 1056 },
};

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  lang,
  html,
  pageFormat,
  density,
  onDensityChange,
  documentMode = 'cv',
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualZoom, setManualZoom] = useState(0.85);
  const [fitZoom, setFitZoom] = useState(0.75);
  const [measuredHeight, setMeasuredHeight] = useState<number>(0);

  const t = TRANSLATIONS[lang].preview;
  const dims = PAGE_DIMENSIONS[pageFormat];
  const effectiveZoom = zoomMode === 'fit' ? fitZoom : manualZoom;
  const contentHeight = Math.max(dims.height, measuredHeight);

  const srcDoc = useMemo(() => buildPrintableHtml(html, pageFormat), [html, pageFormat]);

  // Auto-calculate responsive fit zoom whenever container resizes or page format changes
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const computeFit = () => {
      const padding = stage.clientWidth < 500 ? 16 : 44;
      const availableWidth = Math.max(260, stage.clientWidth - padding);
      const calculated = Math.min(1, Math.max(0.3, availableWidth / dims.width));
      setFitZoom(Number(calculated.toFixed(3)));
    };

    computeFit();
    const observer = new ResizeObserver(computeFit);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [dims.width]);

  const measureIframeHeight = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const bodyHeight = doc.body?.scrollHeight ?? 0;
      const docHeight = doc.documentElement?.scrollHeight ?? 0;
      setMeasuredHeight(Math.max(bodyHeight, docHeight));
    } catch {
      setMeasuredHeight(0);
    }
  };

  const pageCount = Math.max(1, Math.ceil((contentHeight - 8) / dims.height));
  const scaledHeight = Math.ceil(contentHeight * effectiveZoom);
  const scaledWidth = Math.ceil(dims.width * effectiveZoom);

  const pageBreakPositions: number[] = [];
  for (let p = 1; p < pageCount; p++) {
    pageBreakPositions.push(p * dims.height);
  }

  const densityOptions: Array<{ id: DensityMode; label: string }> = [
    { id: 'compact', label: t.densityCompactShort },
    { id: 'standard', label: t.densityStandardShort },
    { id: 'spacious', label: t.densitySpaciousShort },
  ];

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="preview-subbar">
        <div className="preview-toolbar">
          <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
            {pageFormat}
            <span className="hide-xs">{pageFormat === 'Letter' ? ' · 8.5×11 in' : ' · 210×297 mm'}</span>
          </span>
          <span className={`page-metric mono ${pageCount > 1 ? 'multi' : ''}`}>
            {pageCount === 1 ? t.onePage : t.pages(pageCount)}
          </span>
          {documentMode === 'cv' && pageCount > 1 && density !== 'compact' && (
            <button
              id="fit-one-page-btn"
              type="button"
              className="btn-fit-one-page"
              title={t.fitOnePageTitle}
              onClick={() => onDensityChange('compact')}
            >
              <Minimize2 size={12} aria-hidden="true" />
              <span>{t.fitOnePageBtn}</span>
            </button>
          )}
        </div>

        <div className="preview-toolbar">
          {documentMode === 'cv' && (
            <div className="segmented preview-density-segmented" role="group" aria-label={t.fitOnePageTitle}>
              {densityOptions.map((opt) => (
                <button
                  key={opt.id}
                  id={`preview-density-${opt.id}`}
                  type="button"
                  aria-pressed={density === opt.id}
                  className={`segmented-btn ${density === opt.id ? 'active' : ''}`}
                  onClick={() => onDensityChange(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="zoom-control">
            <button
              type="button"
              className="zoom-btn"
              aria-label={t.zoomOut}
              title={t.zoomOut}
              onClick={() => {
                setZoomMode('manual');
                setManualZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))));
              }}
            >
              <Minus size={12} aria-hidden="true" />
            </button>
            <span className="mono" style={{ fontSize: '11.5px', padding: '0 6px', fontWeight: 600 }}>
              {Math.round(effectiveZoom * 100)}%
            </span>
            <button
              type="button"
              className="zoom-btn"
              aria-label={t.zoomIn}
              title={t.zoomIn}
              onClick={() => {
                setZoomMode('manual');
                setManualZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))));
              }}
            >
              <Plus size={12} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setZoomMode('fit')}
            title={t.fitTitle}
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>{t.fit}</span>
          </button>
        </div>
      </div>

      <div className="preview-stage" ref={stageRef}>
        <div
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <div
            className="paper-scale-wrapper"
            style={{
              width: `${dims.width}px`,
              height: `${contentHeight}px`,
              transform: `scale(${effectiveZoom})`,
              transformOrigin: 'top left',
            }}
          >
            <div
              className="paper-sheet"
              style={{
                width: `${dims.width}px`,
                minHeight: `${dims.height}px`,
                height: `${contentHeight}px`,
              }}
            >
              <iframe
                ref={iframeRef}
                id="cv-preview-iframe"
                title={t.iframeTitle}
                className="paper-iframe"
                style={{ height: `${contentHeight}px` }}
                sandbox="allow-same-origin"
                srcDoc={srcDoc}
                onLoad={measureIframeHeight}
              />

              {pageBreakPositions.map((topPx, idx) => (
                <div
                  key={`pb-${idx}`}
                  className="page-break-guide"
                  style={{ top: `${topPx}px` }}
                >
                  <span className="page-break-tag mono">
                    {t.pageBreak(idx + 1, idx + 2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
