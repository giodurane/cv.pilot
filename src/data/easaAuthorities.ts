export interface EasaAuthorityOption {
  id: string;
  country: string;
  label: string;
  aliases: string[];
}

export const EASA_MEMBER_AUTHORITIES: EasaAuthorityOption[] = [
  { id: 'AT', country: 'Austria', label: 'Austria — Austro Control (ACG)', aliases: ['austria', 'austro control', 'acg'] },
  { id: 'BE', country: 'Belgium', label: 'Belgium — BCAA (DGTA)', aliases: ['belgium', 'bcaa', 'dgta', 'belgica'] },
  { id: 'BG', country: 'Bulgaria', label: 'Bulgaria — CAA (Civil Aviation Administration)', aliases: ['bulgaria', 'caa bulgaria'] },
  { id: 'HR', country: 'Croatia', label: 'Croatia — CCAA (Croatian Civil Aviation Agency)', aliases: ['croatia', 'ccaa', 'croacia'] },
  { id: 'CY', country: 'Cyprus', label: 'Cyprus — DCA (Department of Civil Aviation)', aliases: ['cyprus', 'chipre', 'dca'] },
  { id: 'CZ', country: 'Czechia', label: 'Czechia — CAA CZ (ÚCL)', aliases: ['czechia', 'czech', 'chequia', 'ucl'] },
  { id: 'DK', country: 'Denmark', label: 'Denmark — Trafikstyrelsen (CAA Denmark)', aliases: ['denmark', 'dinamarca', 'trafikstyrelsen'] },
  { id: 'EE', country: 'Estonia', label: 'Estonia — Transport Administration (CAA)', aliases: ['estonia'] },
  { id: 'FI', country: 'Finland', label: 'Finland — Traficom', aliases: ['finland', 'finlandia', 'traficom'] },
  { id: 'FR', country: 'France', label: 'France — DGAC', aliases: ['france', 'francia', 'dgac'] },
  { id: 'DE', country: 'Germany', label: 'Germany — LBA (Luftfahrt-Bundesamt)', aliases: ['germany', 'alemania', 'lba'] },
  { id: 'GR', country: 'Greece', label: 'Greece — HCAA (Hellenic Civil Aviation Authority)', aliases: ['greece', 'grecia', 'hcaa'] },
  { id: 'HU', country: 'Hungary', label: 'Hungary — CAA Hungary', aliases: ['hungary', 'hungria'] },
  { id: 'IS', country: 'Iceland', label: 'Iceland — ICETRA (Icelandic Transport Authority)', aliases: ['iceland', 'islandia', 'icetra'] },
  { id: 'IE', country: 'Ireland', label: 'Ireland — IAA (Irish Aviation Authority)', aliases: ['ireland', 'irlanda', 'iaa'] },
  { id: 'IT', country: 'Italy', label: 'Italy — ENAC', aliases: ['italy', 'italia', 'enac'] },
  { id: 'LV', country: 'Latvia', label: 'Latvia — CAA Latvia', aliases: ['latvia', 'letonia'] },
  { id: 'LI', country: 'Liechtenstein', label: 'Liechtenstein — Landesverwaltung Liechtenstein', aliases: ['liechtenstein'] },
  { id: 'LT', country: 'Lithuania', label: 'Lithuania — TKA (Transport Competence Agency)', aliases: ['lithuania', 'lituania', 'tka'] },
  { id: 'LU', country: 'Luxembourg', label: 'Luxembourg — DAC', aliases: ['luxembourg', 'luxemburgo', 'dac'] },
  { id: 'MT', country: 'Malta', label: 'Malta — Transport Malta (CAD)', aliases: ['malta', 'transport malta'] },
  { id: 'NL', country: 'Netherlands', label: 'Netherlands — ILT (CAA Netherlands)', aliases: ['netherlands', 'paises bajos', 'holanda', 'ilt'] },
  { id: 'NO', country: 'Norway', label: 'Norway — Luftfartstilsynet (CAA Norway)', aliases: ['norway', 'noruega', 'luftfartstilsynet'] },
  { id: 'PL', country: 'Poland', label: 'Poland — ULC (Civil Aviation Authority)', aliases: ['poland', 'polonia', 'ulc'] },
  { id: 'PT', country: 'Portugal', label: 'Portugal — ANAC', aliases: ['portugal', 'anac', 'inac'] },
  { id: 'RO', country: 'Romania', label: 'Romania — AACR', aliases: ['romania', 'rumania', 'aacr'] },
  { id: 'SK', country: 'Slovakia', label: 'Slovakia — Transport Authority (CAA)', aliases: ['slovakia', 'eslovaquia'] },
  { id: 'SI', country: 'Slovenia', label: 'Slovenia — CAA Slovenia', aliases: ['slovenia', 'eslovenia'] },
  { id: 'ES', country: 'Spain', label: 'Spain — AESA (Agencia Española de Seguridad Aérea)', aliases: ['spain', 'espana', 'españa', 'aesa'] },
  { id: 'SE', country: 'Sweden', label: 'Sweden — Transportstyrelsen', aliases: ['sweden', 'suecia', 'transportstyrelsen'] },
  { id: 'CH', country: 'Switzerland', label: 'Switzerland — FOCA (BAZL / OFAC)', aliases: ['switzerland', 'suiza', 'foca', 'bazl', 'ofac'] },
];

export const DEFAULT_EASA_AUTHORITY = 'Spain — AESA (Agencia Española de Seguridad Aérea)';

export function normalizeEasaAuthority(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return DEFAULT_EASA_AUTHORITY;

  const exact = EASA_MEMBER_AUTHORITIES.find((item) => item.label === value);
  if (exact) return exact.label;

  const lower = value.toLowerCase();
  const matched = EASA_MEMBER_AUTHORITIES.find((item) =>
    item.aliases.some((alias) => lower.includes(alias))
  );
  return matched ? matched.label : DEFAULT_EASA_AUTHORITY;
}

export interface MedicalRestrictionChip {
  code: string;
  description: { en: string; es: string };
}

export const EASA_MEDICAL_RESTRICTION_CHIPS: MedicalRestrictionChip[] = [
  { code: 'VDL', description: { en: 'Corrective lenses for distant vision', es: 'Lentes correctoras para visión lejana' } },
  { code: 'VML', description: { en: 'Multifocal corrective lenses', es: 'Lentes correctoras multifocales' } },
  { code: 'VNL', description: { en: 'Corrective lenses for near vision', es: 'Lentes correctoras para visión cercana' } },
  { code: 'SSL', description: { en: 'Special medical restrictions', es: 'Restricciones médicas especiales' } },
  { code: 'TML', description: { en: 'Time limitation on medical certificate', es: 'Limitación temporal del certificado' } },
  { code: 'SIC', description: { en: 'Specific regular medical exam', es: 'Examen médico periódico específico' } },
  { code: 'RXO', description: { en: 'Specialist ophthalmological exam', es: 'Revisión oftalmológica especializada' } },
];

export const COMMON_ICAO_LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Dutch',
  'Polish',
  'Swedish',
  'Norwegian',
  'Danish',
  'Finnish',
  'Greek',
  'Czech',
  'Romanian',
  'Hungarian',
];
