import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  COMMON_ICAO_LANGUAGES,
  EASA_MEDICAL_RESTRICTION_CHIPS,
  EASA_MEMBER_AUTHORITIES,
} from '../../data/easaAuthorities';
import { TRANSLATIONS } from '../../i18n/translations';
import type { IcaoLanguageEntry, Language, PilotCVData, TypeRating } from '../../types/pilot';
import { makeId, removeById, updateById } from './formHelpers';

interface LicensesSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

function parseRestrictionTokens(raw: string): string[] {
  return raw
    .split(/[,;\s]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

export const LicensesSection: React.FC<LicensesSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;
  const { licenses } = data;
  const icaoLanguages = licenses.icaoLanguages ?? [];
  const restrictionsValue = licenses.medicalRestrictions ?? '';
  const activeTokens = new Set(parseRestrictionTokens(restrictionsValue));

  const updateLicenses = <K extends keyof PilotCVData['licenses']>(
    field: K,
    value: PilotCVData['licenses'][K]
  ) => {
    onChange({ ...data, licenses: { ...licenses, [field]: value } });
  };

  const updateRatings = (nextRatings: TypeRating[]) => {
    onChange({ ...data, licenses: { ...licenses, typeRatings: nextRatings } });
  };

  const toggleRestrictionChip = (code: string) => {
    const tokens = parseRestrictionTokens(restrictionsValue);
    const exists = tokens.includes(code);
    const nextTokens = exists ? tokens.filter((t) => t !== code) : [...tokens, code];
    updateLicenses('medicalRestrictions', nextTokens.join(', '));
  };

  const updateIcaoList = (nextList: IcaoLanguageEntry[]) => {
    updateLicenses('icaoLanguages', nextList.slice(0, 3));
  };

  const addIcaoLanguage = () => {
    if (icaoLanguages.length >= 3) return;
    updateIcaoList([
      ...icaoLanguages,
      { id: makeId('icao'), language: '', level: 4, expiry: '' },
    ]);
  };

  return (
    <div>
      <h2 className="form-section-title">{f.licensesTitle}</h2>
      <p className="form-section-desc">{f.licensesDesc}</p>

      <div className="field-grid">
        <div className="field field-full">
          <label htmlFor="f-authority">{f.authority}</label>
          <select
            id="f-authority"
            name="authority"
            className="input"
            value={licenses.authority}
            onChange={(e) => updateLicenses('authority', e.target.value)}
          >
            {!EASA_MEMBER_AUTHORITIES.some((a) => a.label === licenses.authority) &&
              licenses.authority && (
                <option value={licenses.authority}>{licenses.authority}</option>
              )}
            {EASA_MEMBER_AUTHORITIES.map((auth) => (
              <option key={auth.id} value={auth.label}>
                {auth.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="f-licenseType">{f.licenseType}</label>
          <input
            id="f-licenseType"
            name="licenseType"
            className="input"
            value={licenses.licenseType}
            onChange={(e) => updateLicenses('licenseType', e.target.value)}
            placeholder="CPL(A) / Frozen ATPL(A)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-licenseNumber">{f.licenseNumber}</label>
          <input
            id="f-licenseNumber"
            name="licenseNumber"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="input mono"
            value={licenses.licenseNumber}
            onChange={(e) => updateLicenses('licenseNumber', e.target.value)}
            placeholder="ESP.FCL.CPL.091422"
          />
        </div>

        <div className="field">
          <label htmlFor="f-medicalExpiry">{f.medicalExpiry}</label>
          <input
            id="f-medicalExpiry"
            name="medicalExpiry"
            className="input mono"
            value={licenses.medicalExpiry ?? ''}
            onChange={(e) => updateLicenses('medicalExpiry', e.target.value)}
            placeholder="MM/YYYY (09/2027)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-medicalRestrictions">{f.medicalRestrictions}</label>
          <input
            id="f-medicalRestrictions"
            name="medicalRestrictions"
            className="input"
            value={restrictionsValue}
            onChange={(e) => updateLicenses('medicalRestrictions', e.target.value)}
            placeholder={f.medicalRestrictionsPlaceholder}
          />
        </div>

        <div className="field field-full">
          <span className="field-group-label" id="medical-chips-label">
            {f.medicalRestrictionChipsLabel}
          </span>
          <div className="chip-picker" role="group" aria-labelledby="medical-chips-label">
            {EASA_MEDICAL_RESTRICTION_CHIPS.map((chip) => {
              const isSelected = activeTokens.has(chip.code);
              return (
                <button
                  key={chip.code}
                  type="button"
                  aria-pressed={isSelected}
                  title={chip.description[lang]}
                  className={`restriction-chip ${isSelected ? 'active' : ''}`}
                  onClick={() => toggleRestrictionChip(chip.code)}
                >
                  {chip.code}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field field-full">
          <label htmlFor="f-endorsements">{f.endorsements}</label>
          <input
            id="f-endorsements"
            name="endorsements"
            className="input"
            value={licenses.endorsements}
            onChange={(e) => updateLicenses('endorsements', e.target.value)}
            placeholder="IR(A) ME, PBN, LVO CAT IIIB, Night Rating, Advanced UPRT"
          />
        </div>
      </div>

      <div className="sub-block-header">
        <div>
          <h3>{f.icaoLanguagesHeading}</h3>
          <p className="sub-block-hint">{f.icaoLanguagesHint}</p>
        </div>
        <button
          id="add-icao-lang-btn"
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={icaoLanguages.length >= 3}
          onClick={addIcaoLanguage}
        >
          <Plus size={13} aria-hidden="true" />
          <span>{f.addIcaoLanguage}</span>
        </button>
      </div>

      <datalist id="icao-languages-list">
        {COMMON_ICAO_LANGUAGES.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <div className="repeat-list">
        {icaoLanguages.map((entry, idx) => (
          <div key={entry.id} className="repeat-card icao-lang-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.icaoLanguageItem} #{idx + 1}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteIcaoLanguage}
                title={f.deleteIcaoLanguage}
                onClick={() => updateIcaoList(removeById(icaoLanguages, entry.id))}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="field-grid-3">
              <div className="field">
                <label htmlFor={`icao-${entry.id}-lang`}>{f.icaoLanguageName}</label>
                <input
                  id={`icao-${entry.id}-lang`}
                  list="icao-languages-list"
                  className="input"
                  value={entry.language}
                  placeholder="English"
                  onChange={(e) =>
                    updateIcaoList(updateById(icaoLanguages, entry.id, { language: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`icao-${entry.id}-level`}>{f.icaoLevelLabel}</label>
                <select
                  id={`icao-${entry.id}-level`}
                  className="input"
                  value={entry.level}
                  onChange={(e) =>
                    updateIcaoList(
                      updateById(icaoLanguages, entry.id, {
                        level: Number(e.target.value) as 4 | 5 | 6,
                      })
                    )
                  }
                >
                  <option value={6}>{f.icaoLevel6}</option>
                  <option value={5}>{f.icaoLevel5}</option>
                  <option value={4}>{f.icaoLevel4}</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor={`icao-${entry.id}-exp`}>{f.icaoExpiryLabel}</label>
                <input
                  id={`icao-${entry.id}-exp`}
                  className="input mono"
                  value={entry.expiry ?? ''}
                  placeholder={entry.level === 6 ? f.icaoPermanentHint : 'MM/YYYY'}
                  onChange={(e) =>
                    updateIcaoList(updateById(icaoLanguages, entry.id, { expiry: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="sub-block-header">
        <h3>{f.typeRatingsHeading}</h3>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            updateRatings([
              ...licenses.typeRatings,
              {
                id: makeId('tr'),
                aircraft: '',
                role: 'MPA / IR',
                status: lang === 'en' ? 'Current' : 'Vigente',
                validUntil: '',
              },
            ])
          }
        >
          <Plus size={13} aria-hidden="true" />
          <span>{f.addRating}</span>
        </button>
      </div>

      <div className="repeat-list">
        {licenses.typeRatings.map((tr, index) => (
          <div key={tr.id} className="repeat-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.ratingItem} #{index + 1}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteRating}
                title={f.deleteRating}
                onClick={() => updateRatings(removeById(licenses.typeRatings, tr.id))}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="field-grid">
              <div className="field field-full">
                <label htmlFor={`tr-${tr.id}-aircraft`}>{f.aircraftClass}</label>
                <input
                  id={`tr-${tr.id}-aircraft`}
                  className="input"
                  value={tr.aircraft}
                  placeholder="Airbus A320 Family (A319/A320/A321)"
                  onChange={(e) =>
                    updateRatings(updateById(licenses.typeRatings, tr.id, { aircraft: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`tr-${tr.id}-role`}>{f.privileges}</label>
                <input
                  id={`tr-${tr.id}-role`}
                  className="input"
                  value={tr.role}
                  placeholder="MPA / IR / PIC"
                  onChange={(e) =>
                    updateRatings(updateById(licenses.typeRatings, tr.id, { role: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`tr-${tr.id}-valid`}>{f.validity}</label>
                <input
                  id={`tr-${tr.id}-valid`}
                  className="input"
                  value={tr.validUntil}
                  placeholder="10/2027"
                  onChange={(e) =>
                    updateRatings(updateById(licenses.typeRatings, tr.id, { validUntil: e.target.value }))
                  }
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`tr-${tr.id}-status`}>{f.statusDetail}</label>
                <input
                  id={`tr-${tr.id}-status`}
                  className="input"
                  value={tr.status}
                  onChange={(e) =>
                    updateRatings(updateById(licenses.typeRatings, tr.id, { status: e.target.value }))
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
