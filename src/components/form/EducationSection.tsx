import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { AviationEducation, Language, PilotCVData } from '../../types/pilot';
import { makeId, removeById, updateById } from './formHelpers';

interface EducationSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const EducationSection: React.FC<EducationSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;

  const updateEducation = (nextEducation: AviationEducation[]) => {
    onChange({ ...data, education: nextEducation });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div>
          <h2 className="form-section-title">{f.educationTitle}</h2>
          <p className="form-section-desc" style={{ marginBottom: 0 }}>
            {f.educationDesc}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            updateEducation([
              ...data.education,
              { id: makeId('edu'), institution: '', program: '', location: '', period: '', details: '' },
            ])
          }
        >
          <Plus size={13} />
          <span>{f.addEducation}</span>
        </button>
      </div>

      <div className="repeat-list">
        {data.education.map((edu, idx) => (
          <div key={edu.id} className="repeat-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.educationItem} #{idx + 1}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteEducation}
                title={f.deleteEducation}
                onClick={() => updateEducation(removeById(data.education, edu.id))}
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="field-grid">
              <div className="field field-full">
                <label htmlFor={`edu-${edu.id}-program`}>{f.programDegree}</label>
                <input
                  id={`edu-${edu.id}-program`}
                  className="input"
                  value={edu.program}
                  onChange={(e) =>
                    updateEducation(updateById(data.education, edu.id, { program: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`edu-${edu.id}-inst`}>{f.atoUniversity}</label>
                <input
                  id={`edu-${edu.id}-inst`}
                  className="input"
                  value={edu.institution}
                  onChange={(e) =>
                    updateEducation(updateById(data.education, edu.id, { institution: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`edu-${edu.id}-loc`}>{f.locationShort}</label>
                <input
                  id={`edu-${edu.id}-loc`}
                  className="input"
                  value={edu.location}
                  onChange={(e) =>
                    updateEducation(updateById(data.education, edu.id, { location: e.target.value }))
                  }
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`edu-${edu.id}-period`}>{f.period}</label>
                <input
                  id={`edu-${edu.id}-period`}
                  className="input"
                  value={edu.period}
                  placeholder="2018 – 2019"
                  onChange={(e) =>
                    updateEducation(updateById(data.education, edu.id, { period: e.target.value }))
                  }
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`edu-${edu.id}-details`}>{f.eduDetailsLabel}</label>
                <textarea
                  id={`edu-${edu.id}-details`}
                  className="textarea"
                  rows={2}
                  value={edu.details}
                  placeholder={f.eduDetailsPlaceholder}
                  onChange={(e) =>
                    updateEducation(updateById(data.education, edu.id, { details: e.target.value }))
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
