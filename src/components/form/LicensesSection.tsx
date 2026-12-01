import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { Language, PilotCVData, TypeRating } from '../../types/pilot';
import { makeId, removeById, updateById } from './formHelpers';

interface LicensesSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const LicensesSection: React.FC<LicensesSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;
  const { licenses } = data;

  const updateLicenses = (
    field: Exclude<keyof PilotCVData['licenses'], 'typeRatings'>,
    value: string
  ) => {
    onChange({ ...data, licenses: { ...licenses, [field]: value } });
  };

  const updateRatings = (nextRatings: TypeRating[]) => {
    onChange({ ...data, licenses: { ...licenses, typeRatings: nextRatings } });
  };

  return (
    <div>
      <h2 className="form-section-title">{f.licensesTitle}</h2>
      <p className="form-section-desc">{f.licensesDesc}</p>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="f-authority">{f.authority}</label>
          <input
            id="f-authority"
            name="authority"
            className="input"
            value={licenses.authority}
            onChange={(e) => updateLicenses('authority', e.target.value)}
            placeholder="EASA / FAA / UK CAA"
          />
        </div>

        <div className="field">
          <label htmlFor="f-licenseType">{f.licenseType}</label>
          <input
            id="f-licenseType"
            name="licenseType"
            className="input"
            value={licenses.licenseType}
            onChange={(e) => updateLicenses('licenseType', e.target.value)}
            placeholder="ATPL(A) / CPL(A) Frozen ATPL"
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
            placeholder="ESP.FCL.ATPL.048291"
          />
        </div>

        <div className="field">
          <label htmlFor="f-icaoEnglish">{f.icaoEnglish}</label>
          <input
            id="f-icaoEnglish"
            name="icaoEnglish"
            className="input"
            value={licenses.icaoEnglish}
            onChange={(e) => updateLicenses('icaoEnglish', e.target.value)}
            placeholder="ICAO Level 6"
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-medicalClass">{f.medicalClass}</label>
          <input
            id="f-medicalClass"
            name="medicalClass"
            className="input"
            value={licenses.medicalClass}
            onChange={(e) => updateLicenses('medicalClass', e.target.value)}
          />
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
          <Plus size={13} />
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
                <Trash2 size={14} />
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
