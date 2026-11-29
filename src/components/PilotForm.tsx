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
import type { PilotCVData } from '../types/pilot';

type FormSection = 'personal' | 'licenses' | 'hours' | 'experience' | 'education' | 'extras';

interface PilotFormProps {
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
  isCustomHtml: boolean;
  onResyncHtmlFromForm: () => void;
}

const SECTIONS: Array<{ id: FormSection; label: string; icon: React.ReactNode }> = [
  { id: 'personal', label: 'Contacto', icon: <User size={13} /> },
  { id: 'licenses', label: 'Licencias', icon: <ShieldCheck size={13} /> },
  { id: 'hours', label: 'Horas de Vuelo', icon: <Clock size={13} /> },
  { id: 'experience', label: 'Experiencia', icon: <Briefcase size={13} /> },
  { id: 'education', label: 'Formación', icon: <GraduationCap size={13} /> },
  { id: 'extras', label: 'Certificaciones', icon: <Award size={13} /> },
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const PilotForm: React.FC<PilotFormProps> = ({
  data,
  onChange,
  isCustomHtml,
  onResyncHtmlFromForm,
}) => {
  const [activeSection, setActiveSection] = useState<FormSection>('personal');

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
          <span>
            El HTML fue editado manualmente. Al editar el formulario aquí puedes re-generar el HTML
            sincronizado cuando quieras.
          </span>
          <button
            id="resync-from-form-banner-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onResyncHtmlFromForm}
          >
            <RefreshCw size={12} />
            <span>Sincronizar HTML</span>
          </button>
        </div>
      )}

      <nav className="form-section-nav" aria-label="Secciones del CV aeronáutico">
        {SECTIONS.map((sec) => (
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
            <h2 className="form-section-title">Datos Personales y Perfil de Piloto</h2>
            <p className="form-section-desc">
              Información de cabecera en texto plano limpio (sin iconos ni gráficos) para máxima
              extracción ATS.
            </p>

            <div className="field-grid">
              <div className="field field-full">
                <label htmlFor="f-fullName">Nombre completo</label>
                <input
                  id="f-fullName"
                  className="input"
                  value={data.personal.fullName}
                  onChange={(e) => updatePersonal('fullName', e.target.value)}
                  placeholder="CARLOS MENDOZA RUIZ"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-rankTitle">Titular / Rango / Flota</label>
                <input
                  id="f-rankTitle"
                  className="input"
                  value={data.personal.rankTitle}
                  onChange={(e) => updatePersonal('rankTitle', e.target.value)}
                  placeholder="Senior First Officer — Airbus A320 Family | EASA ATPL(A)"
                />
              </div>

              <div className="field">
                <label htmlFor="f-location">Ubicación / Base (OACI)</label>
                <input
                  id="f-location"
                  className="input"
                  value={data.personal.location}
                  onChange={(e) => updatePersonal('location', e.target.value)}
                  placeholder="Madrid, España (LEMD)"
                />
              </div>

              <div className="field">
                <label htmlFor="f-phone">Teléfono (con prefijo)</label>
                <input
                  id="f-phone"
                  className="input"
                  value={data.personal.phone}
                  onChange={(e) => updatePersonal('phone', e.target.value)}
                  placeholder="+34 612 345 678"
                />
              </div>

              <div className="field">
                <label htmlFor="f-email">Correo electrónico</label>
                <input
                  id="f-email"
                  type="email"
                  className="input"
                  value={data.personal.email}
                  onChange={(e) => updatePersonal('email', e.target.value)}
                  placeholder="piloto@ejemplo.com"
                />
              </div>

              <div className="field">
                <label htmlFor="f-linkedin">LinkedIn / Web (opcional)</label>
                <input
                  id="f-linkedin"
                  className="input"
                  value={data.personal.linkedin}
                  onChange={(e) => updatePersonal('linkedin', e.target.value)}
                  placeholder="linkedin.com/in/usuario"
                />
              </div>

              <div className="field">
                <label htmlFor="f-nationality">Nacionalidad / Pasaporte</label>
                <input
                  id="f-nationality"
                  className="input"
                  value={data.personal.nationality}
                  onChange={(e) => updatePersonal('nationality', e.target.value)}
                  placeholder="Española (Pasaporte UE)"
                />
              </div>

              <div className="field">
                <label htmlFor="f-availability">Disponibilidad / Preaviso</label>
                <input
                  id="f-availability"
                  className="input"
                  value={data.personal.availability}
                  onChange={(e) => updatePersonal('availability', e.target.value)}
                  placeholder="Disponibilidad inmediata / 30 días"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-rightToWork">Derecho a trabajo (Right to Work)</label>
                <input
                  id="f-rightToWork"
                  className="input"
                  value={data.personal.rightToWork}
                  onChange={(e) => updatePersonal('rightToWork', e.target.value)}
                  placeholder="Derecho irrestricto a vivir y trabajar en la UE"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-summary">Perfil Profesional (Resumen ejecutivo)</label>
                <textarea
                  id="f-summary"
                  className="textarea"
                  rows={4}
                  value={data.summary}
                  onChange={(e) => onChange({ ...data, summary: e.target.value })}
                  placeholder="Resumen conciso de horas totales, flota, normativa (EASA Part-CAT / FAA Part 121) y seguridad operacional..."
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'licenses' && (
          <div>
            <h2 className="form-section-title">Licencias, Habilitaciones y Certificado Médico</h2>
            <p className="form-section-desc">
              Los filtros ATS de aerolíneas buscan primero tu licencia (ATPL/CPL), autoridad
              (EASA/FAA), certificado médico Clase 1 y nivel de inglés OACI.
            </p>

            <div className="field-grid">
              <div className="field">
                <label htmlFor="f-authority">Autoridad Aeronáutica</label>
                <input
                  id="f-authority"
                  className="input"
                  value={data.licenses.authority}
                  onChange={(e) => updateLicenses('authority', e.target.value)}
                  placeholder="EASA (AESA España) / FAA / UK CAA"
                />
              </div>

              <div className="field">
                <label htmlFor="f-licenseType">Tipo de Licencia</label>
                <input
                  id="f-licenseType"
                  className="input"
                  value={data.licenses.licenseType}
                  onChange={(e) => updateLicenses('licenseType', e.target.value)}
                  placeholder="ATPL(A) / CPL(A) Frozen ATPL"
                />
              </div>

              <div className="field">
                <label htmlFor="f-licenseNumber">Número de Licencia (opcional)</label>
                <input
                  id="f-licenseNumber"
                  className="input mono"
                  value={data.licenses.licenseNumber}
                  onChange={(e) => updateLicenses('licenseNumber', e.target.value)}
                  placeholder="ESP.FCL.ATPL.048291"
                />
              </div>

              <div className="field">
                <label htmlFor="f-icaoEnglish">Competencia Lingüística OACI</label>
                <input
                  id="f-icaoEnglish"
                  className="input"
                  value={data.licenses.icaoEnglish}
                  onChange={(e) => updateLicenses('icaoEnglish', e.target.value)}
                  placeholder="OACI / ICAO Nivel 6 (Experto)"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-medicalClass">Certificado Médico</label>
                <input
                  id="f-medicalClass"
                  className="input"
                  value={data.licenses.medicalClass}
                  onChange={(e) => updateLicenses('medicalClass', e.target.value)}
                  placeholder="Certificado Médico EASA Clase 1 — Vigente hasta 11/2027"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="f-endorsements">Habilitaciones / Endorsements</label>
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
              <h3>Habilitaciones de Tipo (Type Ratings / Class Ratings)</h3>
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
                          status: 'Vigente',
                          validUntil: '',
                        },
                      ],
                    },
                  })
                }
              >
                <Plus size={13} />
                <span>Añadir Rating</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.licenses.typeRatings.map((tr, index) => (
                <div key={tr.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">Habilitación #{index + 1}</span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Eliminar habilitación"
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
                      <label>Aeronave / Clase</label>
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
                      <label>Privilegios</label>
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
                      <label>Estado y Validez (LPC/OPC)</label>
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
                      <label>Detalle de estado</label>
                      <input
                        className="input"
                        value={tr.status}
                        placeholder="Vigente (LPC/OPC al día)"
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
            <h2 className="form-section-title">Resumen de Horas de Vuelo</h2>
            <p className="form-section-desc">
              Deja en blanco o en 0 los campos que no apliquen; la plantilla ocultará automáticamente
              las columnas vacías en la tabla ATS.
            </p>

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
                <label htmlFor="fh-sim">Simulador (FFS/FNPT)</label>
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
              <h3>Desglose por Tipo de Aeronave</h3>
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
                <span>Añadir Flota</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.flightHours.breakdown.map((row, idx) => (
                <div key={row.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">Aeronave #{idx + 1}</span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Eliminar aeronave"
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
                      <label>Modelo de aeronave</label>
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
                      <label>Horas</label>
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
                      <label>Rol (PIC / SFO / FO / Dual)</label>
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
                <h2 className="form-section-title">Experiencia de Vuelo y Operaciones</h2>
                <p className="form-section-desc" style={{ marginBottom: 0 }}>
                  Orden cronológico inverso con logros concretos (flota, operaciones, LVO/PBN,
                  line checks).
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
                <span>Añadir puesto</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.experience.map((exp, idx) => (
                <div key={exp.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">
                      Experiencia #{idx + 1} {exp.operator ? `· ${exp.operator}` : ''}
                    </span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Eliminar experiencia"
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
                      <label>Puesto / Rango</label>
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
                      <label>Aerolínea / Operador</label>
                      <input
                        className="input"
                        value={exp.operator}
                        placeholder="Iberia Express / Operador Part-CAT"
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
                      <label>Flota / Aeronave</label>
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
                      <label>Base / Ubicación</label>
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
                        <label>Inicio</label>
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
                        <label>Fin</label>
                        <input
                          className="input"
                          value={exp.endDate}
                          placeholder="Actualidad"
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
                        Logros y responsabilidades (viñetas ATS)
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
                        <Plus size={12} /> Añadir viñeta
                      </button>
                    </div>
                    {exp.highlights.map((bullet, bIdx) => (
                      <div key={`${exp.id}-b-${bIdx}`} className="bullet-row">
                        <textarea
                          className="textarea"
                          value={bullet}
                          placeholder="Describe responsabilidades operacionales, procedimientos o logros medibles..."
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
                          title="Eliminar viñeta"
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
                <h2 className="form-section-title">Formación Aeronáutica (ATO) y Académica</h2>
                <p className="form-section-desc" style={{ marginBottom: 0 }}>
                  Incluye tu escuela ATO, media teórica ATPL, APS MCC / JOC y estudios universitarios.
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
                <span>Añadir formación</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.education.map((edu, idx) => (
                <div key={edu.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">Formación #{idx + 1}</span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Eliminar formación"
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
                      <label>Programa / Titulación</label>
                      <input
                        className="input"
                        value={edu.program}
                        placeholder="Curso Integrado ATPL(A) + APS MCC"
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
                      <label>ATO / Universidad</label>
                      <input
                        className="input"
                        value={edu.institution}
                        placeholder="FTEJerez — EASA ATO"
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
                      <label>Ubicación</label>
                      <input
                        className="input"
                        value={edu.location}
                        placeholder="Jerez, España"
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
                      <label>Periodo</label>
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
                      <label>Resultados / Detalles (media ATPL, primer intento, etc.)</label>
                      <textarea
                        className="textarea"
                        rows={2}
                        value={edu.details}
                        placeholder="Media teórica ATPL: 95.4% (14 asignaturas a la primera)."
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
            <h2 className="form-section-title">Certificaciones Aeronáuticas e Idiomas</h2>
            <p className="form-section-desc">
              Cursos recurrentes (CRM, SEPT, Dangerous Goods, Security, UPRT) e idiomas adicionales.
            </p>

            <div className="field" style={{ marginBottom: '14px' }}>
              <label htmlFor="f-languages">Idiomas (con nivel OACI / MCER)</label>
              <input
                id="f-languages"
                className="input"
                value={data.languages}
                onChange={(e) => onChange({ ...data, languages: e.target.value })}
                placeholder="Español (Nativo) · Inglés (OACI Nivel 6) · Francés (B1)"
              />
            </div>

            <div className="sub-block-header">
              <h3>Cursos y Certificaciones Adicionales</h3>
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
                <span>Añadir certificación</span>
              </button>
            </div>

            <div className="repeat-list">
              {data.certifications.map((cert, idx) => (
                <div key={cert.id} className="repeat-card">
                  <div className="repeat-card-head">
                    <span className="repeat-card-title">Certificación #{idx + 1}</span>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      title="Eliminar certificación"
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
                      <label>Nombre del curso / certificado</label>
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
                      <label>Detalle / Vigencia</label>
                      <input
                        className="input"
                        value={cert.detail}
                        placeholder="Recurrente anual vigente"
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
