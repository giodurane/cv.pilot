import type {
  AviationEducation,
  CertificationItem,
  CvSectionKey,
  DensityMode,
  FlightExperience,
  Language,
  LayoutOptions,
  PageFormat,
  PilotCVData,
  TemplateId,
  TypeRating,
} from '../types/pilot';
import { sanitizeHtml } from '../utils/htmlSanitizer';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nonEmpty(value: string | undefined): string {
  return (value ?? '').trim();
}

function joinNonEmpty(parts: Array<string | undefined>, separator: string): string {
  return parts.map(nonEmpty).filter(Boolean).join(separator);
}

interface TemplateSectionCopy {
  summary: string;
  licenses: string;
  licenseLabel: string;
  licenseNo?: string;
  medicalLabel: string;
  languageProfLabel: string;
  endorsementsLabel: string;
  ratingPrefix?: string;
  hours: string;
  experience: string;
  education: string;
  certs: string;
  languagesLabel: string;
}

interface SharedCopy {
  docTitleFallback: string;
  docTitleSuffix: string;
  fleetPrefix: string;
  validUntil: string;
  validUntilCadet: string;
  hoursUnit: string;
  hoursByAircraft: string;
  otherExperience: string;
  templates: Record<TemplateId, TemplateSectionCopy>;
}

const COPY: Record<Language, SharedCopy> = {
  es: {
    docTitleFallback: 'Curriculum Piloto',
    docTitleSuffix: 'CV Aeronáutico ATS',
    fleetPrefix: 'Flota',
    validUntil: 'Validez',
    validUntilCadet: 'Válida hasta',
    hoursUnit: 'horas',
    hoursByAircraft: 'Desglose por Tipo de Aeronave',
    otherExperience: 'Otra Experiencia Profesional',
    templates: {
      'easa-classic': {
        summary: 'Perfil Profesional',
        licenses: 'Licencias, Habilitaciones y Certificado Médico',
        licenseLabel: 'Licencia',
        licenseNo: 'N.º',
        medicalLabel: 'Certificado Médico',
        languageProfLabel: 'Competencia Lingüística',
        endorsementsLabel: 'Habilitaciones / Endorsements',
        ratingPrefix: 'Type Rating — ',
        hours: 'Resumen de Horas de Vuelo',
        experience: 'Experiencia de Vuelo y Operaciones',
        education: 'Formación Aeronáutica y Académica',
        certs: 'Certificaciones Adicionales',
        languagesLabel: 'Idiomas',
      },
      'cadet-frozen-atpl': {
        summary: 'Objetivo y Perfil de Piloto',
        licenses: 'Licencias EASA y Certificado Médico',
        licenseLabel: 'Licencia',
        licenseNo: 'N.º',
        medicalLabel: 'Reconocimiento Médico',
        languageProfLabel: 'Competencia Lingüística OACI',
        endorsementsLabel: 'Habilitaciones y Cursos Clave',
        ratingPrefix: 'Habilitación ',
        hours: 'Horas de Vuelo y Simulador',
        education: 'Formación Aeronáutica (ATO / MCC / UPRT)',
        experience: 'Experiencia Aeronáutica y Profesional',
        certs: 'Certificaciones y Seguridad',
        languagesLabel: 'Idiomas',
      },
    },
  },
  en: {
    docTitleFallback: 'Pilot Resume',
    docTitleSuffix: 'Aviation ATS CV',
    fleetPrefix: 'Fleet',
    validUntil: 'Valid',
    validUntilCadet: 'Valid until',
    hoursUnit: 'hrs',
    hoursByAircraft: 'Flight Hours by Aircraft Type',
    otherExperience: 'Other Professional Experience',
    templates: {
      'easa-classic': {
        summary: 'Professional Profile',
        licenses: 'Licenses, Ratings & Medical Certificate',
        licenseLabel: 'License',
        licenseNo: 'No.',
        medicalLabel: 'Medical Certificate',
        languageProfLabel: 'ICAO Language Proficiency',
        endorsementsLabel: 'Endorsements & Ratings',
        ratingPrefix: 'Type Rating — ',
        hours: 'Flight Time Summary',
        experience: 'Flight & Airline Experience',
        education: 'Aviation Training & Education',
        certs: 'Additional Certifications',
        languagesLabel: 'Languages',
      },
      'cadet-frozen-atpl': {
        summary: 'Pilot Profile & Objective',
        licenses: 'EASA Licenses & Medical Certificate',
        licenseLabel: 'License',
        licenseNo: 'No.',
        medicalLabel: 'Medical Certificate',
        languageProfLabel: 'ICAO Language Proficiency',
        endorsementsLabel: 'Key Ratings & Courses',
        ratingPrefix: 'Rating ',
        hours: 'Flight & Simulator Hours',
        education: 'Flight Training (ATO / MCC / UPRT)',
        experience: 'Aviation & Professional Experience',
        certs: 'Certifications & Safety',
        languagesLabel: 'Languages',
      },
    },
  },
};

