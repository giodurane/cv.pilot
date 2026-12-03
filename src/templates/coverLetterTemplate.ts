import type {
  CoverLetterData,
  Language,
  PageFormat,
  PilotCVData,
  TemplateId,
} from '../types/pilot';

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

interface CoverLetterThemeSpec {
  contactSeparator: string;
  pageMargin: string;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  textColor: string;
  accentColor: string;
  topAlign: 'left' | 'center';
  h1Size: string;
  borderBottom: string;
}

const COVER_LETTER_SPECS: Record<TemplateId, CoverLetterThemeSpec> = {
  'easa-classic': {
    contactSeparator: ' | ',
    pageMargin: '15mm 18mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: '10pt',
    lineHeight: '1.48',
    textColor: '#111827',
    accentColor: '#0f294a',
    topAlign: 'left',
    h1Size: '17pt',
    borderBottom: '1.8pt solid #0f294a',
  },
  'faa-major': {
    contactSeparator: '  |  ',
    pageMargin: '14mm 16mm',
    fontFamily: 'Calibri, Arial, Helvetica, sans-serif',
    fontSize: '10pt',
    lineHeight: '1.46',
    textColor: '#111111',
    accentColor: '#111111',
    topAlign: 'center',
    h1Size: '18pt',
    borderBottom: '1.8pt solid #111111',
  },
  'cadet-frozen-atpl': {
    contactSeparator: ' · ',
    pageMargin: '15mm 18mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: '10pt',
    lineHeight: '1.48',
    textColor: '#111827',
    accentColor: '#1e3a5f',
    topAlign: 'left',
    h1Size: '16.5pt',
    borderBottom: '1.8pt solid #1e3a5f',
  },
};

function renderBodyParagraphs(bodyText: string): string {
  const raw = nonEmpty(bodyText);
  if (!raw) return '';

  const paragraphs = raw
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs
    .map((paragraph) => {
      const lines = paragraph
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map(escapeHtml);
      if (lines.length === 0) return '';
      return `<p>${lines.join('<br />')}</p>`;
    })
    .filter(Boolean)
    .join('\n      ');
}

