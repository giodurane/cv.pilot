import { normalizeEasaAuthority } from '../data/easaAuthorities';
import { PILOT_PRESETS } from '../data/presets';
import { defaultSectionOrderForTemplate, renderPilotTemplate } from '../templates/renderTemplates';
import type {
  CoverLetterData,
  CvProfile,
  CvSectionKey,
  DensityMode,
  IcaoLanguageEntry,
  Language,
  LayoutOptions,
  PageFormat,
  PilotCVData,
  TemplateId,
  WorkspaceStore,
} from '../types/pilot';
import { sanitizeHtml } from './htmlSanitizer';

export const WORKSPACE_V4_KEY = 'cv-pilot:workspace:v4';
export const WORKSPACE_V3_KEY = 'cv-pilot:workspace:v3';
export const MAX_PROFILE_IMPORT_BYTES = 2 * 1024 * 1024;

const VALID_TEMPLATES = new Set<TemplateId>(['cadet-frozen-atpl', 'easa-classic']);
const VALID_DENSITIES = new Set<DensityMode>(['compact', 'standard', 'spacious']);
const VALID_SECTION_KEYS = new Set<CvSectionKey>([
  'summary',
  'licenses',
  'hours',
  'experience',
  'otherExperience',
  'education',
  'certifications',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripDangerousKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(val);
    }
    return clean as T;
  }
  return value;
}

function cloneValue<T>(value: T): T {
  const cloned =
    typeof globalThis.structuredClone === 'function'
      ? globalThis.structuredClone(value)
      : (JSON.parse(JSON.stringify(value)) as T);
  return stripDangerousKeys(cloned);
}