interface TemplateThemeSpec {
  contactSeparator: string;
  certDetailSeparator: string;
  educationBeforeExperience: boolean;
  includeFleetInExperienceMeta: boolean;
  pageMargin: string;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  textColor: string;
  accentColor: string;
  topAlign: 'left' | 'center';
  h1Size: string;
  h2ExtraCss: string;
  tableBorderColor: string;
  tableHeaderBg: string;
  tableAlign: 'left' | 'center';
  metaStyle: string;
}

const TEMPLATE_SPECS: Record<TemplateId, TemplateThemeSpec> = {
  'easa-classic': {
    contactSeparator: ' | ',
    certDetailSeparator: ': ',
    educationBeforeExperience: false,
    includeFleetInExperienceMeta: true,
    pageMargin: '13mm 15mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: '9.8pt',
    lineHeight: '1.42',
    textColor: '#111827',
    accentColor: '#0f294a',
    topAlign: 'left',
    h1Size: '17pt',
    h2ExtraCss: 'padding-bottom: 2.5pt; border-bottom: 0.9pt solid #cbd5e1;',
    tableBorderColor: '#cbd5e1',
    tableHeaderBg: '#f1f5f9',
    tableAlign: 'left',
    metaStyle: 'color: #4b5563; font-weight: 700;',
  },
  'cadet-frozen-atpl': {
    contactSeparator: ' · ',
    certDetailSeparator: ': ',
    educationBeforeExperience: true,
    includeFleetInExperienceMeta: false,
    pageMargin: '13mm 15mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: '9.7pt',
    lineHeight: '1.42',
    textColor: '#111827',
    accentColor: '#1e3a5f',
    topAlign: 'left',
    h1Size: '16.5pt',
    h2ExtraCss: 'padding: 2.5pt 6pt; background-color: #f1f5f9; border-left: 3pt solid #1e3a5f;',
    tableBorderColor: '#cbd5e1',
    tableHeaderBg: '#f8fafc',
    tableAlign: 'left',
    metaStyle: 'color: #4b5563; font-weight: 700;',
  },
};

interface DensityMetrics {
  pageMargin: string | null;
  fontSize: string | null;
  lineHeight: string | null;
  sectionGap: string;
  entryGap: string;
  liGap: string;
  h2Gap: string;
  cellPad: string;
}

const DENSITY_METRICS: Record<DensityMode, DensityMetrics> = {
  compact: {
    pageMargin: '9.5mm 12mm',
    fontSize: '8.9pt',
    lineHeight: '1.28',
    sectionGap: '6.5pt',
    entryGap: '4.5pt',
    liGap: '1.2pt',
    h2Gap: '3pt',
    cellPad: '2.5pt 4pt',
  },
  standard: {
    pageMargin: null,
    fontSize: null,
    lineHeight: null,
    sectionGap: '9.5pt',
    entryGap: '7pt',
    liGap: '2.2pt',
    h2Gap: '5pt',
    cellPad: '4pt 5pt',
  },
  spacious: {
    pageMargin: '15mm 17mm',
    fontSize: '10.2pt',
    lineHeight: '1.48',
    sectionGap: '12pt',
    entryGap: '8.5pt',
    liGap: '3pt',
    h2Gap: '6pt',
    cellPad: '4.5pt 6pt',
  },
};

