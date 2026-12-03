import { PILOT_PRESETS } from '../data/presets';
import { defaultSectionOrderForTemplate, renderPilotTemplate } from '../templates/renderTemplates';
import type {
  CoverLetterData,
  CvProfile,
  CvSectionKey,
  DensityMode,
  Language,
  LayoutOptions,
  PageFormat,
  PilotCVData,
  TemplateId,
  WorkspaceBackupEnvelope,
  WorkspaceBackupImportResult,
  WorkspaceStore,
} from '../types/pilot';

export const WORKSPACE_V4_KEY = 'cv-pilot:workspace:v4';
export const WORKSPACE_V3_KEY = 'cv-pilot:workspace:v3';

const VALID_TEMPLATES = new Set<TemplateId>(['easa-classic', 'faa-major', 'cadet-frozen-atpl']);
const VALID_PAGE_FORMATS = new Set<PageFormat>(['A4', 'Letter']);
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

function isValidTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && VALID_TEMPLATES.has(value as TemplateId);
}

function isValidPageFormat(value: unknown): value is PageFormat {
  return typeof value === 'string' && VALID_PAGE_FORMATS.has(value as PageFormat);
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
    !isOptionalString(raw.licenses.icaoEnglish) ||
    !isOptionalString(raw.licenses.endorsements) ||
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
  if (typeof raw.summary !== 'string' || typeof raw.languages !== 'string') return false;
  return true;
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
  if (!isValidTemplateId(raw.templateId)) return null;
  if (!isValidPageFormat(raw.pageFormat)) return null;
  if (typeof raw.htmlCode !== 'string' || raw.htmlCode.length === 0) return null;
  if (!isValidPilotCVData(raw.pilotData)) return null;

  const now = new Date().toISOString();
  const pilotData = cloneValue(raw.pilotData);

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
    pilotData,
    templateId: raw.templateId,
    pageFormat: raw.pageFormat,
    htmlCode: raw.htmlCode,
    isCustomHtml: Boolean(raw.isCustomHtml),
    activePresetId: typeof raw.activePresetId === 'string' ? raw.activePresetId : null,
    layoutOptions: normalizeLayoutOptions(raw.layoutOptions, raw.templateId),
    coverLetter: normalizeCoverLetter(raw.coverLetter, fallbackLang, pilotData),
    coverLetterHtml: typeof raw.coverLetterHtml === 'string' ? raw.coverLetterHtml : '',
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

    if (
      !isValidPilotCVData(candidatePilotData) ||
      !isValidTemplateId(parsed.templateId) ||
      !isValidPageFormat(parsed.pageFormat) ||
      typeof parsed.htmlCode !== 'string' ||
      parsed.htmlCode.length === 0
    ) {
      return null;
    }

    const lang: Language =
      parsed.lang === 'es' ? 'es' : parsed.lang === 'en' ? 'en' : defaultLang;
    const pilotData = candidatePilotData;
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
      templateId: parsed.templateId,
      pageFormat: parsed.pageFormat,
      htmlCode: parsed.htmlCode,
      isCustomHtml: Boolean(parsed.isCustomHtml),
      activePresetId: typeof parsed.activePresetId === 'string' ? parsed.activePresetId : null,
      layoutOptions: normalizeLayoutOptions(parsed.layoutOptions, parsed.templateId),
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

export function exportWorkspaceBackupJson(store: WorkspaceStore, profileId?: string): string {
  const target =
    profileId !== undefined
      ? store.profiles.find((p) => p.id === profileId)
      : undefined;

  const envelope: WorkspaceBackupEnvelope = target
    ? {
        app: 'cv.pilot',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        mode: 'profile',
        activeProfileId: target.id,
        profiles: [cloneValue(target)],
      }
    : {
        app: 'cv.pilot',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        mode: 'workspace',
        activeProfileId: store.activeProfileId,
        profiles: cloneValue(store.profiles),
      };

  return JSON.stringify(envelope, null, 2);
}

export function importWorkspaceBackupJson(
  jsonText: string,
  currentStore: WorkspaceStore,
  mode: 'merge' | 'replace' = 'merge'
): WorkspaceBackupImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  if (
    !isPlainObject(parsed) ||
    parsed.app !== 'cv.pilot' ||
    parsed.schemaVersion !== 1 ||
    !Array.isArray(parsed.profiles)
  ) {
    return { ok: false, error: 'invalid_schema' };
  }

  if (parsed.profiles.length === 0) {
    return { ok: false, error: 'empty_profiles' };
  }

  const normalized: CvProfile[] = [];
  for (const item of parsed.profiles) {
    const profile = normalizeProfile(item, currentStore.lang);
    if (!profile) {
      return { ok: false, error: 'invalid_schema' };
    }
    normalized.push(profile);
  }

  if (mode === 'replace') {
    const usedIds = new Set<string>();
    const idMap = new Map<string, string>();
    const deduped: CvProfile[] = normalized.map((profile) => {
      let nextId = profile.id;
      if (usedIds.has(nextId)) {
        nextId = createUniqueProfileId(usedIds);
      }
      usedIds.add(nextId);
      if (!idMap.has(profile.id)) {
        idMap.set(profile.id, nextId);
      }
      return nextId === profile.id ? profile : { ...profile, id: nextId };
    });

    const requestedActiveId =
      typeof parsed.activeProfileId === 'string' ? idMap.get(parsed.activeProfileId) : undefined;
    const nextActiveId =
      requestedActiveId && deduped.some((p) => p.id === requestedActiveId)
        ? requestedActiveId
        : deduped[0].id;

    return {
      ok: true,
      store: {
        ...currentStore,
        activeProfileId: nextActiveId,
        profiles: deduped,
      },
      importedCount: deduped.length,
    };
  }

  // Merge mode
  const usedIds = new Set(currentStore.profiles.map((p) => p.id));
  const deduped: CvProfile[] = normalized.map((profile) => {
    let nextId = profile.id;
    if (usedIds.has(nextId)) {
      nextId = createUniqueProfileId(usedIds);
    }
    usedIds.add(nextId);
    return nextId === profile.id ? profile : { ...profile, id: nextId };
  });

  const existingProfiles = cloneValue(currentStore.profiles);
  const mergedProfiles = [...existingProfiles, ...deduped];
  const nextActiveId = existingProfiles.some((p) => p.id === currentStore.activeProfileId)
    ? currentStore.activeProfileId
    : mergedProfiles[0].id;

  return {
    ok: true,
    store: {
      ...currentStore,
      activeProfileId: nextActiveId,
      profiles: mergedProfiles,
    },
    importedCount: deduped.length,
  };
}
