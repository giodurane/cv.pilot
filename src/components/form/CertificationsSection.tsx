import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { CertificationItem, Language, PilotCVData } from '../../types/pilot';
import { makeId, removeById, updateById } from './formHelpers';

interface CertificationsSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const CertificationsSection: React.FC<CertificationsSectionProps> = ({
  lang,
  data,
  onChange,
}) => {
  const f = TRANSLATIONS[lang].form;

  const updateCerts = (nextCerts: CertificationItem[]) => {
    onChange({ ...data, certifications: nextCerts });
  };

  return (
    <div>
      <h2 className="form-section-title">{f.extrasTitle}</h2>
      <p className="form-section-desc">{f.extrasDesc}</p>

      <div className="field" style={{ marginBottom: '14px' }}>
        <label htmlFor="f-languages">{f.languagesLabel}</label>
        <input
          id="f-languages"
          name="languages"
          className="input"
          value={data.languages}
          onChange={(e) => onChange({ ...data, languages: e.target.value })}
          placeholder={f.languagesPlaceholder}
        />
      </div>

      <div className="sub-block-header">
        <h3>{f.certsHeading}</h3>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => updateCerts([...data.certifications, { id: makeId('cert'), name: '', detail: '' }])}
        >
          <Plus size={13} />
          <span>{f.addCert}</span>
        </button>
      </div>

      <div className="repeat-list">
        {data.certifications.map((cert, idx) => (
          <div key={cert.id} className="repeat-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.certItem} #{idx + 1}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteCert}
                title={f.deleteCert}
                onClick={() => updateCerts(removeById(data.certifications, cert.id))}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="field-grid">
              <div className="field">
                <label htmlFor={`cert-${cert.id}-name`}>{f.certName}</label>
                <input
                  id={`cert-${cert.id}-name`}
                  className="input"
                  value={cert.name}
                  placeholder="Advanced UPRT (FCL.745.A)"
                  onChange={(e) =>
                    updateCerts(updateById(data.certifications, cert.id, { name: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`cert-${cert.id}-detail`}>{f.certDetail}</label>
                <input
                  id={`cert-${cert.id}-detail`}
                  className="input"
                  value={cert.detail}
                  onChange={(e) =>
                    updateCerts(updateById(data.certifications, cert.id, { detail: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