function buildTemplateStyles(
  spec: TemplateThemeSpec,
  _pageFormat: PageFormat,
  density: DensityMode = 'standard'
): string {
  const pageCssSize = 'A4';
  const dm = DENSITY_METRICS[density];
  const margin = dm.pageMargin ?? spec.pageMargin;
  const fontSize = dm.fontSize ?? spec.fontSize;
  const lineHeight = dm.lineHeight ?? spec.lineHeight;

  return `    @page {
      size: ${pageCssSize};
      margin: ${margin};
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      padding: ${margin};
      font-family: ${spec.fontFamily};
      font-size: ${fontSize};
      line-height: ${lineHeight};
      color: ${spec.textColor};
      background: #ffffff;
    }

    @media print {
      body { padding: 0; }
    }

    main { max-width: 100%; }

    .cv-top {
      text-align: ${spec.topAlign};
      border-bottom: 1.8pt solid ${spec.accentColor};
      padding-bottom: ${density === 'compact' ? '5.5pt' : '7.5pt'};
      margin-bottom: ${dm.sectionGap};
    }

    .cv-top-info {
      display: inline-block;
      vertical-align: top;
      width: calc(100% - ${density === 'compact' ? '24mm' : '27mm'});
    }

    .cv-photo {
      display: inline-block;
      vertical-align: top;
      width: ${density === 'compact' ? '20mm' : '23mm'};
      height: ${density === 'compact' ? '24mm' : '28mm'};
      object-fit: cover;
      border-radius: 3pt;
      border: 0.75pt solid #cbd5e1;
      margin: 0 0 0 4mm;
      background: #f8fafc;
    }

    h1 {
      margin: 0 0 2pt 0;
      font-size: ${density === 'compact' ? '15.5pt' : spec.h1Size};
      font-weight: 700;
      letter-spacing: 0.5pt;
      color: ${spec.accentColor};
    }

    .rank-title {
      margin: 0 0 ${density === 'compact' ? '3pt' : '4.5pt'} 0;
      font-size: ${density === 'compact' ? '9.6pt' : '10.3pt'};
      font-weight: 700;
      color: #1f2937;
    }

    .contact-line {
      margin: 1pt 0;
      font-size: ${density === 'compact' ? '8.3pt' : '8.8pt'};
      color: #374151;
    }

    section { margin-bottom: ${dm.sectionGap}; }

    h2 {
      margin: 0 0 ${dm.h2Gap} 0;
      ${spec.h2ExtraCss}
      font-size: ${density === 'compact' ? '9.6pt' : '10.2pt'};
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6pt;
      color: ${spec.accentColor};
    }

    h3 {
      margin: 0 0 1.2pt 0;
      font-size: ${density === 'compact' ? '9.3pt' : '9.9pt'};
      font-weight: 700;
      color: ${spec.textColor};
    }

    p { margin: 0 0 ${density === 'compact' ? '2.5pt' : '4pt'} 0; }

    ul {
      margin: 2pt 0 3pt 0;
      padding-left: 14pt;
    }

    li { margin-bottom: ${dm.liGap}; }

    .hours-table {
      width: 100%;
      border-collapse: collapse;
      margin: 3pt 0 5pt 0;
      font-size: ${density === 'compact' ? '8.3pt' : '8.9pt'};
    }

    .hours-table th,
    .hours-table td {
      border: 0.6pt solid ${spec.tableBorderColor};
      padding: ${dm.cellPad};
      text-align: ${spec.tableAlign};
    }

    .hours-table th {
      background-color: ${spec.tableHeaderBg};
      color: ${spec.accentColor};
      font-weight: 700;
      font-size: ${density === 'compact' ? '7.8pt' : '8.2pt'};
    }

    .hours-table td {
      font-weight: 700;
      color: ${spec.textColor};
    }

    .sub-label {
      margin: 4pt 0 2pt 0;
      font-size: ${density === 'compact' ? '8.5pt' : '9pt'};
      font-weight: 700;
      color: ${spec.accentColor};
    }

    .entry {
      margin-bottom: ${dm.entryGap};
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .entry-meta {
      margin: 0 0 2pt 0;
      font-size: ${density === 'compact' ? '8.4pt' : '8.9pt'};
      ${spec.metaStyle}
    }

    .entry-detail {
      margin: 1.5pt 0 0 0;
      font-size: ${density === 'compact' ? '8.7pt' : '9.2pt'};
    }`;
}

