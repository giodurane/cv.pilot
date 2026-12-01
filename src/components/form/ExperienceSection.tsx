import React from 'react';
import { Briefcase, Plane, Plus, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type {
  ExperienceCategory,
  FlightExperience,
  Language,
  PilotCVData,
} from '../../types/pilot';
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

  const addEntry = (category: ExperienceCategory) => {
    updateExperience([
      ...data.experience,
      {
        id: makeId('exp'),
        category,
        operator: '',
        role: '',
        aircraft: '',
        location: '',
        startDate: '',
        endDate: '',
        highlights: [''],
      },
    ]);
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        <div style={{ flex: '1 1 200px' }}>
          <h2 className="form-section-title">{f.experienceTitle}</h2>
          <p className="form-section-desc" style={{ marginBottom: 0 }}>
            {f.experienceDesc}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            id="add-aviation-role-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => addEntry('aviation')}
          >
            <Plane size={12} />
            <span>{f.addRole}</span>
          </button>
          <button
            id="add-non-aviation-role-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => addEntry('non-aviation')}
          >
            <Briefcase size={12} />
            <span>{f.addNonAviationRole}</span>
          </button>
        </div>
      </div>

      <div className="repeat-list">
        {data.experience.map((exp, idx) => {
          const isNonAviation = exp.category === 'non-aviation';
          return (
            <div key={exp.id} className="repeat-card">
              <div className="repeat-card-head" style={{ gap: '8px', flexWrap: 'wrap' }}>
                <span className="repeat-card-title">
                  {f.experienceItem} #{idx + 1} {exp.operator ? `· ${exp.operator}` : ''}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div className="segmented" role="group" aria-label={f.roleCategoryAria}>
                    <button
                      type="button"
                      className={`segmented-btn ${!isNonAviation ? 'active' : ''}`}
                      style={{ height: '24px', padding: '0 8px', fontSize: '11px' }}
                      onClick={() =>
                        updateExperience(updateById(data.experience, exp.id, { category: 'aviation' }))
                      }
                    >
                      {f.aviationRoleTag}
                    </button>
                    <button
                      type="button"
                      className={`segmented-btn ${isNonAviation ? 'active' : ''}`}
                      style={{ height: '24px', padding: '0 8px', fontSize: '11px' }}
                      onClick={() =>
                        updateExperience(
                          updateById(data.experience, exp.id, { category: 'non-aviation', aircraft: '' })
                        )
                      }
                    >
                      {f.nonAviationRoleTag}
                    </button>
                  </div>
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
              </div>

              <div className="field-grid">
                <div className="field field-full">
                  <label htmlFor={`exp-${exp.id}-role`}>
                    {isNonAviation ? f.jobTitle : f.roleRank}
                  </label>
                  <input
                    id={`exp-${exp.id}-role`}
                    className="input"
                    value={exp.role}
                    placeholder={
                      isNonAviation
                        ? lang === 'en'
                          ? 'Operations Manager / Customer Service Lead'
                          : 'Responsable de Operaciones / Atención al Cliente'
                        : 'Senior First Officer — Airbus A320'
                    }
                    onChange={(e) =>
                      updateExperience(updateById(data.experience, exp.id, { role: e.target.value }))
                    }
                  />
                </div>
                <div className={`field ${isNonAviation ? 'field-full' : ''}`}>
                  <label htmlFor={`exp-${exp.id}-operator`}>
                    {isNonAviation ? f.companyOrg : f.operator}
                  </label>
                  <input
                    id={`exp-${exp.id}-operator`}
                    className="input"
                    value={exp.operator}
                    placeholder={
                      isNonAviation
                        ? lang === 'en'
                          ? 'Company / Organization'
                          : 'Empresa / Organización'
                        : ''
                    }
                    onChange={(e) =>
                      updateExperience(
                        updateById(data.experience, exp.id, { operator: e.target.value })
                      )
                    }
                  />
                </div>
                {!isNonAviation && (
                  <div className="field">
                    <label htmlFor={`exp-${exp.id}-aircraft`}>{f.fleetAircraft}</label>
                    <input
                      id={`exp-${exp.id}-aircraft`}
                      className="input"
                      value={exp.aircraft}
                      placeholder="A320 / A321neo"
                      onChange={(e) =>
                        updateExperience(
                          updateById(data.experience, exp.id, { aircraft: e.target.value })
                        )
                      }
                    />
                  </div>
                )}
                <div className="field">
                  <label htmlFor={`exp-${exp.id}-location`}>{f.baseLocation}</label>
                  <input
                    id={`exp-${exp.id}-location`}
                    className="input"
                    value={exp.location}
                    placeholder={isNonAviation ? 'Madrid, Spain' : 'Madrid (LEMD)'}
                    onChange={(e) =>
                      updateExperience(
                        updateById(data.experience, exp.id, { location: e.target.value })
                      )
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
                        updateExperience(
                          updateById(data.experience, exp.id, { startDate: e.target.value })
                        )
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
                        updateExperience(
                          updateById(data.experience, exp.id, { endDate: e.target.value })
                        )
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
                      placeholder={
                        isNonAviation ? f.nonAviationBulletPlaceholder : f.bulletPlaceholder
                      }
                      onChange={(e) =>
                        updateExperience(
                          updateById(data.experience, exp.id, {
                            highlights: exp.highlights.map((h, i) =>
                              i === bIdx ? e.target.value : h
                            ),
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
          );
        })}
      </div>
    </div>
  );
};
