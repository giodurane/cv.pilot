import React from 'react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { Language, PilotCVData } from '../../types/pilot';

interface PersonalSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
}

export const PersonalSection: React.FC<PersonalSectionProps> = ({ lang, data, onChange }) => {
  const f = TRANSLATIONS[lang].form;

  const updatePersonal = (field: keyof PilotCVData['personal'], value: string) => {
    onChange({ ...data, personal: { ...data.personal, [field]: value } });
  };

  return (
    <div>
      <h2 className="form-section-title">{f.personalTitle}</h2>
      <p className="form-section-desc">{f.personalDesc}</p>

      <div className="field-grid">
        <div className="field field-full">
          <label htmlFor="f-fullName">{f.fullName}</label>
          <input
            id="f-fullName"
            name="fullName"
            className="input"
            autoComplete="name"
            enterKeyHint="next"
            value={data.personal.fullName}
            onChange={(e) => updatePersonal('fullName', e.target.value)}
            placeholder="CARLOS MENDOZA RUIZ"
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-rankTitle">{f.rankTitle}</label>
          <input
            id="f-rankTitle"
            name="rankTitle"
            className="input"
            autoComplete="organization-title"
            enterKeyHint="next"
            value={data.personal.rankTitle}
            onChange={(e) => updatePersonal('rankTitle', e.target.value)}
            placeholder="Senior First Officer — Airbus A320 Family | EASA ATPL(A)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-location">{f.location}</label>
          <input
            id="f-location"
            name="location"
            className="input"
            autoComplete="address-level2"
            enterKeyHint="next"
            value={data.personal.location}
            onChange={(e) => updatePersonal('location', e.target.value)}
            placeholder="Madrid (LEMD)"
          />
        </div>

        <div className="field">
          <label htmlFor="f-phone">{f.phone}</label>
          <input
            id="f-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="next"
            className="input"
            value={data.personal.phone}
            onChange={(e) => updatePersonal('phone', e.target.value)}
            placeholder="+34 000 000 000"
          />
        </div>

        <div className="field">
          <label htmlFor="f-email">{f.email}</label>
          <input
            id="f-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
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
            name="linkedin"
            type="url"
            inputMode="url"
            autoComplete="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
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
            name="nationality"
            autoComplete="country-name"
            enterKeyHint="next"
            className="input"
            value={data.personal.nationality}
            onChange={(e) => updatePersonal('nationality', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="f-availability">{f.availability}</label>
          <input
            id="f-availability"
            name="availability"
            enterKeyHint="next"
            className="input"
            value={data.personal.availability}
            onChange={(e) => updatePersonal('availability', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-rightToWork">{f.rightToWork}</label>
          <input
            id="f-rightToWork"
            name="rightToWork"
            enterKeyHint="next"
            className="input"
            value={data.personal.rightToWork}
            onChange={(e) => updatePersonal('rightToWork', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="f-summary">{f.summary}</label>
          <textarea
            id="f-summary"
            name="summary"
            className="textarea"
            rows={4}
            value={data.summary}
            onChange={(e) => onChange({ ...data, summary: e.target.value })}
            placeholder={f.summaryPlaceholder}
          />
        </div>
      </div>
    </div>
  );
};