const SAFE_CV_PHOTO_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function renderHeaderBlock(personal: PilotCVData['personal'], sep: string): string {
  const line1 = joinNonEmpty([personal.location, personal.phone, personal.email, personal.linkedin], sep);
  const line2 = joinNonEmpty([personal.nationality, personal.rightToWork, personal.availability], sep);
  const showPhoto = personal.showPhoto !== false;
  const safePhoto =
    showPhoto && typeof personal.photo === 'string' && SAFE_CV_PHOTO_RE.test(personal.photo.trim())
      ? personal.photo.trim()
      : '';

  const textLines = [
    `      <h1 data-field="personal.fullName">${escapeHtml(personal.fullName)}</h1>`,
    nonEmpty(personal.rankTitle)
      ? `      <p class="rank-title" data-field="personal.rankTitle">${escapeHtml(personal.rankTitle)}</p>`
      : '',
    line1 ? `      <p class="contact-line">${escapeHtml(line1)}</p>` : '',
    line2 ? `      <p class="contact-line">${escapeHtml(line2)}</p>` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (safePhoto) {
    return [
      '    <div class="cv-top">',
      `      <div class="cv-top-info">\n${textLines}\n      </div><img class="cv-photo" src="${escapeHtml(safePhoto)}" alt="" />`,
      '    </div>',
    ].join('\n');
  }

  return ['    <div class="cv-top">', textLines, '    </div>'].join('\n');
}

function renderSummarySection(summary: string, heading: string): string {
  if (!nonEmpty(summary)) return '';
  return `    <section>
      <h2>${escapeHtml(heading)}</h2>
      <p data-field="summary">${escapeHtml(summary)}</p>
    </section>`;
}

function renderTypeRatingItem(
  tr: TypeRating,
  templateId: TemplateId,
  copy: SharedCopy,
  sectionCopy: TemplateSectionCopy
): string {
  const validText =
    nonEmpty(tr.validUntil) && tr.validUntil !== 'N/A'
      ? templateId === 'cadet-frozen-atpl'
        ? ` — ${copy.validUntilCadet} ${escapeHtml(tr.validUntil)}`
        : ` — ${copy.validUntil}: ${escapeHtml(tr.validUntil)}`
      : '';

  return `        <li><strong>${sectionCopy.ratingPrefix ?? ''}${escapeHtml(tr.aircraft)}</strong> (${escapeHtml(tr.role)}): ${escapeHtml(tr.status)}${validText}</li>`;
}

function formatMedicalLine(licenses: PilotCVData['licenses'], lang: Language): string {
  const expiry = nonEmpty(licenses.medicalExpiry);
  const restrictions = nonEmpty(licenses.medicalRestrictions);
  const legacy = nonEmpty(licenses.medicalClass);

  if (!expiry && !restrictions) {
    return legacy;
  }

  const base = lang === 'es' ? 'EASA Clase 1' : 'EASA Class 1';
  const expiryPart = expiry
    ? lang === 'es'
      ? `Vigente hasta ${expiry}`
      : `Valid until ${expiry}`
    : '';
  const restrictionsPart = restrictions
    ? lang === 'es'
      ? `Restricciones: ${restrictions}`
      : `Restrictions: ${restrictions}`
    : lang === 'es'
      ? 'Sin restricciones'
      : 'No restrictions';

  return [base, expiryPart, restrictionsPart].filter(Boolean).join(' — ');
}

function formatIcaoLanguagesLine(licenses: PilotCVData['licenses'], lang: Language): string {
  const entries = (licenses.icaoLanguages ?? []).filter((e) => nonEmpty(e.language)).slice(0, 3);
  if (entries.length === 0) {
    return nonEmpty(licenses.icaoEnglish);
  }

  return entries
    .map((entry) => {
      const levelStr = lang === 'es' ? `Nivel ${entry.level}` : `Level ${entry.level}`;
      const exp = nonEmpty(entry.expiry);
      const expStr = exp
        ? lang === 'es'
          ? ` (${exp})`
          : ` (Exp: ${exp})`
        : entry.level === 6
          ? lang === 'es'
            ? ' (Permanente)'
            : ' (Permanent)'
          : '';
      return `${entry.language.trim()} — ${levelStr}${expStr}`;
    })
    .join(' · ');
}

function renderLicensesSection(
  licenses: PilotCVData['licenses'],
  templateId: TemplateId,
  copy: SharedCopy,
  t: TemplateSectionCopy,
  lang: Language
): string {
  const licenseNumSuffix = nonEmpty(licenses.licenseNumber)
    ? ` — ${t.licenseNo ? `${t.licenseNo} ` : ''}${escapeHtml(licenses.licenseNumber)}`
    : '';

  const medicalText = formatMedicalLine(licenses, lang);
  const icaoText = formatIcaoLanguagesLine(licenses, lang);

  const coreItems = [
    nonEmpty(licenses.licenseType)
      ? `        <li><strong>${escapeHtml(t.licenseLabel)} (${escapeHtml(licenses.authority)}):</strong> <span data-field="licenses.licenseType">${escapeHtml(licenses.licenseType)}</span>${licenseNumSuffix}</li>`
      : '',
    medicalText
      ? `        <li><strong>${escapeHtml(t.medicalLabel)}:</strong> ${escapeHtml(medicalText)}</li>`
      : '',
    icaoText
      ? `        <li><strong>${escapeHtml(t.languageProfLabel)}:</strong> ${escapeHtml(icaoText)}</li>`
      : '',
    nonEmpty(licenses.endorsements)
      ? `        <li><strong>${escapeHtml(t.endorsementsLabel)}:</strong> <span data-field="licenses.endorsements">${escapeHtml(licenses.endorsements)}</span></li>`
      : '',
  ].filter(Boolean);

  const ratingItems = licenses.typeRatings
    .filter((tr) => nonEmpty(tr.aircraft))
    .map((tr) => renderTypeRatingItem(tr, templateId, copy, t));

  return `    <section>
      <h2>${escapeHtml(t.licenses)}</h2>
      <ul>
${[...coreItems, ...ratingItems].join('\n')}
      </ul>
    </section>`;
}

function buildHoursCells(fh: PilotCVData['flightHours']): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [
    { label: 'Total Time (TT)', value: fh.totalTime },
    { label: 'PIC', value: fh.pic },
    { label: 'PICUS', value: fh.picus },
    { label: 'SIC / FO', value: fh.sic },
    { label: 'FI (Instructor)', value: fh.fi },
    { label: 'Multi-Engine (ME)', value: fh.multiEngine },
    { label: 'Multi-Pilot (MPA)', value: fh.multiPilot },
    { label: 'Jet / Turbine', value: fh.jetTurbine },
    { label: 'IFR / Instrument', value: fh.ifr },
    { label: 'Night', value: fh.night },
    { label: 'FFS Simulator', value: fh.simulator },
  ];
  return rows.filter((r) => nonEmpty(r.value) !== '' && nonEmpty(r.value) !== '0');
}