function createProfileId(): string {
  const randomUuid = globalThis.crypto?.randomUUID;
  if (typeof randomUuid === 'function') {
    return randomUuid.call(globalThis.crypto);
  }
  return `profile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createUniqueProfileId(existingIds: Set<string>): string {
  let candidate = createProfileId();
  while (existingIds.has(candidate)) {
    candidate = createProfileId();
  }
  return candidate;
}

function normalizeTemplateId(value: unknown): TemplateId | null {
  if (value === 'faa-major') return 'cadet-frozen-atpl';
  if (typeof value === 'string' && VALID_TEMPLATES.has(value as TemplateId)) {
    return value as TemplateId;
  }
  return null;
}

function normalizePageFormat(value: unknown): PageFormat | null {
  if (value === 'A4' || value === 'Letter') return 'A4';
  return null;
}

function isValidDensity(value: unknown): value is DensityMode {
  return typeof value === 'string' && VALID_DENSITIES.has(value as DensityMode);
}

function isValidSectionKey(value: unknown): value is CvSectionKey {
  return typeof value === 'string' && VALID_SECTION_KEYS.has(value as CvSectionKey);
}

function defaultLayoutForTemplate(templateId: TemplateId): LayoutOptions {
  return {
    density: 'standard',
    sectionOrder: defaultSectionOrderForTemplate(templateId),
    hiddenSections: [],
  };
}

function normalizeLayoutOptions(raw: unknown, templateId: TemplateId): LayoutOptions {
  const fallback = defaultLayoutForTemplate(templateId);
  if (!isPlainObject(raw)) {
    return fallback;
  }

  const density: DensityMode = isValidDensity(raw.density) ? raw.density : fallback.density;

  const rawOrder = Array.isArray(raw.sectionOrder)
    ? raw.sectionOrder.filter(isValidSectionKey)
    : [];
  const sectionOrder = rawOrder.length > 0 ? rawOrder : fallback.sectionOrder;

  const hiddenSections = Array.isArray(raw.hiddenSections)
    ? raw.hiddenSections.filter(isValidSectionKey)
    : [];

  return {
    density,
    sectionOrder,
    hiddenSections,
  };
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isValidPilotCVData(raw: unknown): raw is PilotCVData {
  if (!isPlainObject(raw)) return false;
  if (
    !isPlainObject(raw.personal) ||
    typeof raw.personal.fullName !== 'string' ||
    typeof raw.personal.location !== 'string' ||
    !isOptionalString(raw.personal.rankTitle) ||
    !isOptionalString(raw.personal.email) ||
    !isOptionalString(raw.personal.phone) ||
    !isOptionalString(raw.personal.linkedin) ||
    !isOptionalString(raw.personal.nationality) ||
    !isOptionalString(raw.personal.rightToWork) ||
    !isOptionalString(raw.personal.availability)
  ) {
    return false;
  }
  if (
    !isPlainObject(raw.licenses) ||
    !isOptionalString(raw.licenses.authority) ||
    !isOptionalString(raw.licenses.licenseType) ||
    !isOptionalString(raw.licenses.licenseNumber) ||
    !isOptionalString(raw.licenses.medicalClass) ||
    !isOptionalString(raw.licenses.medicalExpiry) ||
    !isOptionalString(raw.licenses.medicalRestrictions) ||
    !isOptionalString(raw.licenses.icaoEnglish) ||
    !isOptionalString(raw.licenses.endorsements) ||
    (raw.licenses.icaoLanguages !== undefined &&
      (!Array.isArray(raw.licenses.icaoLanguages) ||
        !raw.licenses.icaoLanguages.every(
          (entry) =>
            isPlainObject(entry) &&
            isOptionalString(entry.id) &&
            isOptionalString(entry.language) &&
            (entry.level === undefined ||
              entry.level === 4 ||
              entry.level === 5 ||
              entry.level === 6) &&
            isOptionalString(entry.expiry)
        ))) ||
    !Array.isArray(raw.licenses.typeRatings) ||
    !raw.licenses.typeRatings.every(
      (item) =>
        isPlainObject(item) &&
        isOptionalString(item.id) &&
        isOptionalString(item.aircraft) &&
        isOptionalString(item.role) &&
        isOptionalString(item.status) &&
        isOptionalString(item.validUntil)
    )
  ) {
    return false;
  }
  if (
    !isPlainObject(raw.flightHours) ||
    !isOptionalString(raw.flightHours.totalTime) ||
    !isOptionalString(raw.flightHours.pic) ||
    !isOptionalString(raw.flightHours.picus) ||
    !isOptionalString(raw.flightHours.sic) ||
    !isOptionalString(raw.flightHours.fi) ||
    !isOptionalString(raw.flightHours.multiEngine) ||
    !isOptionalString(raw.flightHours.multiPilot) ||
    !isOptionalString(raw.flightHours.jetTurbine) ||
    !isOptionalString(raw.flightHours.ifr) ||
    !isOptionalString(raw.flightHours.night) ||
    !isOptionalString(raw.flightHours.simulator) ||
    !Array.isArray(raw.flightHours.breakdown) ||
    !raw.flightHours.breakdown.every(
      (item) =>
        isPlainObject(item) &&
        isOptionalString(item.id) &&
        isOptionalString(item.aircraft) &&
        isOptionalString(item.hours) &&
        isOptionalString(item.role)
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(raw.experience) ||
    !raw.experience.every(
      (item) =>
        isPlainObject(item) &&
        isOptionalString(item.id) &&
        (item.category === undefined ||
          item.category === 'aviation' ||
          item.category === 'non-aviation') &&
        isOptionalString(item.operator) &&
        isOptionalString(item.role) &&
        isOptionalString(item.aircraft) &&
        isOptionalString(item.location) &&
        isOptionalString(item.startDate) &&
        isOptionalString(item.endDate) &&
        (item.highlights === undefined ||
          (Array.isArray(item.highlights) && item.highlights.every((h) => typeof h === 'string')))
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(raw.education) ||
    !raw.education.every(
      (item) =>
        isPlainObject(item) &&
        isOptionalString(item.id) &&
        isOptionalString(item.institution) &&
        isOptionalString(item.program) &&
        isOptionalString(item.location) &&
        isOptionalString(item.period) &&
        isOptionalString(item.startMonth) &&
        isOptionalString(item.startYear) &&
        isOptionalString(item.endMonth) &&
        isOptionalString(item.endYear) &&
        (item.isCurrent === undefined || typeof item.isCurrent === 'boolean') &&
        isOptionalString(item.details)
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(raw.certifications) ||
    !raw.certifications.every(
      (item) =>
        isPlainObject(item) &&
        isOptionalString(item.id) &&
        isOptionalString(item.name) &&
        isOptionalString(item.detail)
    )
  ) {
    return false;
  }
  if (typeof raw.summary !== 'string' || !isOptionalString(raw.languages)) return false;
  return true;
}

function migrateIcaoLanguages(licenses: PilotCVData['licenses']): IcaoLanguageEntry[] {
  if (Array.isArray(licenses.icaoLanguages) && licenses.icaoLanguages.length > 0) {
    return licenses.icaoLanguages.slice(0, 3).map((entry, idx) => ({
      id: typeof entry.id === 'string' && entry.id ? entry.id : `icao-${idx + 1}`,
      language: typeof entry.language === 'string' ? entry.language : 'English',
      level: entry.level === 4 || entry.level === 5 || entry.level === 6 ? entry.level : 6,
      expiry: typeof entry.expiry === 'string' ? entry.expiry : '',
    }));
  }

  const legacy = (licenses.icaoEnglish ?? '').trim();
  if (!legacy) {
    return [{ id: 'icao-1', language: 'English', level: 6, expiry: '' }];
  }
  const levelMatch = legacy.match(/[456]/);
  const parsedLevel = levelMatch ? (Number(levelMatch[0]) as 4 | 5 | 6) : 6;
  return [{ id: 'icao-1', language: 'English', level: parsedLevel, expiry: '' }];
}

function asStr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

const SAFE_PHOTO_DATA_URL_RE =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_PHOTO_DATA_URL_LENGTH = 200_000;

export function sanitizePhotoDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_PHOTO_DATA_URL_LENGTH) return undefined;
  if (!SAFE_PHOTO_DATA_URL_RE.test(trimmed)) return undefined;
  return trimmed;
}

function migratePilotCVData(rawData: PilotCVData): PilotCVData {

  const cloned = cloneValue(rawData);
  const personal = cloned.personal;
  const licenses = cloned.licenses;
  const fh = cloned.flightHours;
  const legacyMed = (licenses.medicalClass ?? '').trim();
  const sanitizedPhoto = sanitizePhotoDataUrl(personal.photo);

  const whitelisted: PilotCVData = {
    personal: {
      fullName: asStr(personal.fullName),
      rankTitle: asStr(personal.rankTitle),
      location: asStr(personal.location),
      email: asStr(personal.email),
      phone: asStr(personal.phone),
      linkedin: asStr(personal.linkedin),
      nationality: asStr(personal.nationality),
      rightToWork: asStr(personal.rightToWork),
      availability: asStr(personal.availability),
      ...(sanitizedPhoto ? { photo: sanitizedPhoto } : {}),
      ...(typeof personal.showPhoto === 'boolean' ? { showPhoto: personal.showPhoto } : {}),
    },
    licenses: {
      authority: normalizeEasaAuthority(licenses.authority),
      licenseType: asStr(licenses.licenseType),
      licenseNumber: asStr(licenses.licenseNumber),
      medicalExpiry: asStr(licenses.medicalExpiry),
      medicalRestrictions:
        typeof licenses.medicalRestrictions === 'string'
          ? licenses.medicalRestrictions
          : legacyMed && !/class\s*1|clase\s*1/i.test(legacyMed)
            ? legacyMed
            : '',
      ...(typeof licenses.medicalClass === 'string' ? { medicalClass: licenses.medicalClass } : {}),
      icaoLanguages: migrateIcaoLanguages(licenses),
      ...(typeof licenses.icaoEnglish === 'string' ? { icaoEnglish: licenses.icaoEnglish } : {}),
      endorsements: asStr(licenses.endorsements),
      typeRatings: licenses.typeRatings.map((item, idx) => ({
        id: asStr(item.id, `tr-${idx + 1}`),
        aircraft: asStr(item.aircraft),
        role: asStr(item.role),
        status: asStr(item.status),
        validUntil: asStr(item.validUntil),
      })),
    },
    flightHours: {
      totalTime: asStr(fh.totalTime),
      pic: asStr(fh.pic),
      picus: asStr(fh.picus),
      sic: asStr(fh.sic),
      fi: asStr(fh.fi),
      multiEngine: asStr(fh.multiEngine),
      multiPilot: asStr(fh.multiPilot),
      jetTurbine: asStr(fh.jetTurbine),
      ifr: asStr(fh.ifr),
      night: asStr(fh.night),
      simulator: asStr(fh.simulator),
      breakdown: fh.breakdown.map((item, idx) => ({
        id: asStr(item.id, `ac-${idx + 1}`),
        aircraft: asStr(item.aircraft),
        hours: asStr(item.hours),
        role: asStr(item.role),
      })),
    },
    summary: asStr(cloned.summary),
    experience: cloned.experience.map((item, idx) => ({
      id: asStr(item.id, `exp-${idx + 1}`),
      ...(item.category === 'aviation' || item.category === 'non-aviation'
        ? { category: item.category }
        : {}),
      operator: asStr(item.operator),
      role: asStr(item.role),
      aircraft: asStr(item.aircraft),
      location: asStr(item.location),
      startDate: asStr(item.startDate),
      endDate: asStr(item.endDate),
      highlights: Array.isArray(item.highlights)
        ? item.highlights.filter((h): h is string => typeof h === 'string')
        : [],
    })),
    education: cloned.education.map((item, idx) => ({
      id: asStr(item.id, `edu-${idx + 1}`),
      institution: asStr(item.institution),
      program: asStr(item.program),
      location: asStr(item.location),
      period: asStr(item.period),
      ...(typeof item.startMonth === 'string' ? { startMonth: item.startMonth } : {}),
      ...(typeof item.startYear === 'string' ? { startYear: item.startYear } : {}),
      ...(typeof item.endMonth === 'string' ? { endMonth: item.endMonth } : {}),
      ...(typeof item.endYear === 'string' ? { endYear: item.endYear } : {}),
      ...(typeof item.isCurrent === 'boolean' ? { isCurrent: item.isCurrent } : {}),
      details: asStr(item.details),
    })),
    certifications: cloned.certifications.map((item, idx) => ({
      id: asStr(item.id, `cert-${idx + 1}`),
      name: asStr(item.name),
      detail: asStr(item.detail),
    })),
    ...(typeof cloned.languages === 'string' ? { languages: cloned.languages } : {}),
  };

  return whitelisted;
}

function createDefaultCoverLetter(lang: Language, pilotData?: PilotCVData): CoverLetterData {
  const signature =
    (typeof pilotData?.personal?.fullName === 'string' ? pilotData.personal.fullName.trim() : '') ||
    (lang === 'es' ? 'Candidato/a' : 'Candidate');
  const location =
    typeof pilotData?.personal?.location === 'string' ? pilotData.personal.location.trim() : '';

  if (lang === 'es') {
    return {
      recipientName: 'Equipo de Selección de Pilotos',
      companyName: '',
      roleTitle: '',
      location,
      date: '',
      subject: 'Candidatura — Piloto',
      salutation: 'Estimado equipo de selección:',
      opening: '',
      body: '',
      closing: 'Agradezco su tiempo y consideración. Quedo a su disposición para una entrevista.',
      signature,
      targetKeywords: '',
    };
  }

  return {
    recipientName: 'Flight Crew Recruitment Team',
    companyName: '',
    roleTitle: '',
    location,
    date: '',
    subject: 'Application — Flight Crew Position',
    salutation: 'Dear Recruitment Team,',
    opening: '',
    body: '',
    closing: 'Thank you for your time and consideration. I welcome the opportunity to discuss my qualifications.',
    signature,
    targetKeywords: '',
  };
}

function normalizeCoverLetter(
  raw: unknown,
  lang: Language,
  pilotData: PilotCVData
): CoverLetterData {
  const defaults = createDefaultCoverLetter(lang, pilotData);
  if (!isPlainObject(raw)) {
    return defaults;
  }

  return {
    recipientName: typeof raw.recipientName === 'string' ? raw.recipientName : defaults.recipientName,
    companyName: typeof raw.companyName === 'string' ? raw.companyName : defaults.companyName,
    roleTitle: typeof raw.roleTitle === 'string' ? raw.roleTitle : defaults.roleTitle,
    location: typeof raw.location === 'string' ? raw.location : defaults.location,
    date: typeof raw.date === 'string' ? raw.date : defaults.date,
    subject: typeof raw.subject === 'string' ? raw.subject : defaults.subject,
    salutation: typeof raw.salutation === 'string' ? raw.salutation : defaults.salutation,
    opening: typeof raw.opening === 'string' ? raw.opening : defaults.opening,
    body: typeof raw.body === 'string' ? raw.body : defaults.body,
    closing: typeof raw.closing === 'string' ? raw.closing : defaults.closing,
    signature: typeof raw.signature === 'string' ? raw.signature : defaults.signature,
    targetKeywords: typeof raw.targetKeywords === 'string' ? raw.targetKeywords : defaults.targetKeywords,
  };
}

function normalizeProfile(raw: unknown, fallbackLang: Language): CvProfile | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;
  const templateId = normalizeTemplateId(raw.templateId);
  if (!templateId) return null;
  const pageFormat = normalizePageFormat(raw.pageFormat);
  if (!pageFormat) return null;
  if (typeof raw.htmlCode !== 'string' || raw.htmlCode.length === 0) return null;
  if (!isValidPilotCVData(raw.pilotData)) return null;

  const now = new Date().toISOString();
  const pilotData = migratePilotCVData(raw.pilotData);
  const safeHtmlCode = sanitizeHtml(raw.htmlCode);
  if (safeHtmlCode.trim().length === 0) return null;
  const safeCoverLetterHtml =
    typeof raw.coverLetterHtml === 'string' && raw.coverLetterHtml.trim().length > 0
      ? sanitizeHtml(raw.coverLetterHtml)
      : '';

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
    pilotData,
    templateId,
    pageFormat,
    htmlCode: safeHtmlCode,
    isCustomHtml: Boolean(raw.isCustomHtml),
    activePresetId: typeof raw.activePresetId === 'string' ? raw.activePresetId : null,
    layoutOptions: normalizeLayoutOptions(raw.layoutOptions, templateId),
    coverLetter: normalizeCoverLetter(raw.coverLetter, fallbackLang, pilotData),
    coverLetterHtml: safeCoverLetterHtml,
    isCustomCoverLetterHtml: Boolean(raw.isCustomCoverLetterHtml),
  };
}

function createDefaultStore(defaultLang: Language): WorkspaceStore {
  const defaultPreset = PILOT_PRESETS[0];
  const templateId = defaultPreset.recommendedTemplate;
  const pageFormat = defaultPreset.recommendedFormat;
  const pilotData = cloneValue(defaultPreset.data[defaultLang]);
  const layoutOptions = defaultLayoutForTemplate(templateId);
  const now = new Date().toISOString();
  const id = createProfileId();

  const profile: CvProfile = {
    id,
    name: defaultLang === 'es' ? 'Perfil Principal' : 'Main Profile',
    createdAt: now,
    updatedAt: now,
    pilotData,
    templateId,
    pageFormat,
    htmlCode: renderPilotTemplate(templateId, pilotData, pageFormat, defaultLang, layoutOptions),
    isCustomHtml: false,
    activePresetId: defaultPreset.id,
    layoutOptions,
    coverLetter: createDefaultCoverLetter(defaultLang, pilotData),
    coverLetterHtml: '',
    isCustomCoverLetterHtml: false,
  };

  return {
    schemaVersion: 4,
    lang: defaultLang,
    activeProfileId: id,
    profiles: [profile],
  };
}

function tryLoadV4Store(defaultLang: Language): WorkspaceStore | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_V4_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed) || parsed.schemaVersion !== 4 || !Array.isArray(parsed.profiles)) {
      return null;
    }

    const lang: Language =
      parsed.lang === 'es' ? 'es' : parsed.lang === 'en' ? 'en' : defaultLang;

    const normalizedProfiles: CvProfile[] = [];
    for (const item of parsed.profiles) {
      const normalized = normalizeProfile(item, lang);
      if (!normalized) {
        return null;
      }
      normalizedProfiles.push(normalized);
    }

    if (normalizedProfiles.length === 0) {
      return null;
    }

    const usedIds = new Set<string>();
    const dedupedProfiles = normalizedProfiles.map((profile) => {
      if (!usedIds.has(profile.id)) {
        usedIds.add(profile.id);
        return profile;
      }
      const nextId = createUniqueProfileId(usedIds);
      usedIds.add(nextId);
      return { ...profile, id: nextId };
    });

    const trimmedActiveId =
      typeof parsed.activeProfileId === 'string' ? parsed.activeProfileId.trim() : '';
    const activeId =
      trimmedActiveId && dedupedProfiles.some((p) => p.id === trimmedActiveId)
        ? trimmedActiveId
        : dedupedProfiles[0].id;

    return {
      schemaVersion: 4,
      lang,
      activeProfileId: activeId,
      profiles: dedupedProfiles,
    };
  } catch {
    return null;
  }
}

function tryMigrateV3Store(defaultLang: Language): WorkspaceStore | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_V3_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    const candidatePilotData = isPlainObject(parsed.pilotData)
      ? cloneValue(parsed.pilotData)
      : parsed.pilotData;
    if (
      isPlainObject(candidatePilotData) &&
      isPlainObject(candidatePilotData.personal) &&
      (candidatePilotData.personal.location === undefined ||
        candidatePilotData.personal.location === null)
    ) {
      candidatePilotData.personal.location = '';
    }

    const templateId = normalizeTemplateId(parsed.templateId);
    const pageFormat = normalizePageFormat(parsed.pageFormat);
    if (
      !isValidPilotCVData(candidatePilotData) ||
      !templateId ||
      !pageFormat ||
      typeof parsed.htmlCode !== 'string' ||
      parsed.htmlCode.length === 0
    ) {
      return null;
    }

    const lang: Language =
      parsed.lang === 'es' ? 'es' : parsed.lang === 'en' ? 'en' : defaultLang;
    const pilotData = migratePilotCVData(candidatePilotData);
    const now = new Date().toISOString();
    const id = createProfileId();
    const profileName =
      pilotData.personal.fullName.trim() || (lang === 'es' ? 'Perfil Principal' : 'Main Profile');

    const profile: CvProfile = {
      id,
      name: profileName,
      createdAt: now,
      updatedAt: now,
      pilotData,
      templateId,
      pageFormat,
      htmlCode: parsed.htmlCode,
      isCustomHtml: Boolean(parsed.isCustomHtml),
      activePresetId: typeof parsed.activePresetId === 'string' ? parsed.activePresetId : null,
      layoutOptions: normalizeLayoutOptions(parsed.layoutOptions, templateId),
      coverLetter: createDefaultCoverLetter(lang, pilotData),
      coverLetterHtml: '',
      isCustomCoverLetterHtml: false,
    };

    const migrated: WorkspaceStore = {
      schemaVersion: 4,
      lang,
      activeProfileId: id,
      profiles: [profile],
    };

    saveWorkspaceStore(migrated);
    return migrated;
  } catch {
    return null;
  }
}

export function loadWorkspaceStore(defaultLang: Language = 'en'): WorkspaceStore {
  const v4 = tryLoadV4Store(defaultLang);
  if (v4) return v4;

  const migrated = tryMigrateV3Store(defaultLang);
  if (migrated) return migrated;

  return createDefaultStore(defaultLang);
}

export function saveWorkspaceStore(store: WorkspaceStore): void {
  try {
    localStorage.setItem(WORKSPACE_V4_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createProfile(
  store: WorkspaceStore,
  name: string,
  seed?: Partial<CvProfile>
): WorkspaceStore {
  const defaultPreset = PILOT_PRESETS[0];
  const existingIds = new Set(store.profiles.map((p) => p.id));
  const id = createUniqueProfileId(existingIds);
  const now = new Date().toISOString();

  const templateId: TemplateId = seed?.templateId ?? defaultPreset.recommendedTemplate;
  const pageFormat: PageFormat = seed?.pageFormat ?? defaultPreset.recommendedFormat;
  const pilotData: PilotCVData = cloneValue(seed?.pilotData ?? defaultPreset.data[store.lang]);
  const layoutOptions: LayoutOptions = seed?.layoutOptions
    ? normalizeLayoutOptions(cloneValue(seed.layoutOptions), templateId)
    : defaultLayoutForTemplate(templateId);
  const htmlCode =
    seed?.htmlCode ??
    renderPilotTemplate(templateId, pilotData, pageFormat, store.lang, layoutOptions);
  const coverLetter = seed?.coverLetter
    ? cloneValue(seed.coverLetter)
    : createDefaultCoverLetter(store.lang, pilotData);
  const resolvedName =
    name.trim() || (store.lang === 'es' ? 'Nuevo Perfil' : 'New Profile');

  const newProfile: CvProfile = {
    id,
    name: resolvedName,
    createdAt: seed?.createdAt ?? now,
    updatedAt: seed?.updatedAt ?? now,
    pilotData,
    templateId,
    pageFormat,
    htmlCode,
    isCustomHtml: seed?.isCustomHtml ?? false,
    activePresetId: seed?.activePresetId !== undefined ? seed.activePresetId : defaultPreset.id,
    layoutOptions,
    coverLetter,
    coverLetterHtml: seed?.coverLetterHtml ?? '',
    isCustomCoverLetterHtml: seed?.isCustomCoverLetterHtml ?? false,
  };

  return {
    ...store,
    activeProfileId: id,
    profiles: [...store.profiles, newProfile],
  };
}

export function duplicateProfile(
  store: WorkspaceStore,
  profileId: string,
  copySuffix = ' (Copy)'
): WorkspaceStore {
  const target = store.profiles.find((p) => p.id === profileId);
  if (!target) return store;

  const existingIds = new Set(store.profiles.map((p) => p.id));
  const newId = createUniqueProfileId(existingIds);
  const now = new Date().toISOString();
  const cloned = cloneValue(target);

  const duplicated: CvProfile = {
    ...cloned,
    id: newId,
    name: `${target.name}${copySuffix}`,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ...store,
    activeProfileId: newId,
    profiles: [...store.profiles, duplicated],
  };
}

export function renameProfile(
  store: WorkspaceStore,
  profileId: string,
  newName: string
): WorkspaceStore {
  const trimmed = newName.trim();
  if (!trimmed) return store;
  if (!store.profiles.some((p) => p.id === profileId)) return store;

  const now = new Date().toISOString();
  return {
    ...store,
    profiles: store.profiles.map((profile) =>
      profile.id === profileId
        ? { ...profile, name: trimmed, updatedAt: now }
        : profile
    ),
  };
}

export function deleteProfile(store: WorkspaceStore, profileId: string): WorkspaceStore {
  if (store.profiles.length <= 1) return store;

  const remaining = store.profiles.filter((p) => p.id !== profileId);
  if (remaining.length === store.profiles.length) return store;

  const nextActiveId =
    store.activeProfileId === profileId ? remaining[0].id : store.activeProfileId;

  return {
    ...store,
    activeProfileId: nextActiveId,
    profiles: remaining,
  };
}

export function switchProfile(store: WorkspaceStore, profileId: string): WorkspaceStore {
  if (store.activeProfileId === profileId) return store;
  if (!store.profiles.some((p) => p.id === profileId)) return store;

  return {
    ...store,
    activeProfileId: profileId,
  };
}

export interface ProfileExportEnvelope {
  schemaVersion: 4;
  exportedAt: string;
  profile: CvProfile;
}

export type ProfileImportResult =
  | { ok: true; profile: CvProfile }
  | { ok: false; error: string };

export function exportProfileToJson(profile: CvProfile): string {
  const sanitized = normalizeProfile(profile, 'en') ?? profile;
  const payload: ProfileExportEnvelope = {
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    profile: sanitized,
  };
  return JSON.stringify(payload, null, 2);
}

export function importProfileFromJson(
  jsonText: string,
  fallbackLang: Language = 'en'
): ProfileImportResult {
  const errEmpty =
    fallbackLang === 'es'
      ? 'El archivo JSON está vacío.'
      : 'The JSON file is empty.';
  const errTooLarge =
    fallbackLang === 'es'
      ? 'El archivo JSON supera el límite máximo permitido de 2 MB.'
      : 'The JSON file exceeds the maximum allowed size of 2 MB.';
  const errInvalidJson =
    fallbackLang === 'es'
      ? 'El archivo no contiene JSON válido.'
      : 'The file does not contain valid JSON.';
  const errInvalidSchema =
    fallbackLang === 'es'
      ? 'Estructura de perfil inválida o versión de esquema incompatible.'
      : 'Invalid profile structure or unsupported schema version.';

  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: errEmpty };
  }

  if (jsonText.length > MAX_PROFILE_IMPORT_BYTES) {
    return { ok: false, error: errTooLarge };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: errInvalidJson };
  }

  const cleaned = stripDangerousKeys(parsed);
  if (!isPlainObject(cleaned)) {
    return { ok: false, error: errInvalidSchema };
  }

  let candidate: unknown = cleaned;
  if ('profile' in cleaned) {
    if (cleaned.schemaVersion !== undefined && cleaned.schemaVersion !== 4) {
      return { ok: false, error: errInvalidSchema };
    }
    candidate = cleaned.profile;
  }

  const normalized = normalizeProfile(candidate, fallbackLang);
  if (!normalized) {
    return { ok: false, error: errInvalidSchema };
  }

  return { ok: true, profile: normalized };
}

export function upsertImportedProfile(
  store: WorkspaceStore,
  imported: CvProfile
): WorkspaceStore {
  const existingIds = new Set(store.profiles.map((p) => p.id));
  const id = existingIds.has(imported.id)
    ? createUniqueProfileId(existingIds)
    : imported.id;
  const now = new Date().toISOString();
  const normalized = normalizeProfile({ ...imported, id, updatedAt: now }, store.lang);
  if (!normalized) return store;

  return {
    ...store,
    activeProfileId: normalized.id,
    profiles: [...store.profiles, normalized],
  };
}
