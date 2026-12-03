export type Language = 'es' | 'en';

export type TemplateId = 'easa-classic' | 'faa-major' | 'cadet-frozen-atpl';

export type PageFormat = 'A4' | 'Letter';

export type DensityMode = 'compact' | 'standard' | 'spacious';

export type CvSectionKey =
  | 'summary'
  | 'licenses'
  | 'hours'
  | 'experience'
  | 'otherExperience'
  | 'education'
  | 'certifications';

export interface LayoutOptions {
  density: DensityMode;
  sectionOrder: CvSectionKey[];
  hiddenSections: CvSectionKey[];
}

export type LeftTab = 'form' | 'html';
export type RightTab = 'preview' | 'ats' | 'plaintext';

export interface TypeRating {
  id: string;
  aircraft: string;
  role: string;
  status: string;
  validUntil: string;
}

export interface AircraftHours {
  id: string;
  aircraft: string;
  hours: string;
  role: string;
}

export type ExperienceCategory = 'aviation' | 'non-aviation';

export interface FlightExperience {
  id: string;
  category?: ExperienceCategory;
  operator: string;
  role: string;
  aircraft: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string[];
}

export interface AviationEducation {
  id: string;
  institution: string;
  program: string;
  location: string;
  period: string;
  details: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  detail: string;
}

export interface PilotCVData {
  personal: {
    fullName: string;
    rankTitle: string;
    location: string;
    email: string;
    phone: string;
    linkedin: string;
    nationality: string;
    rightToWork: string;
    availability: string;
  };
  licenses: {
    authority: string;
    licenseType: string;
    licenseNumber: string;
    medicalClass: string;
    icaoEnglish: string;
    endorsements: string;
    typeRatings: TypeRating[];
  };
  flightHours: {
    totalTime: string;
    pic: string;
    picus: string;
    sic: string;
    multiEngine: string;
    multiPilot: string;
    jetTurbine: string;
    ifr: string;
    night: string;
    simulator: string;
    breakdown: AircraftHours[];
  };
  summary: string;
  experience: FlightExperience[];
  education: AviationEducation[];
  certifications: CertificationItem[];
  languages: string;
}

export type AtsCheckStatus = 'pass' | 'warning' | 'error';
export type AtsCheckCategory = 'structure' | 'formatting' | 'aviation';

export interface AtsCheckItem {
  id: string;
  title: string;
  category: AtsCheckCategory;
  status: AtsCheckStatus;
  impact: number;
  message: string;
  suggestion?: string;
}

export interface AtsReport {
  score: number;
  grade: 'excellent' | 'good' | 'needs-work' | 'critical';
  gradeLabel: string;
  checks: AtsCheckItem[];
  extractedText: string;
  wordCount: number;
  charCount: number;
  detectedKeywords: string[];
  missingKeywords: string[];
  errorCount: number;
  warningCount: number;
  passCount: number;
}

export interface TemplateMetadata {
  id: TemplateId;
  name: Record<Language, string>;
  shortName: Record<Language, string>;
  region: Record<Language, string>;
  defaultPageFormat: PageFormat;
  description: Record<Language, string>;
}

export interface PilotPreset {
  id: string;
  label: Record<Language, string>;
  description: Record<Language, string>;
  recommendedTemplate: TemplateId;
  recommendedFormat: PageFormat;
  data: Record<Language, PilotCVData>;
}

export type DocumentMode = 'cv' | 'cover-letter';

export interface CoverLetterData {
  recipientName: string;
  companyName: string;
  roleTitle: string;
  location: string;
  date: string;
  subject: string;
  salutation: string;
  opening: string;
  body: string;
  closing: string;
  signature: string;
  targetKeywords: string;
}

export interface CvProfile {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  pilotData: PilotCVData;
  templateId: TemplateId;
  pageFormat: PageFormat;
  htmlCode: string;
  isCustomHtml: boolean;
  activePresetId: string | null;
  layoutOptions: LayoutOptions;
  coverLetter: CoverLetterData;
  coverLetterHtml: string;
  isCustomCoverLetterHtml: boolean;
}

export interface WorkspaceStore {
  schemaVersion: 4;
  lang: Language;
  activeProfileId: string;
  profiles: CvProfile[];
}

export interface WorkspaceBackupEnvelope {
  app: 'cv.pilot';
  schemaVersion: 1;
  exportedAt: string;
  mode: 'workspace' | 'profile';
  activeProfileId: string;
  profiles: CvProfile[];
}

export type WorkspaceBackupImportError = 'invalid_json' | 'invalid_schema' | 'empty_profiles';

export type WorkspaceBackupImportResult =
  | { ok: true; store: WorkspaceStore; importedCount: number }
  | { ok: false; error: WorkspaceBackupImportError };