function renderHoursTableChunk(items: Array<{ label: string; value: string }>): string {
  if (items.length === 0) return '';
  const heads = items.map((item) => `          <th scope="col">${escapeHtml(item.label)}</th>`).join('\n');
  const vals = items.map((item) => `          <td>${escapeHtml(item.value)} h</td>`).join('\n');
  return `      <table class="hours-table">
        <thead>
          <tr>
${heads}
          </tr>
        </thead>
        <tbody>
          <tr>
${vals}
          </tr>
        </tbody>
      </table>`;
}

function renderFlightHoursSection(
  fh: PilotCVData['flightHours'],
  heading: string,
  copy: SharedCopy
): string {
  const metrics = buildHoursCells(fh);
  const breakdownItems = fh.breakdown.filter((b) => nonEmpty(b.aircraft) || nonEmpty(b.hours));

  const breakdownHtml =
    breakdownItems.length > 0
      ? `      <p class="sub-label">${escapeHtml(copy.hoursByAircraft)}</p>
      <ul>
${breakdownItems
  .map(
    (b) =>
      `        <li><strong>${escapeHtml(b.aircraft)}</strong>: ${escapeHtml(b.hours)} ${copy.hoursUnit}${nonEmpty(b.role) ? ` (${escapeHtml(b.role)})` : ''}</li>`
  )
  .join('\n')}
      </ul>`
      : '';

  const body = [
    renderHoursTableChunk(metrics.slice(0, 6)),
    renderHoursTableChunk(metrics.slice(6)),
    breakdownHtml,
  ]
    .filter(Boolean)
    .join('\n');

  return `    <section>
      <h2>${escapeHtml(heading)}</h2>
${body}
    </section>`;
}

