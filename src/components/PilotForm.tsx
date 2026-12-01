import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Clock,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, PilotCVData } from '../types/pilot';
import { CertificationsSection } from './form/CertificationsSection';
import { EducationSection } from './form/EducationSection';
import { ExperienceSection } from './form/ExperienceSection';
import { FlightHoursSection } from './form/FlightHoursSection';
import { LicensesSection } from './form/LicensesSection';
import { PersonalSection } from './form/PersonalSection';

type FormSection = 'personal' | 'licenses' | 'hours' | 'experience' | 'education' | 'extras';

interface PilotFormProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
  isCustomHtml: boolean;
  onResyncHtmlFromForm: () => void;
}

const SECTION_COMPONENTS: Record<
  FormSection,
  React.FC<{ lang: Language; data: PilotCVData; onChange: (next: PilotCVData) => void }>
> = {
  personal: PersonalSection,
  licenses: LicensesSection,
  hours: FlightHoursSection,
  experience: ExperienceSection,
  education: EducationSection,
  extras: CertificationsSection,
};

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

  const ActiveSectionComponent = SECTION_COMPONENTS[activeSection];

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
        <ActiveSectionComponent lang={lang} data={data} onChange={onChange} />
      </div>
    </div>
  );
};
