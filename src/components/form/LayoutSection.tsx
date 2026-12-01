import React from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { CvSectionKey, DensityMode, Language, LayoutOptions } from '../../types/pilot';

interface LayoutSectionProps {
  lang: Language;
  layout: LayoutOptions;
  onLayoutChange: (next: LayoutOptions) => void;
  onResetOrder: () => void;
}

export const LayoutSection: React.FC<LayoutSectionProps> = ({
  lang,
  layout,
  onLayoutChange,
  onResetOrder,
}) => {
  const f = TRANSLATIONS[lang].form;

  const densityOptions: Array<{ id: DensityMode; domId: string; label: string }> = [
    { id: 'compact', domId: 'density-compact-btn', label: f.densityCompact },
    { id: 'standard', domId: 'density-standard-btn', label: f.densityStandard },
    { id: 'spacious', domId: 'density-spacious-btn', label: f.densitySpacious },
  ];

  const moveSection = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= layout.sectionOrder.length) return;
    const nextOrder = [...layout.sectionOrder];
    [nextOrder[idx], nextOrder[target]] = [nextOrder[target], nextOrder[idx]];
    onLayoutChange({ ...layout, sectionOrder: nextOrder });
  };

  const toggleVisibility = (key: CvSectionKey) => {
    const isHidden = layout.hiddenSections.includes(key);
    const nextHidden = isHidden
      ? layout.hiddenSections.filter((item) => item !== key)
      : [...layout.hiddenSections, key];
    onLayoutChange({ ...layout, hiddenSections: nextHidden });
  };

  return (
    <div>
      <h2 className="form-section-title">{f.layoutTitle}</h2>
      <p className="form-section-desc">{f.layoutDesc}</p>

      <div className="field" style={{ marginBottom: '18px' }}>
        <span className="field-group-label" id="density-group-label">
          {f.densityHeading}
        </span>
        <div
          className="segmented density-segmented"
          role="group"
          aria-labelledby="density-group-label"
        >
          {densityOptions.map((opt) => (
            <button
              key={opt.id}
              id={opt.domId}
              type="button"
              aria-pressed={layout.density === opt.id}
              className={`segmented-btn ${layout.density === opt.id ? 'active' : ''}`}
              onClick={() => onLayoutChange({ ...layout, density: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sub-block-header">
        <h3>{f.sectionOrderHeading}</h3>
        <button
          id="reset-section-order-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onResetOrder}
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>{f.resetOrderBtn}</span>
        </button>
      </div>

      <ul className="layout-order-list">
        {layout.sectionOrder.map((key, idx) => {
          const isHidden = layout.hiddenSections.includes(key);
          const sectionLabel = f.cvSections[key];
          return (
            <li
              key={key}
              className={`layout-order-row ${isHidden ? 'is-hidden' : ''}`}
              data-section-key={key}
            >
              <span className="layout-order-index mono">{idx + 1}</span>
              <span className="layout-order-name">{sectionLabel}</span>
              <div className="layout-order-actions">
                <button
                  type="button"
                  className="btn-icon-sm"
                  aria-label={`${f.moveUp}: ${sectionLabel}`}
                  title={f.moveUp}
                  disabled={idx === 0}
                  onClick={() => moveSection(idx, -1)}
                >
                  <ChevronUp size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn-icon-sm"
                  aria-label={`${f.moveDown}: ${sectionLabel}`}
                  title={f.moveDown}
                  disabled={idx === layout.sectionOrder.length - 1}
                  onClick={() => moveSection(idx, 1)}
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`btn-visibility-toggle ${isHidden ? 'off' : 'on'}`}
                  aria-pressed={!isHidden}
                  aria-label={`${sectionLabel}: ${isHidden ? f.hiddenLabel : f.visibleLabel}`}
                  onClick={() => toggleVisibility(key)}
                >
                  {isHidden ? (
                    <EyeOff size={13} aria-hidden="true" />
                  ) : (
                    <Eye size={13} aria-hidden="true" />
                  )}
                  <span>{isHidden ? f.hiddenLabel : f.visibleLabel}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
