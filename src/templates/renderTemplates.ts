import type { PageFormat, PilotCVData, TemplateId } from '../types/pilot';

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

function buildHoursCells(data: PilotCVData): Array<{ label: string; value: string }> {
  const fh = data.flightHours;
  const rows: Array<{ label: string; value: string }> = [
    { label: 'Total Time (TT)', value: fh.totalTime },
    { label: 'PIC', value: fh.pic },
    { label: 'PICUS', value: fh.picus },
    { label: 'SIC / FO', value: fh.sic },
    { label: 'Multi-Engine (ME)', value: fh.multiEngine },
    { label: 'Multi-Pilot (MPA)', value: fh.multiPilot },
    { label: 'Jet / Turbine', value: fh.jetTurbine },
    { label: 'IFR / Instrument', value: fh.ifr },
    { label: 'Night', value: fh.night },
    { label: 'FFS Simulator', value: fh.simulator },
  ];
  return rows.filter((r) => nonEmpty(r.value) !== '' && nonEmpty(r.value) !== '0');
}

function renderFlightHoursTable(data: PilotCVData, isEnglish: boolean): string {
  const metrics = buildHoursCells(data);
  if (metrics.length === 0 && data.flightHours.breakdown.length === 0) {
    return '';
  }

  const primaryMetrics = metrics.slice(0, 6);
  const secondaryMetrics = metrics.slice(6);

  const renderMetricTable = (items: Array<{ label: string; value: string }>) => {
    if (items.length === 0) return '';
    const heads = items.map((item) => `          <th>${escapeHtml(item.label)}</th>`).join('\n');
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
  };

  const breakdownHtml =
    data.flightHours.breakdown.length > 0
      ? `      <p class="sub-label">${isEnglish ? 'Flight Hours by Aircraft Type' : 'Desglose por Tipo de Aeronave'}</p>
      <ul class="compact-list">
${data.flightHours.breakdown
  .filter((b) => nonEmpty(b.aircraft) || nonEmpty(b.hours))
  .map(
    (b) =>
      `        <li><strong>${escapeHtml(b.aircraft)}</strong>: ${escapeHtml(b.hours)} ${isEnglish ? 'hrs' : 'horas'}${nonEmpty(b.role) ? ` (${escapeHtml(b.role)})` : ''}</li>`
  )
  .join('\n')}
      </ul>`
      : '';

  return [renderMetricTable(primaryMetrics), renderMetricTable(secondaryMetrics), breakdownHtml]
    .filter(Boolean)
    .join('\n');
}