export function renderCoverLetterTemplate(
  pilotData: PilotCVData,
  coverLetter: CoverLetterData,
  templateId: TemplateId,
  pageFormat: PageFormat,
  lang: Language
): string {
  const spec = Object.hasOwn(COVER_LETTER_SPECS, templateId)
    ? COVER_LETTER_SPECS[templateId]
    : COVER_LETTER_SPECS['easa-classic'];
  const pageSizeCss = pageFormat === 'Letter' ? 'letter' : 'A4';

  const fullName = nonEmpty(pilotData.personal.fullName);
  const rankTitle = nonEmpty(pilotData.personal.rankTitle);
  const contactLine1 = joinNonEmpty(
    [
      pilotData.personal.location,
      pilotData.personal.phone,
      pilotData.personal.email,
      pilotData.personal.linkedin,
    ],
    spec.contactSeparator
  );
  const contactLine2 = joinNonEmpty(
    [pilotData.personal.rightToWork, pilotData.personal.availability],
    spec.contactSeparator
  );

  const docTitleBase = fullName || (lang === 'es' ? 'Carta de Presentación' : 'Cover Letter');
  const docTitleSuffix = lang === 'es' ? 'Carta de Presentación ATS' : 'Aviation ATS Cover Letter';
  const docTitle = `${docTitleBase} - ${docTitleSuffix}`;

  const dateLocationLine = joinNonEmpty([coverLetter.location, coverLetter.date], ' · ');
  const recipientName = nonEmpty(coverLetter.recipientName);
  const companyName = nonEmpty(coverLetter.companyName);
  const roleTitle = nonEmpty(coverLetter.roleTitle);
  const subject = nonEmpty(coverLetter.subject);
  const salutation = nonEmpty(coverLetter.salutation);
  const opening = nonEmpty(coverLetter.opening);
  const bodyHtml = renderBodyParagraphs(coverLetter.body);
  const closing = nonEmpty(coverLetter.closing);
  const signature = nonEmpty(coverLetter.signature) || fullName;
  const licenseSummary = joinNonEmpty(
    [pilotData.licenses.licenseType, pilotData.licenses.icaoEnglish],
    spec.contactSeparator
  );

  const roleLabel = lang === 'es' ? 'Puesto' : 'Position';
  const subjectLabel = lang === 'es' ? 'Asunto' : 'Subject';
  const signOffLabel = lang === 'es' ? 'Atentamente,' : 'Sincerely,';

  const metaLines: string[] = [];
  if (dateLocationLine) {
    metaLines.push(`<p class="meta-date">${escapeHtml(dateLocationLine)}</p>`);
  }
  if (recipientName) {
    metaLines.push(`<p class="meta-recipient"><strong>${escapeHtml(recipientName)}</strong></p>`);
  }
  if (companyName) {
    metaLines.push(`<p class="meta-company">${escapeHtml(companyName)}</p>`);
  }
  if (roleTitle) {
    metaLines.push(
      `<p class="meta-role">${escapeHtml(roleLabel)}: ${escapeHtml(roleTitle)}</p>`
    );
  }

  return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: ${pageSizeCss}; margin: ${spec.pageMargin}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${spec.pageMargin};
      font-family: ${spec.fontFamily};
      font-size: ${spec.fontSize};
      line-height: ${spec.lineHeight};
      color: ${spec.textColor};
      background: #ffffff;
    }
    @media print {
      body { padding: 0; }
    }
    main { max-width: 100%; }
    .letter-top {
      text-align: ${spec.topAlign};
      border-bottom: ${spec.borderBottom};
      padding-bottom: 8pt;
      margin-bottom: 14pt;
    }
    h1 {
      margin: 0;
      font-size: ${spec.h1Size};
      letter-spacing: 0.3pt;
      color: ${spec.accentColor};
      font-weight: 700;
    }
    .rank-title {
      margin: 2.5pt 0 4pt 0;
      font-size: 10.5pt;
      font-weight: 700;
      color: #374151;
    }
    .contact-line {
      margin: 1.5pt 0;
      font-size: 9pt;
      color: #374151;
    }
    .letter-meta {
      margin-bottom: 12pt;
    }
    .letter-meta p {
      margin: 1.5pt 0;
      font-size: 9.6pt;
      color: #1f2937;
    }
    .meta-date {
      color: #4b5563;
      margin-bottom: 6pt !important;
    }
    .letter-subject {
      margin-bottom: 12pt;
    }
    .subject-line {
      margin: 0;
      font-size: 10pt;
      color: ${spec.accentColor};
    }
    .letter-body p {
      margin: 0 0 9pt 0;
      text-align: left;
    }
    .salutation {
      font-weight: 700;
      margin-bottom: 10pt !important;
    }
    .closing {
      margin-top: 4pt !important;
    }
    .letter-signature {
      margin-top: 14pt;
    }
    .letter-signature p {
      margin: 2pt 0;
    }
    .sign-off {
      margin-bottom: 10pt !important;
    }
    .signature-name {
      color: ${spec.accentColor};
    }
    .signature-credentials {
      font-size: 8.8pt;
      color: #4b5563;
    }
  </style>
</head>
<body>
  <main>
    <div class="letter-top">
      ${fullName ? `<h1>${escapeHtml(fullName)}</h1>` : `<h1>${escapeHtml(docTitleBase)}</h1>`}
      ${rankTitle ? `<p class="rank-title">${escapeHtml(rankTitle)}</p>` : ''}
      ${contactLine1 ? `<p class="contact-line">${escapeHtml(contactLine1)}</p>` : ''}
      ${contactLine2 ? `<p class="contact-line">${escapeHtml(contactLine2)}</p>` : ''}
    </div>
    ${
      metaLines.length > 0
        ? `<section class="letter-meta">
      ${metaLines.join('\n      ')}
    </section>`
        : ''
    }
    ${
      subject
        ? `<section class="letter-subject">
      <p class="subject-line"><strong>${escapeHtml(subjectLabel)}:</strong> ${escapeHtml(subject)}</p>
    </section>`
        : ''
    }
    <section class="letter-body">
      ${salutation ? `<p class="salutation">${escapeHtml(salutation)}</p>` : ''}
      ${opening ? `<p>${escapeHtml(opening)}</p>` : ''}
      ${bodyHtml}
      ${closing ? `<p class="closing">${escapeHtml(closing)}</p>` : ''}
    </section>
    <section class="letter-signature">
      <p class="sign-off">${escapeHtml(signOffLabel)}</p>
      ${signature ? `<p class="signature-name"><strong>${escapeHtml(signature)}</strong></p>` : ''}
      ${licenseSummary ? `<p class="signature-credentials">${escapeHtml(licenseSummary)}</p>` : ''}
    </section>
  </main>
</body>
</html>`;
}
