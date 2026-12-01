import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Clock,
  GraduationCap,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, PilotCVData } from '../types/pilot';

type FormSection = 'personal' | 'licenses' | 'hours' | 'experience' | 'education' | 'extras';

interface PilotFormProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
  isCustomHtml: boolean;
  onResyncHtmlFromForm: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const PilotForm: React.FC<PilotFormProps> = ({
  lang,
  data,
  onChange,
  isCustomHtml,
  onResyncHtmlFromForm,
}) => {
  const [activeSection, setActiveSection] = useState<FormSection>('personal');
  const f = TRANSLATIONS[lang].form;

  const sections: Array<{ id: FormSection; label: string; icon: React.ReactNode }> = [
    { id: 'personal', label: f.sections.personal, icon: <User size={13} /> },
    { id: 'licenses', label: f.sections.licenses, icon: <ShieldCheck size={13} /> },
    { id: 'hours', label: f.sections.hours, icon: <Clock size={13} /> },
    { id: 'experience', label: f.sections.experience, icon: <Briefcase size={13} /> },
    { id: 'education', label: f.sections.education, icon: <GraduationCap size={13} /> },
    { id: 'extras', label: f.sections.extras, icon: <Award size={13} /> },
  ];

  const updatePersonal = (field: keyof PilotCVData['personal'], value: string) => {
    onChange({
      ...data,
      personal: { ...data.personal, [field]: value },
    });
  };

  const updateLicenses = (
    field: Exclude<keyof PilotCVData['licenses'], 'typeRatings'>,
    value: string
  ) => {
    onChange({
      ...data,
      licenses: { ...data.licenses, [field]: value },
    });
  };

  const updateHours = (
    field: Exclude<keyof PilotCVData['flightHours'], 'breakdown'>,
    value: string
  ) => {
    onChange({
      ...data,
      flightHours: { ...data.flightHours, [field]: value },
    });
  };

  return (
    <div className="form-container">
      {isCustomHtml && (
        <div className="custom-html-notice">
          <span>{f.customHtmlNotice}</span>
          <button
            id="resync-from-form-banner-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onResyncHtmlFromForm}
          >
            <RefreshCw size={12} />
            <span>{f.syncHtmlBtn}</span>
          </button>
        </div>
      )}

      <nav className="form-section-nav" aria-label={f.personalTitle}>
        {sections.map((sec) => (
          <button
            key={sec.id}
            id={`form-sec-${sec.id}`}
            type="button"
            className={`section-chip ${activeSection === sec.id ? 'active' : ''}`}
            onClick={() => setActiveSection(sec.id)}
          >
            {sec.icon}
            <span>{sec.label}</span>
          </button>
        ))}
      </nav>

      <div className="form-scroll">
        {activeSection === 'personal' && (
          <div>
            <h2 className="form-section-title">{f.personalTitle}</h2>
            <p className="form-section-desc">{f.personalDesc}</p>

            <div className="field-grid">
              <div className="field field-full">
                <label htmlFor="f-fullName">{f.fullName}</label>
                <input
                  id="f-fullName"
                  className="input"
                  value={data.personal.fullName}
                  onChange={(e) => updatePersonal('fullName', e.target.value)}
                  placeholder="CARLOS MENDOZA RUIZ"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-rankTitle">{f.rankTitle}</label>
                <input
                  id="f-rankTitle"
                  className="input"
                  value={data.personal.rankTitle}
                  onChange={(e) => updatePersonal('rankTitle', e.target.value)}
                  placeholder="Senior First Officer — Airbus A320 Family | EASA ATPL(A)"
                />
              </div>

              <div className="field">
                <label htmlFor="f-location">{f.location}</label>
                <input
                  id="f-location"
                  className="input"
                  value={data.personal.location}
                  onChange={(e) => updatePersonal('location', e.target.value)}
                  placeholder="Madrid (LEMD)"
                />
              </div>

              <div className="field">
                <label htmlFor="f-phone">{f.phone}</label>
                <input
                  id="f-phone"
                  className="input"
                  value={data.personal.phone}
                  onChange={(e) => updatePersonal('phone', e.target.value)}
                  placeholder="+34 612 345 678"
                />
              </div>

              <div className="field">
                <label htmlFor="f-email">{f.email}</label>
                <input
                  id="f-email"
                  type="email"
                  className="input"
                  value={data.personal.email}
                  onChange={(e) => updatePersonal('email', e.target.value)}
                  placeholder="pilot@example.com"
                />
              </div>

              <div className="field">
                <label htmlFor="f-linkedin">{f.linkedin}</label>
                <input
                  id="f-linkedin"
                  className="input"
                  value={data.personal.linkedin}
                  onChange={(e) => updatePersonal('linkedin', e.target.value)}
                  placeholder="linkedin.com/in/pilot"
                />
              </div>

              <div className="field">
                <label htmlFor="f-nationality">{f.nationality}</label>
                <input
                  id="f-nationality"
                  className="input"
                  value={data.personal.nationality}
                  onChange={(e) => updatePersonal('nationality', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="f-availability">{f.availability}</label>
                <input
                  id="f-availability"
                  className="input"
                  value={data.personal.availability}
                  onChange={(e) => updatePersonal('availability', e.target.value)}
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-rightToWork">{f.rightToWork}</label>
                <input
                  id="f-rightToWork"
                  className="input"
                  value={data.personal.rightToWork}
                  onChange={(e) => updatePersonal('rightToWork', e.target.value)}
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-summary">{f.summary}</label>
                <textarea
                  id="f-summary"
                  className="textarea"
                  rows={4}
                  value={data.summary}
                  onChange={(e) => onChange({ ...data, summary: e.target.value })}
                  placeholder={f.summaryPlaceholder}
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'licenses' && (
          <div>
            <h2 className="form-section-title">{f.licensesTitle}</h2>
            <p className="form-section-desc">{f.licensesDesc}</p>

            <div className="field-grid">
              <div className="field">
                <label htmlFor="f-authority">{f.authority}</label>
                <input
                  id="f-authority"
                  className="input"
                  value={data.licenses.authority}
                  onChange={(e) => updateLicenses('authority', e.target.value)}
                  placeholder="EASA / FAA / UK CAA"
                />
              </div>

              <div className="field">
                <label htmlFor="f-licenseType">{f.licenseType}</label>
                <input
                  id="f-licenseType"
                  className="input"
                  value={data.licenses.licenseType}
                  onChange={(e) => updateLicenses('licenseType', e.target.value)}
                  placeholder="ATPL(A) / CPL(A) Frozen ATPL"
                />
              </div>

              <div className="field">
                <label htmlFor="f-licenseNumber">{f.licenseNumber}</label>
                <input
                  id="f-licenseNumber"
                  className="input mono"
                  value={data.licenses.licenseNumber}
                  onChange={(e) => updateLicenses('licenseNumber', e.target.value)}
                  placeholder="ESP.FCL.ATPL.048291"
                />
              </div>

              <div className="field">
                <label htmlFor="f-icaoEnglish">{f.icaoEnglish}</label>
                <input
                  id="f-icaoEnglish"
                  className="input"
                  value={data.licenses.icaoEnglish}
                  onChange={(e) => updateLicenses('icaoEnglish', e.target.value)}
                  placeholder="ICAO Level 6"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-medicalClass">{f.medicalClass}</label>
                <input
                  id="f-medicalClass"
                  className="input"
                  value={data.licenses.medicalClass}
                  onChange={(e) => updateLicenses('medicalClass', e.target.value)}
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-endorsements">{f.endorsements}</label>
                <input
                  id="f-endorsements"
                  className="input"
                  value={data.licenses.endorsements}
                  onChange={(e) => updateLicenses('endorsements', e.target.value)}
                  placeholder="IR(A) ME, PBN, LVO CAT IIIB, Night Rating, Advanced UPRT"
                />
              </div>
            </div>

            <div className="sub-block-header">
              <h3>{f.typeRatingsHeading}</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onChange({
                    ...data,
                    licenses: {
                      ...data.licenses,
                      typeRatings: [
                        ...data.licenses.typeRatings,
                        {
                          id: makeId('tr'),
                          aircraft: '',
                          role: 'MPA / IR',
                          status: lang === 'en' ? 'Current' : 'Vigente',
                          validUntil: '',
                        },
                      ],
                    },
                  })
                }
              >
                <Plus size={13} />
                <span>{f.addRating}</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.licenses.typeRatings.map((tr, index) => (
                <div key={tr.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">
                      {f.ratingItem} #{index + 1}
                    </span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title={f.deleteRating}
                      onClick={() =>
                        onChange({
                          ...data,
                          licenses: {
                            ...data.licenses,
                            typeRatings: data.licenses.typeRatings.filter((item) => item.id !== tr.id),
                          },
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="field-grid">
                    <div className="field field-full">
                      <label>{f.aircraftClass}</label>
                      <input
                        className="input"
                        value={tr.aircraft}
                        placeholder="Airbus A320 Family (A319/A320/A321)"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            licenses: {
                              ...data.licenses,
                              typeRatings: data.licenses.typeRatings.map((item) =>
                                item.id === tr.id ? { ...item, aircraft: e.target.value } : item
                              ),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.privileges}</label>
                      <input
                        className="input"
                        value={tr.role}
                        placeholder="MPA / IR / PIC"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            licenses: {
                              ...data.licenses,
                              typeRatings: data.licenses.typeRatings.map((item) =>
                                item.id === tr.id ? { ...item, role: e.target.value } : item
                              ),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.validity}</label>
                      <input
                        className="input"
                        value={tr.validUntil}
                        placeholder="10/2027"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            licenses: {
                              ...data.licenses,
                              typeRatings: data.licenses.typeRatings.map((item) =>
                                item.id === tr.id ? { ...item, validUntil: e.target.value } : item
                              ),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="field field-full">
                      <label>{f.statusDetail}</label>
                      <input
                        className="input"
                        value={tr.status}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            licenses: {
                              ...data.licenses,
                              typeRatings: data.licenses.typeRatings.map((item) =>
                                item.id === tr.id ? { ...item, status: e.target.value } : item
                              ),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'hours' && (
          <div>
            <h2 className="form-section-title">{f.hoursTitle}</h2>
            <p className="form-section-desc">{f.hoursDesc}</p>

            <div className="field-grid-3">
              <div className="field">
                <label htmlFor="fh-tt">Total Time (TT)</label>
                <input
                  id="fh-tt"
                  className="input mono"
                  value={data.flightHours.totalTime}
                  onChange={(e) => updateHours('totalTime', e.target.value)}
                  placeholder="4,250"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-pic">PIC</label>
                <input
                  id="fh-pic"
                  className="input mono"
                  value={data.flightHours.pic}
                  onChange={(e) => updateHours('pic', e.target.value)}
                  placeholder="1,120"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-picus">PICUS</label>
                <input
                  id="fh-picus"
                  className="input mono"
                  value={data.flightHours.picus}
                  onChange={(e) => updateHours('picus', e.target.value)}
                  placeholder="380"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-sic">SIC / FO</label>
                <input
                  id="fh-sic"
                  className="input mono"
                  value={data.flightHours.sic}
                  onChange={(e) => updateHours('sic', e.target.value)}
                  placeholder="2,750"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-me">Multi-Engine (ME)</label>
                <input
                  id="fh-me"
                  className="input mono"
                  value={data.flightHours.multiEngine}
                  onChange={(e) => updateHours('multiEngine', e.target.value)}
                  placeholder="4,020"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-mpa">Multi-Pilot (MPA)</label>
                <input
                  id="fh-mpa"
                  className="input mono"
                  value={data.flightHours.multiPilot}
                  onChange={(e) => updateHours('multiPilot', e.target.value)}
                  placeholder="3,890"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-jet">Jet / Turbine</label>
                <input
                  id="fh-jet"
                  className="input mono"
                  value={data.flightHours.jetTurbine}
                  onChange={(e) => updateHours('jetTurbine', e.target.value)}
                  placeholder="3,890"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-ifr">IFR / Instrument</label>
                <input
                  id="fh-ifr"
                  className="input mono"
                  value={data.flightHours.ifr}
                  onChange={(e) => updateHours('ifr', e.target.value)}
                  placeholder="3,940"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-night">Night</label>
                <input
                  id="fh-night"
                  className="input mono"
                  value={data.flightHours.night}
                  onChange={(e) => updateHours('night', e.target.value)}
                  placeholder="860"
                />
              </div>
              <div className="field">
                <label htmlFor="fh-sim">{f.simulator}</label>
                <input
                  id="fh-sim"
                  className="input mono"
                  value={data.flightHours.simulator}
                  onChange={(e) => updateHours('simulator', e.target.value)}
                  placeholder="145"
                />
              </div>
            </div>

            <div className="sub-block-header">
              <h3>{f.breakdownHeading}</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onChange({
                    ...data,
                    flightHours: {
                      ...data.flightHours,
                      breakdown: [
                        ...data.flightHours.breakdown,
                        { id: makeId('ac'), aircraft: '', hours: '', role: '' },
                      ],
                    },
                  })
                }
              >
                <Plus size={13} />
                <span>{f.addFleet}</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.flightHours.breakdown.map((row, idx) => (
                <div key={row.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">
                      {f.aircraftItem} #{idx + 1}
                    </span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title={f.deleteAircraft}
                      onClick={() =>
                        onChange({
                          ...data,
                          flightHours: {
                            ...data.flightHours,
                            breakdown: data.flightHours.breakdown.filter((b) => b.id !== row.id),
                          },
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="field-grid-3">
                    <div className="field" style={{ gridColumn: 'span 2' }}>
                      <label>{f.aircraftModel}</label>
                      <input
                        className="input"
                        value={row.aircraft}
                        placeholder="Airbus A320 / A321neo"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            flightHours: {
                              ...data.flightHours,
                              breakdown: data.flightHours.breakdown.map((b) =>
                                b.id === row.id ? { ...b, aircraft: e.target.value } : b
                              ),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.hoursLabel}</label>
                      <input
                        className="input mono"
                        value={row.hours}
                        placeholder="2,640"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            flightHours: {
                              ...data.flightHours,
                              breakdown: data.flightHours.breakdown.map((b) =>
                                b.id === row.id ? { ...b, hours: e.target.value } : b
                              ),
                            },
                          })
                        }
                      />
                    </div>
                    <div className="field field-full">
                      <label>{f.roleLabel}</label>
                      <input
                        className="input"
                        value={row.role}
                        placeholder="SFO / FO"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            flightHours: {
                              ...data.flightHours,
                              breakdown: data.flightHours.breakdown.map((b) =>
                                b.id === row.id ? { ...b, role: e.target.value } : b
                              ),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'experience' && (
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
                  onChange({
                    ...data,
                    experience: [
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
                    ],
                  })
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
                      title={f.deleteExperience}
                      onClick={() =>
                        onChange({
                          ...data,
                          experience: data.experience.filter((item) => item.id !== exp.id),
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="field-grid">
                    <div className="field field-full">
                      <label>{f.roleRank}</label>
                      <input
                        className="input"
                        value={exp.role}
                        placeholder="Senior First Officer — Airbus A320"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experience: data.experience.map((item) =>
                              item.id === exp.id ? { ...item, role: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.operator}</label>
                      <input
                        className="input"
                        value={exp.operator}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experience: data.experience.map((item) =>
                              item.id === exp.id ? { ...item, operator: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.fleetAircraft}</label>
                      <input
                        className="input"
                        value={exp.aircraft}
                        placeholder="A320 / A321neo"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experience: data.experience.map((item) =>
                              item.id === exp.id ? { ...item, aircraft: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.baseLocation}</label>
                      <input
                        className="input"
                        value={exp.location}
                        placeholder="Madrid (LEMD)"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            experience: data.experience.map((item) =>
                              item.id === exp.id ? { ...item, location: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div className="field">
                        <label>{f.startDate}</label>
                        <input
                          className="input"
                          value={exp.startDate}
                          placeholder="05/2022"
                          onChange={(e) =>
                            onChange({
                              ...data,
                              experience: data.experience.map((item) =>
                                item.id === exp.id ? { ...item, startDate: e.target.value } : item
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>{f.endDate}</label>
                        <input
                          className="input"
                          value={exp.endDate}
                          placeholder={lang === 'en' ? 'Present' : 'Actualidad'}
                          onChange={(e) =>
                            onChange({
                              ...data,
                              experience: data.experience.map((item) =>
                                item.id === exp.id ? { ...item, endDate: e.target.value } : item
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                        {f.highlightsLabel}
                      </label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          onChange({
                            ...data,
                            experience: data.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, highlights: [...item.highlights, ''] }
                                : item
                            ),
                          })
                        }
                      >
                        <Plus size={12} /> {f.addBullet}
                      </button>
                    </div>
                    {exp.highlights.map((bullet, bIdx) => (
                      <div key={`${exp.id}-b-${bIdx}`} className="bullet-row">
                        <textarea
                          className="textarea"
                          value={bullet}
                          placeholder={f.bulletPlaceholder}
                          onChange={(e) =>
                            onChange({
                              ...data,
                              experience: data.experience.map((item) =>
                                item.id === exp.id
                                  ? {
                                      ...item,
                                      highlights: item.highlights.map((h, i) =>
                                        i === bIdx ? e.target.value : h
                                      ),
                                    }
                                  : item
                              ),
                            })
                          }
                        />
                        <button
                          type="button"
                          className="btn-danger-ghost"
                          title={f.deleteBullet}
                          onClick={() =>
                            onChange({
                              ...data,
                              experience: data.experience.map((item) =>
                                item.id === exp.id
                                  ? {
                                      ...item,
                                      highlights: item.highlights.filter((_, i) => i !== bIdx),
                                    }
                                  : item
                              ),
                            })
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
        )}

        {activeSection === 'education' && (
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
                  onChange({
                    ...data,
                    education: [
                      ...data.education,
                      {
                        id: makeId('edu'),
                        institution: '',
                        program: '',
                        location: '',
                        period: '',
                        details: '',
                      },
                    ],
                  })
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
                      title={f.deleteEducation}
                      onClick={() =>
                        onChange({
                          ...data,
                          education: data.education.filter((item) => item.id !== edu.id),
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="field-grid">
                    <div className="field field-full">
                      <label>{f.programDegree}</label>
                      <input
                        className="input"
                        value={edu.program}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, program: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.atoUniversity}</label>
                      <input
                        className="input"
                        value={edu.institution}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, institution: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.locationShort}</label>
                      <input
                        className="input"
                        value={edu.location}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, location: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field field-full">
                      <label>{f.period}</label>
                      <input
                        className="input"
                        value={edu.period}
                        placeholder="2018 – 2019"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, period: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field field-full">
                      <label>{f.eduDetailsLabel}</label>
                      <textarea
                        className="textarea"
                        rows={2}
                        value={edu.details}
                        placeholder={f.eduDetailsPlaceholder}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, details: e.target.value } : item
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'extras' && (
          <div>
            <h2 className="form-section-title">{f.extrasTitle}</h2>
            <p className="form-section-desc">{f.extrasDesc}</p>

            <div className="field" style={{ marginBottom: '14px' }}>
              <label htmlFor="f-languages">{f.languagesLabel}</label>
              <input
                id="f-languages"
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
                onClick={() =>
                  onChange({
                    ...data,
                    certifications: [
                      ...data.certifications,
                      { id: makeId('cert'), name: '', detail: '' },
                    ],
                  })
                }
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
                      title={f.deleteCert}
                      onClick={() =>
                        onChange({
                          ...data,
                          certifications: data.certifications.filter((c) => c.id !== cert.id),
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label>{f.certName}</label>
                      <input
                        className="input"
                        value={cert.name}
                        placeholder="Advanced UPRT (FCL.745.A)"
                        onChange={(e) =>
                          onChange({
                            ...data,
                            certifications: data.certifications.map((c) =>
                              c.id === cert.id ? { ...c, name: e.target.value } : c
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>{f.certDetail}</label>
                      <input
                        className="input"
                        value={cert.detail}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            certifications: data.certifications.map((c) =>
                              c.id === cert.id ? { ...c, detail: e.target.value } : c
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
