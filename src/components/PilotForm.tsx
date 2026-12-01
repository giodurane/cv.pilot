import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Clock,
  GraduationCap,
  Layers,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, LayoutOptions, PilotCVData } from '../types/pilot';
import { CertificationsSection } from './form/CertificationsSection';
import { EducationSection } from './form/EducationSection';
import { ExperienceSection } from './form/ExperienceSection';
import { FlightHoursSection } from './form/FlightHoursSection';
import { LayoutSection } from './form/LayoutSection';
import { LicensesSection } from './form/LicensesSection';
import { PersonalSection } from './form/PersonalSection';

type FormSection =
  | 'personal'
  | 'licenses'
  | 'hours'
  | 'experience'
  | 'education'
  | 'extras'
  | 'layout';

interface PilotFormProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
  layoutOptions: LayoutOptions;
  onLayoutChange: (next: LayoutOptions) => void;
  onResetSectionOrder: () => void;
  onNotify: (message: string) => void;
  isCustomHtml: boolean;
  onResyncHtmlFromForm: () => void;
}

export const PilotForm: React.FC<PilotFormProps> = ({
  lang,
  data,
  onChange,
  layoutOptions,
  onLayoutChange,
  onResetSectionOrder,
  onNotify,
  isCustomHtml,
  onResyncHtmlFromForm,
}) => {
  const [activeSection, setActiveSection] = useState<FormSection>('personal');
  const f = TRANSLATIONS[lang].form;

  const sections: Array<{ id: FormSection; label: string; icon: React.ReactNode }> = [
    { id: 'personal', label: f.sections.personal, icon: <User size={13} aria-hidden="true" /> },
    { id: 'licenses', label: f.sections.licenses, icon: <ShieldCheck size={13} aria-hidden="true" /> },
    { id: 'hours', label: f.sections.hours, icon: <Clock size={13} aria-hidden="true" /> },
    { id: 'experience', label: f.sections.experience, icon: <Briefcase size={13} aria-hidden="true" /> },
    { id: 'education', label: f.sections.education, icon: <GraduationCap size={13} aria-hidden="true" /> },
    { id: 'extras', label: f.sections.extras, icon: <Award size={13} aria-hidden="true" /> },
    { id: 'layout', label: f.sections.layout, icon: <Layers size={13} aria-hidden="true" /> },
  ];

  const renderSection = () => {
    switch (activeSection) {
      case 'personal':
        return <PersonalSection lang={lang} data={data} onChange={onChange} />;
      case 'licenses':
        return <LicensesSection lang={lang} data={data} onChange={onChange} />;
      case 'hours':
        return <FlightHoursSection lang={lang} data={data} onChange={onChange} onNotify={onNotify} />;
      case 'experience':
        return <ExperienceSection lang={lang} data={data} onChange={onChange} />;
      case 'education':
        return <EducationSection lang={lang} data={data} onChange={onChange} />;
      case 'extras':
        return <CertificationsSection lang={lang} data={data} onChange={onChange} />;
      case 'layout':
        return (
          <LayoutSection
            lang={lang}
            layout={layoutOptions}
            onLayoutChange={onLayoutChange}
            onResetOrder={onResetSectionOrder}
          />
        );
    }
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
            <RefreshCw size={12} aria-hidden="true" />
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

      <div className="form-scroll">{renderSection()}</div>
    </div>
  );
};
