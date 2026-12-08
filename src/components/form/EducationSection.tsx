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

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

function buildYears(): string[] {
  const maxYear = new Date().getFullYear() + 4;
  const years: string[] = [];
  for (let y = maxYear; y >= 1980; y--) {
    years.push(String(y));
  }
  return years;
}

const YEARS = buildYears();

function formatTrainingPeriod(edu: AviationEducation, lang: Language): string {
  const start =
    edu.startMonth && edu.startYear
      ? `${edu.startMonth}/${edu.startYear}`
      : edu.startYear || '';
  if (!start) return edu.period;
  if (edu.isCurrent) {
    return `${start} – ${lang === 'es' ? 'En curso' : 'Present'}`;
  }
  const end =
    edu.endMonth && edu.endYear
      ? `${edu.endMonth}/${edu.endYear}`
      : edu.endYear || '';
  return end ? `${start} – ${end}` : start;
}

export const EducationSection: React.FC<EducationSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;

  const updateEducation = (nextEducation: AviationEducation[]) => {
    onChange({ ...data, education: nextEducation });
  };

  const updateDateField = (
    edu: AviationEducation,
    patch: Partial<
      Pick<AviationEducation, 'startMonth' | 'startYear' | 'endMonth' | 'endYear' | 'isCurrent'>
    >
  ) => {
    const merged: AviationEducation = { ...edu, ...patch };
    const formatted = formatTrainingPeriod(merged, lang);
    updateEducation(
      updateById(data.education, edu.id, {
        ...patch,
        period: formatted,
      })
    );
  };

  return (
    <div>
      <div className="section-head-row" style={{ marginBottom: '12px' }}>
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
              {
                id: makeId('edu'),
                institution: '',
                program: '',
                location: '',
                period: '',
                startMonth: '09',
                startYear: String(new Date().getFullYear()),
                endMonth: '06',
                endYear: String(new Date().getFullYear() + 1),
                isCurrent: false,
                details: '',
              },
            ])
          }
        >
          <Plus size={13} aria-hidden="true" />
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
                <Trash2 size={14} aria-hidden="true" />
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

              <div className="field">
                <span className="field-group-label">{f.trainingStart}</span>
                <div className="month-year-row">
                  <select
                    id={`edu-${edu.id}-start-month`}
                    aria-label={f.trainingStartMonth}
                    className="input mono"
                    value={edu.startMonth ?? ''}
                    onChange={(e) => updateDateField(edu, { startMonth: e.target.value })}
                  >
                    <option value="">MM</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    id={`edu-${edu.id}-start-year`}
                    aria-label={f.trainingStartYear}
                    className="input mono"
                    value={edu.startYear ?? ''}
                    onChange={(e) => updateDateField(edu, { startYear: e.target.value })}
                  >
                    <option value="">YYYY</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <span className="field-group-label">{f.trainingEnd}</span>
                <div className="month-year-row">
                  <select
                    id={`edu-${edu.id}-end-month`}
                    aria-label={f.trainingEndMonth}
                    className="input mono"
                    disabled={Boolean(edu.isCurrent)}
                    value={edu.endMonth ?? ''}
                    onChange={(e) => updateDateField(edu, { endMonth: e.target.value })}
                  >
                    <option value="">MM</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    id={`edu-${edu.id}-end-year`}
                    aria-label={f.trainingEndYear}
                    className="input mono"
                    disabled={Boolean(edu.isCurrent)}
                    value={edu.endYear ?? ''}
                    onChange={(e) => updateDateField(edu, { endYear: e.target.value })}
                  >
                    <option value="">YYYY</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field field-full">
                <label className="checkbox-row" htmlFor={`edu-${edu.id}-current`}>
                  <input
                    id={`edu-${edu.id}-current`}
                    type="checkbox"
                    checked={Boolean(edu.isCurrent)}
                    onChange={(e) => updateDateField(edu, { isCurrent: e.target.checked })}
                  />
                  <span>{f.trainingCurrent}</span>
                </label>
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