function renderExperienceSection(
  experience: FlightExperience[],
  heading: string,
  copy: SharedCopy,
  includeFleetInMeta: boolean
): string {
  const valid = experience.filter((exp) => nonEmpty(exp.operator) || nonEmpty(exp.role));
  if (valid.length === 0) return '';

  const entries = valid
    .map((exp) => {
      const dateSpan = joinNonEmpty([exp.startDate, exp.endDate], ' – ');
      const fleetTag = includeFleetInMeta && nonEmpty(exp.aircraft) ? `${copy.fleetPrefix}: ${exp.aircraft}` : '';
      const meta = joinNonEmpty([exp.operator, fleetTag, exp.location, dateSpan], ' | ');
      const roleHeading =
        !includeFleetInMeta && nonEmpty(exp.aircraft)
          ? `${exp.role} — ${exp.aircraft}`
          : exp.role;
      const bullets = exp.highlights
        .map(nonEmpty)
        .filter(Boolean)
        .map((h) => `          <li>${escapeHtml(h)}</li>`)
        .join('\n');

      return `      <article class="entry">
        <h3>${escapeHtml(roleHeading)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${bullets ? `        <ul>\n${bullets}\n        </ul>` : ''}
      </article>`;
    })
    .join('\n');

  return `    <section>
      <h2>${escapeHtml(heading)}</h2>
${entries}
    </section>`;
}

function renderEducationSection(education: AviationEducation[], heading: string): string {
  const valid = education.filter((edu) => nonEmpty(edu.institution) || nonEmpty(edu.program));
  if (valid.length === 0) return '';

  const entries = valid
    .map((edu) => {
      const meta = joinNonEmpty([edu.institution, edu.location, edu.period], ' | ');
      const detail = nonEmpty(edu.details)
        ? `\n        <p class="entry-detail">${escapeHtml(edu.details)}</p>`
        : '';
      return `      <article class="entry">
        <h3>${escapeHtml(edu.program)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>${detail}
      </article>`;
    })
    .join('\n');

  return `    <section>
      <h2>${escapeHtml(heading)}</h2>
${entries}
    </section>`;
}

function renderCertificationsSection(
  certifications: CertificationItem[],
  heading: string,
  detailSep: string
): string {
  const certItems = certifications
    .filter((c) => nonEmpty(c.name))
    .map(
      (c) =>
        `        <li><strong>${escapeHtml(c.name)}</strong>${nonEmpty(c.detail) ? `${detailSep}${escapeHtml(c.detail)}` : ''}</li>`
    );

  if (certItems.length === 0) return '';

  return `    <section>
      <h2>${escapeHtml(heading)}</h2>
      <ul>
${certItems.join('\n')}
      </ul>
    </section>`;
}

export function defaultSectionOrderForTemplate(templateId: TemplateId): CvSectionKey[] {
  const spec = TEMPLATE_SPECS[templateId] ?? TEMPLATE_SPECS['cadet-frozen-atpl'];
  return spec.educationBeforeExperience
    ? ['summary', 'licenses', 'hours', 'education', 'experience', 'otherExperience', 'certifications']
    : ['summary', 'licenses', 'hours', 'experience', 'otherExperience', 'education', 'certifications'];
}