function renderEasaClassic(data: PilotCVData, pageFormat: PageFormat): string {
  const { personal, licenses, summary, experience, education, certifications, languages } = data;
  const contactLine1 = [personal.location, personal.phone, personal.email, personal.linkedin]
    .map(nonEmpty)
    .filter(Boolean)
    .join(' | ');
  const contactLine2 = [personal.nationality, personal.rightToWork, personal.availability]
    .map(nonEmpty)
    .filter(Boolean)
    .join(' | ');

  const pageCssSize = pageFormat === 'Letter' ? 'letter' : 'A4';

  const typeRatingsHtml =
    licenses.typeRatings.length > 0
      ? `      <ul class="compact-list">
${licenses.typeRatings
  .filter((tr) => nonEmpty(tr.aircraft))
  .map(
    (tr) =>
      `        <li><strong>Type Rating — ${escapeHtml(tr.aircraft)}</strong> (${escapeHtml(tr.role)}): ${escapeHtml(tr.status)}${nonEmpty(tr.validUntil) ? ` — Validez: ${escapeHtml(tr.validUntil)}` : ''}</li>`
  )
  .join('\n')}
      </ul>`
      : '';

  const experienceHtml = experience
    .filter((exp) => nonEmpty(exp.operator) || nonEmpty(exp.role))
    .map((exp) => {
      const dateSpan = [exp.startDate, exp.endDate].map(nonEmpty).filter(Boolean).join(' – ');
      const meta = [exp.operator, exp.aircraft ? `Flota: ${exp.aircraft}` : '', exp.location, dateSpan]
        .map(nonEmpty)
        .filter(Boolean)
        .join(' | ');
      const bullets = exp.highlights
        .map(nonEmpty)
        .filter(Boolean)
        .map((h) => `          <li>${escapeHtml(h)}</li>`)
        .join('\n');
      return `      <article class="entry">
        <h3>${escapeHtml(exp.role)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${bullets ? `        <ul>\n${bullets}\n        </ul>` : ''}
      </article>`;
    })
    .join('\n');

  const educationHtml = education
    .filter((edu) => nonEmpty(edu.institution) || nonEmpty(edu.program))
    .map((edu) => {
      const meta = [edu.institution, edu.location, edu.period].map(nonEmpty).filter(Boolean).join(' | ');
      return `      <article class="entry">
        <h3>${escapeHtml(edu.program)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${nonEmpty(edu.details) ? `        <p class="entry-detail">${escapeHtml(edu.details)}</p>` : ''}
      </article>`;
    })
    .join('\n');

  const certsHtml = certifications
    .filter((c) => nonEmpty(c.name))
    .map(
      (c) =>
        `        <li><strong>${escapeHtml(c.name)}</strong>${nonEmpty(c.detail) ? `: ${escapeHtml(c.detail)}` : ''}</li>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(personal.fullName || 'Curriculum Piloto')} - CV Aeronáutico ATS</title>
  <style>
    @page {
      size: ${pageCssSize};
      margin: 13mm 15mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 13mm 15mm;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.8pt;
      line-height: 1.42;
      color: #111827;
      background: #ffffff;
    }

    @media print {
      body {
        padding: 0;
      }
    }

    main {
      max-width: 100%;
    }

    .cv-top {
      border-bottom: 1.8pt solid #0f294a;
      padding-bottom: 8pt;
      margin-bottom: 10pt;
    }

    h1 {
      margin: 0 0 2pt 0;
      font-size: 17pt;
      font-weight: 700;
      letter-spacing: 0.4pt;
      color: #0f294a;
    }

    .rank-title {
      margin: 0 0 5pt 0;
      font-size: 10.5pt;
      font-weight: 700;
      color: #1f2937;
    }

    .contact-line {
      margin: 1.5pt 0;
      font-size: 8.8pt;
      color: #374151;
    }

    section {
      margin-bottom: 10pt;
    }

    h2 {
      margin: 0 0 5pt 0;
      padding-bottom: 2.5pt;
      border-bottom: 0.9pt solid #cbd5e1;
      font-size: 10.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6pt;
      color: #0f294a;
    }

    h3 {
      margin: 0 0 1.5pt 0;
      font-size: 10pt;
      font-weight: 700;
      color: #111827;
    }

    p {
      margin: 0 0 4pt 0;
    }

    .summary-text {
      margin: 0;
      text-align: left;
    }

    .kv-list,
    .compact-list,
    ul {
      margin: 3pt 0 4pt 0;
      padding-left: 15pt;
    }

    li {
      margin-bottom: 2.5pt;
    }

    .hours-table {
      width: 100%;
      border-collapse: collapse;
      margin: 4pt 0 6pt 0;
      font-size: 9pt;
    }

    .hours-table th,
    .hours-table td {
      border: 0.6pt solid #cbd5e1;
      padding: 4pt 5pt;
      text-align: left;
    }

    .hours-table th {
      background-color: #f1f5f9;
      color: #0f294a;
      font-weight: 700;
      font-size: 8.3pt;
    }

    .hours-table td {
      font-weight: 700;
      color: #111827;
    }

    .sub-label {
      margin: 5pt 0 2pt 0;
      font-size: 9pt;
      font-weight: 700;
      color: #1f2937;
    }

    .entry {
      margin-bottom: 7pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .entry-meta {
      margin: 0 0 3pt 0;
      font-size: 8.9pt;
      color: #4b5563;
      font-weight: 700;
    }

    .entry-detail {
      margin: 2pt 0 0 0;
      font-size: 9.2pt;
      color: #1f2937;
    }
  </style>
</head>
<body>
  <main>
    <div class="cv-top">
      <h1 data-field="personal.fullName">${escapeHtml(personal.fullName)}</h1>
${nonEmpty(personal.rankTitle) ? `      <p class="rank-title" data-field="personal.rankTitle">${escapeHtml(personal.rankTitle)}</p>` : ''}
${contactLine1 ? `      <p class="contact-line">${escapeHtml(contactLine1)}</p>` : ''}
${contactLine2 ? `      <p class="contact-line">${escapeHtml(contactLine2)}</p>` : ''}
    </div>

${
  nonEmpty(summary)
    ? `    <section>
      <h2>Perfil Profesional</h2>
      <p class="summary-text" data-field="summary">${escapeHtml(summary)}</p>
    </section>
`
    : ''
}
    <section>
      <h2>Licencias, Habilitaciones y Certificado Médico</h2>
      <ul class="kv-list">
${nonEmpty(licenses.licenseType) ? `        <li><strong>Licencia (${escapeHtml(licenses.authority)}):</strong> <span data-field="licenses.licenseType">${escapeHtml(licenses.licenseType)}</span>${nonEmpty(licenses.licenseNumber) ? ` — N.º ${escapeHtml(licenses.licenseNumber)}` : ''}</li>` : ''}
${nonEmpty(licenses.medicalClass) ? `        <li><strong>Certificado Médico:</strong> <span data-field="licenses.medicalClass">${escapeHtml(licenses.medicalClass)}</span></li>` : ''}
${nonEmpty(licenses.icaoEnglish) ? `        <li><strong>Competencia Lingüística:</strong> <span data-field="licenses.icaoEnglish">${escapeHtml(licenses.icaoEnglish)}</span></li>` : ''}
${nonEmpty(licenses.endorsements) ? `        <li><strong>Habilitaciones / Endorsements:</strong> <span data-field="licenses.endorsements">${escapeHtml(licenses.endorsements)}</span></li>` : ''}
      </ul>
${typeRatingsHtml}
    </section>

    <section>
      <h2>Resumen de Horas de Vuelo</h2>
${renderFlightHoursTable(data, false)}
    </section>

${
  experienceHtml
    ? `    <section>
      <h2>Experiencia de Vuelo y Operaciones</h2>
${experienceHtml}
    </section>
`
    : ''
}
${
  educationHtml
    ? `    <section>
      <h2>Formación Aeronáutica y Académica</h2>
${educationHtml}
    </section>
`
    : ''
}
${
  certsHtml || nonEmpty(languages)
    ? `    <section>
      <h2>Certificaciones Adicionales e Idiomas</h2>
      <ul class="compact-list">
${certsHtml}
${nonEmpty(languages) ? `        <li><strong>Idiomas:</strong> <span data-field="languages">${escapeHtml(languages)}</span></li>` : ''}
      </ul>
    </section>
`
    : ''
}  </main>
</body>
</html>`;
}

function renderFaaMajor(data: PilotCVData, pageFormat: PageFormat): string {
  const { personal, licenses, summary, experience, education, certifications, languages } = data;
  const contactLine = [personal.location, personal.phone, personal.email, personal.linkedin]
    .map(nonEmpty)
    .filter(Boolean)
    .join('  |  ');
  const eligibilityLine = [personal.nationality, personal.rightToWork, personal.availability]
    .map(nonEmpty)
    .filter(Boolean)
    .join('  |  ');

  const pageCssSize = pageFormat === 'A4' ? 'A4' : 'letter';

  const typeRatingsLine = licenses.typeRatings
    .filter((tr) => nonEmpty(tr.aircraft))
    .map(
      (tr) =>
        `        <li><strong>${escapeHtml(tr.aircraft)}</strong> — ${escapeHtml(tr.role)} (${escapeHtml(tr.status)}${nonEmpty(tr.validUntil) && tr.validUntil !== 'N/A' ? `, Valid: ${escapeHtml(tr.validUntil)}` : ''})</li>`
    )
    .join('\n');

  const experienceHtml = experience
    .filter((exp) => nonEmpty(exp.operator) || nonEmpty(exp.role))
    .map((exp) => {
      const dateSpan = [exp.startDate, exp.endDate].map(nonEmpty).filter(Boolean).join(' – ');
      const headerLine = [exp.operator, exp.location, dateSpan].map(nonEmpty).filter(Boolean).join(' | ');
      const bullets = exp.highlights
        .map(nonEmpty)
        .filter(Boolean)
        .map((h) => `          <li>${escapeHtml(h)}</li>`)
        .join('\n');
      return `      <article class="entry">
        <h3>${escapeHtml(exp.role)}${nonEmpty(exp.aircraft) ? ` — ${escapeHtml(exp.aircraft)}` : ''}</h3>
        <p class="entry-meta">${escapeHtml(headerLine)}</p>
${bullets ? `        <ul>\n${bullets}\n        </ul>` : ''}
      </article>`;
    })
    .join('\n');

  const educationHtml = education
    .filter((edu) => nonEmpty(edu.institution) || nonEmpty(edu.program))
    .map((edu) => {
      const meta = [edu.institution, edu.location, edu.period].map(nonEmpty).filter(Boolean).join(' | ');
      return `      <article class="entry">
        <h3>${escapeHtml(edu.program)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${nonEmpty(edu.details) ? `        <p class="entry-detail">${escapeHtml(edu.details)}</p>` : ''}
      </article>`;
    })
    .join('\n');

  const certsHtml = certifications
    .filter((c) => nonEmpty(c.name))
    .map(
      (c) =>
        `        <li><strong>${escapeHtml(c.name)}</strong>${nonEmpty(c.detail) ? ` — ${escapeHtml(c.detail)}` : ''}</li>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(personal.fullName || 'Pilot Resume')} - FAA ATS Aviation Resume</title>
  <style>
    @page {
      size: ${pageCssSize};
      margin: 12mm 14mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 12mm 14mm;
      font-family: Calibri, Arial, Helvetica, sans-serif;
      font-size: 9.8pt;
      line-height: 1.38;
      color: #111111;
      background: #ffffff;
    }

    @media print {
      body {
        padding: 0;
      }
    }

    .cv-top {
      text-align: center;
      border-bottom: 1.5pt solid #111111;
      padding-bottom: 7pt;
      margin-bottom: 9pt;
    }

    h1 {
      margin: 0 0 2pt 0;
      font-size: 18pt;
      font-weight: 700;
      letter-spacing: 0.8pt;
      color: #111111;
    }

    .rank-title {
      margin: 0 0 4pt 0;
      font-size: 10.2pt;
      font-weight: 700;
      color: #222222;
    }

    .contact-line {
      margin: 1pt 0;
      font-size: 8.9pt;
      color: #333333;
    }

    section {
      margin-bottom: 9pt;
    }

    h2 {
      margin: 0 0 4pt 0;
      padding-bottom: 1.5pt;
      border-bottom: 1pt solid #111111;
      font-size: 10.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.7pt;
      color: #111111;
    }

    h3 {
      margin: 0 0 1pt 0;
      font-size: 9.9pt;
      font-weight: 700;
    }

    p {
      margin: 0 0 3.5pt 0;
    }

    ul {
      margin: 2.5pt 0 4pt 0;
      padding-left: 15pt;
    }

    li {
      margin-bottom: 2pt;
    }

    .hours-table {
      width: 100%;
      border-collapse: collapse;
      margin: 4pt 0 5pt 0;
      font-size: 8.9pt;
    }

    .hours-table th,
    .hours-table td {
      border: 0.6pt solid #9ca3af;
      padding: 3.5pt 5pt;
      text-align: center;
    }

    .hours-table th {
      background-color: #f3f4f6;
      font-weight: 700;
      font-size: 8.2pt;
    }

    .hours-table td {
      font-weight: 700;
    }

    .sub-label {
      margin: 4pt 0 2pt 0;
      font-size: 9pt;
      font-weight: 700;
    }

    .entry {
      margin-bottom: 6.5pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .entry-meta {
      margin: 0 0 2.5pt 0;
      font-size: 8.9pt;
      color: #374151;
      font-style: italic;
    }

    .entry-detail {
      margin: 1.5pt 0 0 0;
      font-size: 9.2pt;
    }
  </style>
</head>
<body>
  <main>
    <div class="cv-top">
      <h1 data-field="personal.fullName">${escapeHtml(personal.fullName)}</h1>
${nonEmpty(personal.rankTitle) ? `      <p class="rank-title" data-field="personal.rankTitle">${escapeHtml(personal.rankTitle)}</p>` : ''}
${contactLine ? `      <p class="contact-line">${escapeHtml(contactLine)}</p>` : ''}
${eligibilityLine ? `      <p class="contact-line">${escapeHtml(eligibilityLine)}</p>` : ''}
    </div>

${
  nonEmpty(summary)
    ? `    <section>
      <h2>Executive Flight Summary</h2>
      <p data-field="summary">${escapeHtml(summary)}</p>
    </section>
`
    : ''
}
    <section>
      <h2>Certificates, Ratings &amp; Medical</h2>
      <ul>
${nonEmpty(licenses.licenseType) ? `        <li><strong>Certificate (${escapeHtml(licenses.authority)}):</strong> <span data-field="licenses.licenseType">${escapeHtml(licenses.licenseType)}</span>${nonEmpty(licenses.licenseNumber) ? ` — ${escapeHtml(licenses.licenseNumber)}` : ''}</li>` : ''}
${nonEmpty(licenses.medicalClass) ? `        <li><strong>Medical:</strong> <span data-field="licenses.medicalClass">${escapeHtml(licenses.medicalClass)}</span></li>` : ''}
${nonEmpty(licenses.icaoEnglish) ? `        <li><strong>Language / Radio:</strong> <span data-field="licenses.icaoEnglish">${escapeHtml(licenses.icaoEnglish)}</span></li>` : ''}
${nonEmpty(licenses.endorsements) ? `        <li><strong>Endorsements &amp; Privileges:</strong> <span data-field="licenses.endorsements">${escapeHtml(licenses.endorsements)}</span></li>` : ''}
${typeRatingsLine}
      </ul>
    </section>

    <section>
      <h2>Flight Time Breakdown</h2>
${renderFlightHoursTable(data, true)}
    </section>

${
  experienceHtml
    ? `    <section>
      <h2>Airline &amp; Aviation Experience</h2>
${experienceHtml}
    </section>
`
    : ''
}
${
  educationHtml
    ? `    <section>
      <h2>Education &amp; Flight Training</h2>
${educationHtml}
    </section>
`
    : ''
}
${
  certsHtml || nonEmpty(languages)
    ? `    <section>
      <h2>Additional Qualifications &amp; Languages</h2>
      <ul>
${certsHtml}
${nonEmpty(languages) ? `        <li><strong>Languages:</strong> <span data-field="languages">${escapeHtml(languages)}</span></li>` : ''}
      </ul>
    </section>
`
    : ''
}  </main>
</body>
</html>`;
}

function renderCadetFrozenAtpl(data: PilotCVData, pageFormat: PageFormat): string {
  const { personal, licenses, summary, experience, education, certifications, languages } = data;
  const contactLine = [personal.location, personal.phone, personal.email, personal.linkedin]
    .map(nonEmpty)
    .filter(Boolean)
    .join(' · ');
  const mobilityLine = [personal.nationality, personal.rightToWork, personal.availability]
    .map(nonEmpty)
    .filter(Boolean)
    .join(' · ');

  const pageCssSize = pageFormat === 'Letter' ? 'letter' : 'A4';

  const typeRatingsHtml =
    licenses.typeRatings.length > 0
      ? licenses.typeRatings
          .filter((tr) => nonEmpty(tr.aircraft))
          .map(
            (tr) =>
              `        <li><strong>Habilitación ${escapeHtml(tr.aircraft)}</strong> (${escapeHtml(tr.role)}): ${escapeHtml(tr.status)}${nonEmpty(tr.validUntil) ? ` — Válida hasta ${escapeHtml(tr.validUntil)}` : ''}</li>`
          )
          .join('\n')
      : '';

  const educationHtml = education
    .filter((edu) => nonEmpty(edu.institution) || nonEmpty(edu.program))
    .map((edu) => {
      const meta = [edu.institution, edu.location, edu.period].map(nonEmpty).filter(Boolean).join(' | ');
      return `      <article class="entry">
        <h3>${escapeHtml(edu.program)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${nonEmpty(edu.details) ? `        <p class="entry-detail">${escapeHtml(edu.details)}</p>` : ''}
      </article>`;
    })
    .join('\n');

  const experienceHtml = experience
    .filter((exp) => nonEmpty(exp.operator) || nonEmpty(exp.role))
    .map((exp) => {
      const dateSpan = [exp.startDate, exp.endDate].map(nonEmpty).filter(Boolean).join(' – ');
      const meta = [exp.operator, exp.aircraft, exp.location, dateSpan].map(nonEmpty).filter(Boolean).join(' | ');
      const bullets = exp.highlights
        .map(nonEmpty)
        .filter(Boolean)
        .map((h) => `          <li>${escapeHtml(h)}</li>`)
        .join('\n');
      return `      <article class="entry">
        <h3>${escapeHtml(exp.role)}</h3>
        <p class="entry-meta">${escapeHtml(meta)}</p>
${bullets ? `        <ul>\n${bullets}\n        </ul>` : ''}
      </article>`;
    })
    .join('\n');

  const certsHtml = certifications
    .filter((c) => nonEmpty(c.name))
    .map(
      (c) =>
        `        <li><strong>${escapeHtml(c.name)}</strong>${nonEmpty(c.detail) ? `: ${escapeHtml(c.detail)}` : ''}</li>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(personal.fullName || 'CV Cadete Piloto')} - Frozen ATPL ATS</title>
  <style>
    @page {
      size: ${pageCssSize};
      margin: 13mm 15mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 13mm 15mm;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9.7pt;
      line-height: 1.42;
      color: #111827;
      background: #ffffff;
    }

    @media print {
      body {
        padding: 0;
      }
    }

    .cv-top {
      border-bottom: 2pt solid #1e3a5f;
      padding-bottom: 8pt;
      margin-bottom: 10pt;
    }

    h1 {
      margin: 0 0 2pt 0;
      font-size: 16.5pt;
      font-weight: 700;
      color: #1e3a5f;
    }

    .rank-title {
      margin: 0 0 4pt 0;
      font-size: 10.2pt;
      font-weight: 700;
      color: #111827;
    }

    .contact-line {
      margin: 1.5pt 0;
      font-size: 8.8pt;
      color: #374151;
    }

    section {
      margin-bottom: 9.5pt;
    }

    h2 {
      margin: 0 0 5pt 0;
      padding: 2.5pt 6pt;
      background-color: #f1f5f9;
      border-left: 3pt solid #1e3a5f;
      font-size: 10pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
      color: #1e3a5f;
    }

    h3 {
      margin: 0 0 1.5pt 0;
      font-size: 9.9pt;
      font-weight: 700;
      color: #111827;
    }

    p {
      margin: 0 0 4pt 0;
    }

    ul {
      margin: 3pt 0 4pt 0;
      padding-left: 15pt;
    }

    li {
      margin-bottom: 2.5pt;
    }

    .hours-table {
      width: 100%;
      border-collapse: collapse;
      margin: 4pt 0 6pt 0;
      font-size: 8.9pt;
    }

    .hours-table th,
    .hours-table td {
      border: 0.6pt solid #cbd5e1;
      padding: 4pt 5pt;
      text-align: left;
    }

    .hours-table th {
      background-color: #f8fafc;
      color: #1e3a5f;
      font-weight: 700;
      font-size: 8.2pt;
    }

    .hours-table td {
      font-weight: 700;
    }

    .sub-label {
      margin: 4pt 0 2pt 0;
      font-size: 9pt;
      font-weight: 700;
      color: #1e3a5f;
    }

    .entry {
      margin-bottom: 7pt;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .entry-meta {
      margin: 0 0 2.5pt 0;
      font-size: 8.8pt;
      font-weight: 700;
      color: #4b5563;
    }

    .entry-detail {
      margin: 2pt 0 0 0;
      font-size: 9.2pt;
    }
  </style>
</head>
<body>
  <main>
    <div class="cv-top">
      <h1 data-field="personal.fullName">${escapeHtml(personal.fullName)}</h1>
${nonEmpty(personal.rankTitle) ? `      <p class="rank-title" data-field="personal.rankTitle">${escapeHtml(personal.rankTitle)}</p>` : ''}
${contactLine ? `      <p class="contact-line">${escapeHtml(contactLine)}</p>` : ''}
${mobilityLine ? `      <p class="contact-line">${escapeHtml(mobilityLine)}</p>` : ''}
    </div>

${
  nonEmpty(summary)
    ? `    <section>
      <h2>Objetivo y Perfil de Piloto</h2>
      <p data-field="summary">${escapeHtml(summary)}</p>
    </section>
`
    : ''
}
    <section>
      <h2>Licencias EASA/OACI y Certificado Médico</h2>
      <ul>
${nonEmpty(licenses.licenseType) ? `        <li><strong>Licencia (${escapeHtml(licenses.authority)}):</strong> <span data-field="licenses.licenseType">${escapeHtml(licenses.licenseType)}</span>${nonEmpty(licenses.licenseNumber) ? ` — N.º ${escapeHtml(licenses.licenseNumber)}` : ''}</li>` : ''}
${nonEmpty(licenses.medicalClass) ? `        <li><strong>Reconocimiento Médico:</strong> <span data-field="licenses.medicalClass">${escapeHtml(licenses.medicalClass)}</span></li>` : ''}
${nonEmpty(licenses.icaoEnglish) ? `        <li><strong>Nivel de Inglés OACI:</strong> <span data-field="licenses.icaoEnglish">${escapeHtml(licenses.icaoEnglish)}</span></li>` : ''}
${nonEmpty(licenses.endorsements) ? `        <li><strong>Habilitaciones y Cursos Clave:</strong> <span data-field="licenses.endorsements">${escapeHtml(licenses.endorsements)}</span></li>` : ''}
${typeRatingsHtml}
      </ul>
    </section>

    <section>
      <h2>Horas de Vuelo y Simulador</h2>
${renderFlightHoursTable(data, false)}
    </section>

${
  educationHtml
    ? `    <section>
      <h2>Formación Aeronáutica (ATO / MCC / UPRT)</h2>
${educationHtml}
    </section>
`
    : ''
}
${
  experienceHtml
    ? `    <section>
      <h2>Experiencia Aeronáutica y Profesional</h2>
${experienceHtml}
    </section>
`
    : ''
}
${
  certsHtml || nonEmpty(languages)
    ? `    <section>
      <h2>Certificaciones, Seguridad e Idiomas</h2>
      <ul>
${certsHtml}
${nonEmpty(languages) ? `        <li><strong>Idiomas:</strong> <span data-field="languages">${escapeHtml(languages)}</span></li>` : ''}
      </ul>
    </section>
`
    : ''
}  </main>
</body>
</html>`;
}

export function renderPilotTemplate(
  templateId: TemplateId,
  data: PilotCVData,
  pageFormat: PageFormat
): string {
  switch (templateId) {
    case 'faa-major':
      return renderFaaMajor(data, pageFormat);
    case 'cadet-frozen-atpl':
      return renderCadetFrozenAtpl(data, pageFormat);
    case 'easa-classic':
    default:
      return renderEasaClassic(data, pageFormat);
  }
}

/**
 * Best-effort lightweight reverse sync for text inside `data-field="..."` elements
 * when users edit text directly in HTML mode. Returns updated fields if changed.
 */
export function syncKnownFieldsFromHtml(html: string, current: PilotCVData): PilotCVData | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const getField = (key: string): string | null => {
      const el = doc.querySelector(`[data-field="${key}"]`);
      if (!el) return null;
      return (el.textContent ?? '').trim();
    };

    const next: PilotCVData = {
      ...current,
      personal: { ...current.personal },
      licenses: { ...current.licenses },
    };

    let changed = false;

    const fullName = getField('personal.fullName');
    if (fullName !== null && fullName !== current.personal.fullName) {
      next.personal.fullName = fullName;
      changed = true;
    }

    const rankTitle = getField('personal.rankTitle');
    if (rankTitle !== null && rankTitle !== current.personal.rankTitle) {
      next.personal.rankTitle = rankTitle;
      changed = true;
    }

    const summary = getField('summary');
    if (summary !== null && summary !== current.summary) {
      next.summary = summary;
      changed = true;
    }

    const licenseType = getField('licenses.licenseType');
    if (licenseType !== null && licenseType !== current.licenses.licenseType) {
      next.licenses.licenseType = licenseType;
      changed = true;
    }

    const medicalClass = getField('licenses.medicalClass');
    if (medicalClass !== null && medicalClass !== current.licenses.medicalClass) {
      next.licenses.medicalClass = medicalClass;
      changed = true;
    }

    const icaoEnglish = getField('licenses.icaoEnglish');
    if (icaoEnglish !== null && icaoEnglish !== current.licenses.icaoEnglish) {
      next.licenses.icaoEnglish = icaoEnglish;
      changed = true;
    }

    const endorsements = getField('licenses.endorsements');
    if (endorsements !== null && endorsements !== current.licenses.endorsements) {
      next.licenses.endorsements = endorsements;
      changed = true;
    }

    const languages = getField('languages');
    if (languages !== null && languages !== current.languages) {
      next.languages = languages;
      changed = true;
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

export const AVIATION_SNIPPETS: HtmlSnippet[] = [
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
];
