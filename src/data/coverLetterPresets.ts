import type { CoverLetterData, Language, PilotCVData } from '../types/pilot';

function nonEmpty(value: string | undefined): string {
  return (value ?? '').trim();
}

function formatCurrentDate(lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function extractPrimaryAircraft(pilotData?: PilotCVData): string {
  if (!pilotData) return '';
  const ratedAircraft = pilotData.licenses.typeRatings.find((item) => nonEmpty(item.aircraft))?.aircraft;
  if (nonEmpty(ratedAircraft)) return nonEmpty(ratedAircraft);

  const loggedAircraft = pilotData.flightHours.breakdown.find((item) => nonEmpty(item.aircraft))?.aircraft;
  return nonEmpty(loggedAircraft);
}

function extractLicenseKeyword(licenseType: string): string {
  const upper = licenseType.toUpperCase();
  if (upper.includes('ATPL')) return 'ATPL';
  if (upper.includes('ATP')) return 'ATP';
  if (upper.includes('MPL')) return 'MPL';
  if (upper.includes('CPL')) return 'CPL';
  return licenseType;
}

export function getDefaultCoverLetter(lang: Language, pilotData?: PilotCVData): CoverLetterData {
  const fullName = nonEmpty(pilotData?.personal.fullName) || (lang === 'es' ? 'Candidato Piloto' : 'Pilot Candidate');
  const rankTitle = nonEmpty(pilotData?.personal.rankTitle);
  const location = nonEmpty(pilotData?.personal.location) || (lang === 'es' ? 'Madrid, España' : 'Madrid, Spain');
  const authority = nonEmpty(pilotData?.licenses.authority) || 'EASA';
  const licenseType = nonEmpty(pilotData?.licenses.licenseType) || 'EASA ATPL(A)';
  const medicalClass =
    nonEmpty(pilotData?.licenses.medicalClass) ||
    (lang === 'es' ? 'Certificado Médico Clase 1' : 'Class 1 Medical Certificate');
  const icaoEnglish = nonEmpty(pilotData?.licenses.icaoEnglish) || 'ICAO Level 6';
  const totalTime = nonEmpty(pilotData?.flightHours.totalTime);
  const pic = nonEmpty(pilotData?.flightHours.pic);
  const multiPilot = nonEmpty(pilotData?.flightHours.multiPilot);
  const rightToWork = nonEmpty(pilotData?.personal.rightToWork);
  const availability = nonEmpty(pilotData?.personal.availability);
  const primaryAircraft = extractPrimaryAircraft(pilotData);

  const isCadet = /frozen|cadet|245/i.test(`${rankTitle} ${licenseType} ${totalTime}`);
  const date = formatCurrentDate(lang);

  const keywordsList = Array.from(
    new Set(
      [
        primaryAircraft,
        authority,
        extractLicenseKeyword(licenseType),
        'CRM',
        'TEM',
        'SOP',
        'PBN',
      ]
        .map(nonEmpty)
        .filter(Boolean)
    )
  );
  const targetKeywords = keywordsList.join(', ');

  const hasPositiveHours = (val: string) => {
    const num = Number(val.replace(/[^0-9.]/g, ''));
    return Number.isFinite(num) && num > 0;
  };

  if (lang === 'es') {
    const roleTitle =
      rankTitle || (isCadet ? 'First Officer (Frozen ATPL)' : 'First Officer / Comandante');
    const companyName = 'Aerolínea Objetivo / Operaciones de Vuelo';
    const recipientName = 'Equipo de Selección de Pilotos';
    const aircraftPhrase = primaryAircraft ? ` (${primaryAircraft})` : '';
    const hoursPhrase = totalTime
      ? ` con ${totalTime} horas totales${hasPositiveHours(pic) ? ` (${pic} PIC)` : ''}`
      : '';
    const multiPilotPhrase = hasPositiveHours(multiPilot)
      ? ` y ${multiPilot} h multipiloto`
      : '';

    const opening =
      `Presento mi candidatura al puesto de ${roleTitle}${aircraftPhrase} en ${companyName}. ` +
      `Poseo licencia ${licenseType} (${authority})${hoursPhrase}${multiPilotPhrase}, ` +
      `con sólido enfoque en seguridad operacional y cumplimiento estricto de SOP.`;

    const paragraph1 = isCadet
      ? `Durante mi formación APS MCC y UPRT avanzado he consolidado procedimientos SOP, CRM, TEM y navegación instrumental PBN/RNP en entornos de alto tráfico.`
      : `En operaciones comerciales${aircraftPhrase} he aplicado CRM, TEM y estándares ${authority} en aproximaciones de precisión, navegación PBN y operación segura bajo manuales SOP.`;

    const paragraph2 =
      `Cuento con ${medicalClass} vigente, ${icaoEnglish}` +
      `${rightToWork ? `, permiso de trabajo (${rightToWork})` : ''}` +
      `${availability ? ` y disponibilidad (${availability})` : ''}. ` +
      `Compromiso total con la cultura de seguridad y la eficiencia operacional.`;

    return {
      recipientName,
      companyName,
      roleTitle,
      location,
      date,
      subject: `Candidatura: ${roleTitle}${aircraftPhrase} — ${fullName}`,
      salutation: 'Estimado equipo de selección de pilotos:',
      opening,
      body: `${paragraph1}\n\n${paragraph2}`,
      closing:
        'Agradezco su consideración y quedo disponible para entrevista técnica o prueba de simulador.',
      signature: fullName,
      targetKeywords,
    };
  }

  const roleTitle =
    rankTitle || (isCadet ? 'First Officer (Frozen ATPL)' : 'First Officer / Captain');
  const companyName = 'Target Airline / Flight Operations';
  const recipientName = 'Flight Crew Recruitment Team';
  const aircraftPhrase = primaryAircraft ? ` (${primaryAircraft})` : '';
  const hoursPhrase = totalTime
    ? ` with ${totalTime} total flight hours${hasPositiveHours(pic) ? ` (${pic} PIC)` : ''}`
    : '';
  const multiPilotPhrase = hasPositiveHours(multiPilot)
    ? ` and ${multiPilot} multi-pilot hours`
    : '';

  const opening =
    `I am applying for the ${roleTitle} position${aircraftPhrase} at ${companyName}. ` +
    `As an ${authority}-licensed pilot holding ${licenseType}${hoursPhrase}${multiPilotPhrase}, ` +
    `I bring disciplined flight deck execution and strict adherence to airline SOP.`;

  const paragraph1 = isCadet
    ? `Through structured flight training, APS MCC, and Advanced UPRT, I have built strong proficiency in multi-crew SOP, CRM, TEM, and PBN/RNP instrument procedures.`
    : `Across commercial operations${aircraftPhrase}, I have applied CRM and TEM to deliver safe, punctual flights, including precision approaches, PBN navigation, and full ${authority} SOP compliance.`;

  const paragraph2 =
    `I hold a current ${medicalClass}, ${icaoEnglish}` +
    `${rightToWork ? `, right to work (${rightToWork})` : ''}` +
    `${availability ? `, and availability (${availability})` : ''}. ` +
    `I am committed to operational safety, teamwork, and high flight deck standards.`;

  return {
    recipientName,
    companyName,
    roleTitle,
    location,
    date,
    subject: `Application: ${roleTitle}${aircraftPhrase} — ${fullName}`,
    salutation: 'Dear Flight Crew Recruitment Team,',
    opening,
    body: `${paragraph1}\n\n${paragraph2}`,
    closing:
      'Thank you for your consideration. I welcome the opportunity to discuss my qualifications at interview or simulator assessment.',
    signature: fullName,
    targetKeywords,
  };
}