export function renderPilotTemplate(
  templateId: TemplateId,
  data: PilotCVData,
  pageFormat: PageFormat,
  lang: Language = 'en',
  layout?: Partial<LayoutOptions>
): string {
  const copy = COPY[lang];
  const resolvedId: TemplateId = Object.hasOwn(TEMPLATE_SPECS, templateId)
    ? templateId
    : 'cadet-frozen-atpl';
  const spec = TEMPLATE_SPECS[resolvedId];
  const t = copy.templates[resolvedId];

  const density: DensityMode = layout?.density ?? 'standard';
  const hiddenSet = new Set<CvSectionKey>(layout?.hiddenSections ?? []);
  const order =
    layout?.sectionOrder && layout.sectionOrder.length > 0
      ? layout.sectionOrder
      : defaultSectionOrderForTemplate(resolvedId);

  const aviationExp = data.experience.filter((e) => e.category !== 'non-aviation');
  const nonAviationExp = data.experience.filter((e) => e.category === 'non-aviation');

  const sectionMap: Record<CvSectionKey, string> = {
    summary: renderSummarySection(data.summary, t.summary),
    licenses: renderLicensesSection(data.licenses, resolvedId, copy, t, lang),
    hours: renderFlightHoursSection(data.flightHours, t.hours, copy),
    experience: renderExperienceSection(
      aviationExp,
      t.experience,
      copy,
      spec.includeFleetInExperienceMeta
    ),
    otherExperience: renderExperienceSection(
      nonAviationExp.map((e) => ({ ...e, aircraft: '' })),
      copy.otherExperience,
      copy,
      false
    ),
    education: renderEducationSection(data.education, t.education),
    certifications: renderCertificationsSection(
      data.certifications,
      t.certs,
      spec.certDetailSeparator
    ),
  };

  const orderedBodySections = order
    .filter((key) => !hiddenSet.has(key))
    .map((key) => sectionMap[key]);

  const sections = [renderHeaderBlock(data.personal, spec.contactSeparator), ...orderedBodySections]
    .filter(Boolean)
    .join('\n\n');

  const docTitle = `${escapeHtml(data.personal.fullName || copy.docTitleFallback)} - ${copy.docTitleSuffix}`;

  return sanitizeHtml(`<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle}</title>
  <style>
${buildTemplateStyles(spec, pageFormat, density)}
  </style>
</head>
<body>
  <main>
${sections}
  </main>
</body>
</html>`);
}

type FieldUpdater = {
  selector: string;
  read: (d: PilotCVData) => string;
  write: (d: PilotCVData, value: string) => void;
};

const SYNCABLE_FIELDS: FieldUpdater[] = [
  { selector: 'personal.fullName', read: (d) => d.personal.fullName, write: (d, v) => { d.personal.fullName = v; } },
  { selector: 'personal.rankTitle', read: (d) => d.personal.rankTitle, write: (d, v) => { d.personal.rankTitle = v; } },
  { selector: 'summary', read: (d) => d.summary, write: (d, v) => { d.summary = v; } },
  { selector: 'licenses.licenseType', read: (d) => d.licenses.licenseType, write: (d, v) => { d.licenses.licenseType = v; } },
  { selector: 'licenses.endorsements', read: (d) => d.licenses.endorsements, write: (d, v) => { d.licenses.endorsements = v; } },
];

/**
 * Best-effort lightweight reverse sync for text inside `data-field="..."` elements
 * when users edit text directly in HTML mode. Returns updated fields if changed.
 */
export function syncKnownFieldsFromHtml(html: string, current: PilotCVData): PilotCVData | null {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const next: PilotCVData = {
      ...current,
      personal: { ...current.personal },
      licenses: { ...current.licenses },
    };

    let changed = false;
    for (const field of SYNCABLE_FIELDS) {
      const el = doc.querySelector(`[data-field="${field.selector}"]`);
      if (!el) continue;
      const text = (el.textContent ?? '').trim();
      if (text !== field.read(current)) {
        field.write(next, text);
        changed = true;
      }
    }

    return changed ? next : null;
  } catch {
    return null;
  }
}

export interface HtmlSnippet {
  id: string;
  label: string;
  description: string;
  code: string;
}

