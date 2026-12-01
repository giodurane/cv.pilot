import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { FlightExperience, Language, PilotCVData } from '../../types/pilot';
import { makeId, removeById, updateById } from './formHelpers';

interface ExperienceSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;

  const updateExperience = (nextExp: FlightExperience[]) => {
    onChange({ ...data, experience: nextExp });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div>
          <h2 className="form-section-title">{f.experienceTitle}</h2>
          <p className="form-section-desc" style={{ marginBottom: 0 }}>
            {f.experienceDesc}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            updateExperience([
              ...data.experience,
              {
                id: makeId('exp'),
                operator: '',
                role: '',
                aircraft: '',
                location: '',
                startDate: '',
                endDate: '',
                highlights: [''],
              },
            ])
          }
        >
          <Plus size={13} />
          <span>{f.addRole}</span>
        </button>
      </div>

      <div className="repeat-list">
        {data.experience.map((exp, idx) => (
          <div key={exp.id} className="repeat-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.experienceItem} #{idx + 1} {exp.operator ? `· ${exp.operator}` : ''}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteExperience}
                title={f.deleteExperience}
                onClick={() => updateExperience(removeById(data.experience, exp.id))}
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="field-grid">
              <div className="field field-full">
                <label htmlFor={`exp-${exp.id}-role`}>{f.roleRank}</label>
                <input
                  id={`exp-${exp.id}-role`}
                  className="input"
                  value={exp.role}
                  placeholder="Senior First Officer — Airbus A320"
                  onChange={(e) =>
                    updateExperience(updateById(data.experience, exp.id, { role: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`exp-${exp.id}-operator`}>{f.operator}</label>
                <input
                  id={`exp-${exp.id}-operator`}
                  className="input"
                  value={exp.operator}
                  onChange={(e) =>
                    updateExperience(updateById(data.experience, exp.id, { operator: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`exp-${exp.id}-aircraft`}>{f.fleetAircraft}</label>
                <input
                  id={`exp-${exp.id}-aircraft`}
                  className="input"
                  value={exp.aircraft}
                  placeholder="A320 / A321neo"
                  onChange={(e) =>
                    updateExperience(updateById(data.experience, exp.id, { aircraft: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`exp-${exp.id}-location`}>{f.baseLocation}</label>
                <input
                  id={`exp-${exp.id}-location`}
                  className="input"
                  value={exp.location}
                  placeholder="Madrid (LEMD)"
                  onChange={(e) =>
                    updateExperience(updateById(data.experience, exp.id, { location: e.target.value }))
                  }
                />
              </div>
              <div className="field" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <div className="field">
                  <label htmlFor={`exp-${exp.id}-start`}>{f.startDate}</label>
                  <input
                    id={`exp-${exp.id}-start`}
                    className="input"
                    value={exp.startDate}
                    placeholder="05/2022"
                    onChange={(e) =>
                      updateExperience(updateById(data.experience, exp.id, { startDate: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`exp-${exp.id}-end`}>{f.endDate}</label>
                  <input
                    id={`exp-${exp.id}-end`}
                    className="input"
                    value={exp.endDate}
                    placeholder={lang === 'en' ? 'Present' : 'Actualidad'}
                    onChange={(e) =>
                      updateExperience(updateById(data.experience, exp.id, { endDate: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>

            <div style={{ marginTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  {f.highlightsLabel}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    updateExperience(
                      updateById(data.experience, exp.id, { highlights: [...exp.highlights, ''] })
                    )
                  }
                >
                  <Plus size={12} /> {f.addBullet}
                </button>
              </div>
              {exp.highlights.map((bullet, bIdx) => (
                <div key={`${exp.id}-b-${bIdx}`} className="bullet-row">
                  <textarea
                    aria-label={`${f.highlightsLabel} #${bIdx + 1}`}
                    className="textarea"
                    value={bullet}
                    placeholder={f.bulletPlaceholder}
                    onChange={(e) =>
                      updateExperience(
                        updateById(data.experience, exp.id, {
                          highlights: exp.highlights.map((h, i) => (i === bIdx ? e.target.value : h)),
                        })
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    aria-label={f.deleteBullet}
                    title={f.deleteBullet}
                    onClick={() =>
                      updateExperience(
                        updateById(data.experience, exp.id, {
                          highlights: exp.highlights.filter((_, i) => i !== bIdx),
                        })
                      )
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
