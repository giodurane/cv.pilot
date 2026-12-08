import type { PilotPreset, TemplateMetadata } from '../types/pilot';
import { CADET_FROZEN_ATPL_PRESET } from './presets/cadetFrozenAtpl';

export type PilotPresetMeta = Omit<PilotPreset, 'data'>;

export const TEMPLATES: TemplateMetadata[] = [
  {
    id: 'cadet-frozen-atpl',
    name: {
      es: 'Cadet / Frozen ATPL (fATPL)',
      en: 'Cadet / Frozen ATPL (fATPL)',
    },
    shortName: {
      es: 'Cadete / fATPL',
      en: 'Cadet / fATPL',
    },
    region: {
      es: 'EASA · Primer Empleo / ATO',
      en: 'EASA · Entry-Level / ATO',
    },
    defaultPageFormat: 'A4',
    description: {
      es: 'Destaca formación ATO, media teórica ATPL, APS MCC/JOC, UPRT avanzado y horas MEP/IR para procesos de selección de First Officer sin experiencia previa.',
      en: 'Highlights EASA ATO flight training, ATPL theory average, APS MCC/JOC, Advanced UPRT, and MEP/IR hours for low-hour First Officer assessments.',
    },
  },
  {
    id: 'easa-classic',
    name: {
      es: 'EASA Airline Classic',
      en: 'EASA Airline Classic',
    },
    shortName: {
      es: 'EASA Clásico',
      en: 'EASA Classic',
    },
    region: {
      es: 'EASA · Europa / Internacional',
      en: 'EASA · Europe / International',
    },
    defaultPageFormat: 'A4',
    description: {
      es: 'Estándar limpio de una columna orientado a aerolíneas europeas EASA. Licencias, horas de vuelo y Type Ratings en lectura lineal ATS.',
      en: 'Clean single-column layout tailored for European EASA airlines. Licenses, flight hours, and Type Ratings in strict linear ATS order.',
    },
  },
];

export const PILOT_PRESETS_META: PilotPresetMeta[] = [
  {
    id: CADET_FROZEN_ATPL_PRESET.id,
    label: CADET_FROZEN_ATPL_PRESET.label,
    description: CADET_FROZEN_ATPL_PRESET.description,
    recommendedTemplate: CADET_FROZEN_ATPL_PRESET.recommendedTemplate,
    recommendedFormat: CADET_FROZEN_ATPL_PRESET.recommendedFormat,
  },
  {
    id: 'easa-a320-sfo',
    label: {
      es: 'A320 Senior First Officer (EASA)',
      en: 'A320 Senior First Officer (EASA)',
    },
    description: {
      es: '4,250 h totales · ATPL(A) · Type Rating A320 · Clase 1',
      en: '4,250 TT · ATPL(A) · A320 Type Rating · Class 1 Medical',
    },
    recommendedTemplate: 'easa-classic',
    recommendedFormat: 'A4',
  },
  {
    id: 'easa-b737-cpt',
    label: {
      es: 'Comandante B737 (EASA Part-CAT)',
      en: 'B737 Captain (EASA Part-CAT)',
    },
    description: {
      es: '5,820 h totales · EASA ATPL(A) · B737 NG/MAX · Clase 1',
      en: '5,820 TT · EASA ATPL(A) · B737 NG/MAX · Class 1 Medical',
    },
    recommendedTemplate: 'easa-classic',
    recommendedFormat: 'A4',
  },
  {
    id: 'flight-instructor-tri',
    label: {
      es: 'Instructor de Vuelo y Simulador (TRI / TRE / FI)',
      en: 'Flight & Simulator Instructor (TRI / TRE / FI)',
    },
    description: {
      es: '6,400 h totales · 1,300 h FI · TRI/TRE A320 · FI(A)/CRI/IRI',
      en: '6,400 TT · 1,300 FI hrs · TRI/TRE A320 · FI(A)/CRI/IRI',
    },
    recommendedTemplate: 'easa-classic',
    recommendedFormat: 'A4',
  },
  {
    id: 'corporate-bizjet-captain',
    label: {
      es: 'Comandante Aviación Ejecutiva (EASA Global / Challenger)',
      en: 'Corporate & VVIP Business Jet Captain (EASA)',
    },
    description: {
      es: '5,150 h totales · EASA ATPL(A) · Global 6000 / Challenger 350',
      en: '5,150 TT · EASA ATPL(A) · Global 6000 / Challenger 350',
    },
    recommendedTemplate: 'easa-classic',
    recommendedFormat: 'A4',
  },
];

const presetCache = new Map<string, PilotPreset>([
  [CADET_FROZEN_ATPL_PRESET.id, CADET_FROZEN_ATPL_PRESET],
]);

export const PILOT_PRESETS: PilotPreset[] = [CADET_FROZEN_ATPL_PRESET];

export function getCachedPresetById(id: string): PilotPreset | undefined {
  return presetCache.get(id);
}

export async function loadPresetById(id: string): Promise<PilotPreset | undefined> {
  const cached = presetCache.get(id);
  if (cached) return cached;

  let loaded: PilotPreset | undefined;
  switch (id) {
    case 'easa-a320-sfo': {
      const mod = await import('./presets/easaA320Sfo');
      loaded = mod.EASA_A320_SFO_PRESET;
      break;
    }
    case 'easa-b737-cpt': {
      const mod = await import('./presets/easaB737Cpt');
      loaded = mod.EASA_B737_CPT_PRESET;
      break;
    }
    case 'flight-instructor-tri': {
      const mod = await import('./presets/flightInstructorTri');
      loaded = mod.FLIGHT_INSTRUCTOR_TRI_PRESET;
      break;
    }
    case 'corporate-bizjet-captain': {
      const mod = await import('./presets/corporateBizjetCaptain');
      loaded = mod.CORPORATE_BIZJET_CAPTAIN_PRESET;
      break;
    }
    default:
      return undefined;
  }

  presetCache.set(id, loaded);
  return loaded;
}

if (import.meta.env.VITEST) {
  const [a320, b737, tri, bizjet] = await Promise.all([
    import('./presets/easaA320Sfo'),
    import('./presets/easaB737Cpt'),
    import('./presets/flightInstructorTri'),
    import('./presets/corporateBizjetCaptain'),
  ]);
  const secondary = [
    a320.EASA_A320_SFO_PRESET,
    b737.EASA_B737_CPT_PRESET,
    tri.FLIGHT_INSTRUCTOR_TRI_PRESET,
    bizjet.CORPORATE_BIZJET_CAPTAIN_PRESET,
  ];
  for (const preset of secondary) {
    presetCache.set(preset.id, preset);
    PILOT_PRESETS.push(preset);
  }
}