const SNIPPETS_BY_LANG: Record<Language, HtmlSnippet[]> = {
  en: [
    {
      id: 'flight-hours',
      label: '+ Hours Table',
      description: 'Insert an ATS-safe flight hours summary table',
      code: `    <section>
      <h2>Flight Time Summary</h2>
      <table class="hours-table">
        <thead>
          <tr>
            <th>Total Time (TT)</th>
            <th>PIC</th>
            <th>SIC</th>
            <th>Multi-Engine</th>
            <th>Jet / MPA</th>
            <th>IFR</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>2,500 h</td>
            <td>850 h</td>
            <td>1,650 h</td>
            <td>2,200 h</td>
            <td>2,050 h</td>
            <td>2,100 h</td>
          </tr>
        </tbody>
      </table>
    </section>`,
    },
    {
      id: 'type-rating',
      label: '+ Type Rating',
      description: 'Type Rating block with LPC/OPC validity',
      code: `    <section>
      <h2>Type Ratings</h2>
      <ul>
        <li><strong>Airbus A320 Family (MPA / IR):</strong> Current (LPC/OPC valid) — Valid until: 12/2027</li>
        <li><strong>Boeing 737 NG/MAX (MPA / IR):</strong> Renewable — Last LPC: 05/2024</li>
      </ul>
    </section>`,
    },
    {
      id: 'experience-entry',
      label: '+ Experience',
      description: 'Airline flight experience entry with bullet highlights',
      code: `    <article class="entry">
      <h3>First Officer — Airbus A320</h3>
      <p class="entry-meta">Commercial Airline | Fleet: A320ceo/neo | Madrid (LEMD) | 01/2023 – Present</p>
      <ul>
        <li>Operate scheduled EASA Part-CAT commercial flights across high-density European routes.</li>
        <li>Execute LVO CAT IIIB approaches, PBN/RNP procedures, and active CRM/TEM flight deck practices.</li>
      </ul>
    </article>`,
    },
    {
      id: 'aviation-certs',
      label: '+ Certifications',
      description: 'Mandatory aviation courses and qualifications list',
      code: `    <section>
      <h2>Aviation Certifications</h2>
      <ul>
        <li><strong>Advanced UPRT (FCL.745.A):</strong> Completed on certified aerobatic aircraft.</li>
        <li><strong>CRM, SEPT, Dangerous Goods &amp; Security:</strong> Current annual EASA Part-ORO recurrents.</li>
        <li><strong>LVO CAT IIIB &amp; PBN/RNP:</strong> Active operational approvals.</li>
      </ul>
    </section>`,
    },
  ],
  es: [
    {
      id: 'flight-hours',
      label: '+ Tabla Horas',
      description: 'Inserta una tabla ATS-safe de horas de vuelo',
      code: `    <section>
      <h2>Resumen de Horas de Vuelo</h2>
      <table class="hours-table">
        <thead>
          <tr>
            <th>Total Time (TT)</th>
            <th>PIC</th>
            <th>SIC</th>
            <th>Multi-Engine</th>
            <th>Jet / MPA</th>
            <th>IFR</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>2,500 h</td>
            <td>850 h</td>
            <td>1,650 h</td>
            <td>2,200 h</td>
            <td>2,050 h</td>
            <td>2,100 h</td>
          </tr>
        </tbody>
      </table>
    </section>`,
    },
    {
      id: 'type-rating',
      label: '+ Type Rating',
      description: 'Bloque de habilitación de tipo con vigencia LPC/OPC',
      code: `    <section>
      <h2>Habilitaciones de Tipo (Type Ratings)</h2>
      <ul>
        <li><strong>Airbus A320 Family (MPA / IR):</strong> Vigente (LPC/OPC al día) — Validez: 12/2027</li>
        <li><strong>Boeing 737 NG/MAX (MPA / IR):</strong> Renovable — Último LPC: 05/2024</li>
      </ul>
    </section>`,
    },
    {
      id: 'experience-entry',
      label: '+ Experiencia',
      description: 'Bloque de experiencia en aerolínea con viñetas de logros',
      code: `    <article class="entry">
      <h3>First Officer — Airbus A320</h3>
      <p class="entry-meta">Aerolínea Comercial | Flota: A320ceo/neo | Madrid (LEMD) | 01/2023 – Actualidad</p>
      <ul>
        <li>Operación de vuelos comerciales regulares EASA Part-CAT en rutas europeas de alta densidad.</li>
        <li>Cumplimiento de procedimientos LVO CAT IIIB, aproximaciones PBN/RNP y gestión CRM/TEM.</li>
      </ul>
    </article>`,
    },
    {
      id: 'aviation-certs',
      label: '+ Certificaciones',
      description: 'Lista de cursos obligatorios aeronáuticos',
      code: `    <section>
      <h2>Certificaciones Aeronáuticas</h2>
      <ul>
        <li><strong>Advanced UPRT (FCL.745.A):</strong> Completado en aeronave acrobática certificada.</li>
        <li><strong>CRM, SEPT, Dangerous Goods &amp; Security:</strong> Recurrentes anuales EASA Part-ORO vigentes.</li>
        <li><strong>LVO CAT IIIB &amp; PBN/RNP:</strong> Habilitaciones operacionales activas.</li>
      </ul>
    </section>`,
    },
  ],
};

export function getAviationSnippets(lang: Language): HtmlSnippet[] {
  return SNIPPETS_BY_LANG[lang];
}
