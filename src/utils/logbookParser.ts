import type { AircraftHours, PilotCVData } from '../types/pilot';

export const MAX_LOGBOOK_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_LOGBOOK_ROWS = 25_000;
export const ALLOWED_LOGBOOK_EXTENSIONS = ['.csv', '.tsv', '.txt'] as const;

export type LogbookFormat = 'foreflight' | 'logten' | 'garmin' | 'skydemon' | 'generic';

export type LogbookErrorCode =
  | 'fileTooLarge'
  | 'tooManyRows'
  | 'invalidFileType'
  | 'empty';

export interface LogbookExtendedTotals {
  totalTime: string;
  pic: string;
  sic: string;
  multiEngine: string;
  singleEngine: string;
  ifr: string;
  night: string;
  crossCountry: string;
  jetTurboprop: string;
  landingsDay: number;
  landingsNight: number;
}

export interface LogbookParseOptions {
  fileName?: string;
  fileSizeBytes?: number;
}

export interface LogbookParseResult {
  rowsParsed: number;
  flightHours: PilotCVData['flightHours'];
  detectedFormat: LogbookFormat;
  extendedTotals: LogbookExtendedTotals;
  errorCode?: LogbookErrorCode;
}

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function stripControlChars(input: string): string {
  const withoutBom = input.startsWith('\uFEFF') ? input.slice(1) : input;
  let out = '';
  for (let i = 0; i < withoutBom.length; i++) {
    const code = withoutBom.charCodeAt(i);
    const isForbiddenControl =
      (code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f;
    if (!isForbiddenControl) {
      out += withoutBom[i];
    }
  }
  return out;
}

export function sanitizeCsvTextCell(raw: string): string {
  const cleaned = stripControlChars(raw)
    .replace(/[\t\r\n]+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (FORMULA_PREFIX_REGEX.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function isAllowedLogbookExtension(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return ALLOWED_LOGBOOK_EXTENSIONS.some((ext) => lower.endsWith(ext) && lower.length > ext.length);
}

function detectDelimiter(line: string): string {
  const counts = [
    { sep: ',', n: (line.match(/,/g) ?? []).length },
    { sep: ';', n: (line.match(/;/g) ?? []).length },
    { sep: '\t', n: (line.match(/\t/g) ?? []).length },
  ];
  counts.sort((a, b) => b.n - a.n);
  return counts[0].n > 0 ? counts[0].sep : ',';
}

function splitCsvRow(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function normalizeHeader(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const TOTAL_TIME_HEADERS = new Set([
  'totaltime',
  'totalduration',
  'totalhours',
  'totalflighttime',
  'blocktime',
  'airbornetime',
  'flighttime',
  'duration',
  'tt',
  'flighttotaltime',
]);

function isHeaderRow(cells: string[]): boolean {
  const normalized = cells.map(normalizeHeader);
  return normalized.some((h) => TOTAL_TIME_HEADERS.has(h));
}

function findHeaderLineIndex(lines: string[]): number {
  const limit = Math.min(lines.length, 200);
  for (let i = 0; i < limit; i++) {
    const sep = detectDelimiter(lines[i]);
    const cells = splitCsvRow(lines[i], sep);
    if (cells.length >= 2 && isHeaderRow(cells)) {
      return i;
    }
  }
  return -1;
}

export function parseDurationHours(raw: string | undefined): number {
  const s = (raw ?? '').trim();
  if (!s) return 0;

  const hhmm = s.match(/^(\d+):(\d{1,2})$/);
  if (hhmm) {
    return Number(hhmm[1]) + Number(hhmm[2]) / 60;
  }

  // Handle decimal comma ONLY when no dot is present and comma precedes 1-2 digits (e.g. "2,5")
  const normalized =
    !s.includes('.') && /^\d+,\d{1,2}$/.test(s)
      ? s.replace(',', '.')
      : s.replace(/,/g, '');

  const val = Number(normalized);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function parseLandingCount(raw: string | undefined): number {
  const s = (raw ?? '').trim().replace(/,/g, '');
  if (!s) return 0;
  const val = Number(s);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
}

export function formatHoursNumber(hours: number): string {
  if (hours <= 0.04) return '0';
  const rounded = Math.round(hours * 10) / 10;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: isWhole ? 0 : 1,
  });
}

type ColumnMap = {
  aircraft: number;
  aircraftId: number;
  totalTime: number;
  pic: number;
  picus: number;
  sic: number;
  fi: number;
  multiEngineCols: number[];
  singleEngineCols: number[];
  multiPilot: number;
  jetTurbineCols: number[];
  ifrCols: number[];
  night: number;
  crossCountryCols: number[];
  simulatorCols: number[];
  landingsDayCols: number[];
  landingsNightCols: number[];
};

const HEADER_ALIASES: Record<string, string[]> = {
  aircraft: [
    'aircrafttype',
    'aircraftmakemodel',
    'makemodel',
    'model',
    'type',
    'aircraftmodel',
    'acmodel',
    'actype',
    'aircraftaircrafttype',
    'aircraft',
    'aircraftid',
    'tailnumber',
    'registration',
  ],
  aircraftId: ['aircraftid', 'tailnumber', 'registration', 'reg'],
  totalTime: Array.from(TOTAL_TIME_HEADERS),
  pic: ['pic', 'p1', 'pilotincmd', 'pilotincommand', 'command', 'flightpic'],
  picus: ['picus', 'p1us', 'p1s', 'picundersupervision', 'flightpicus'],
  sic: ['sic', 'p2', 'copilot', 'firstofficer', 'secondincommand', 'fo', 'flightsic'],
  fi: [
    'fi',
    'instructor',
    'flightinstructor',
    'dualgiven',
    'instructorhours',
    'instructortime',
    'flightdualgiven',
  ],
  multiPilot: ['multipilot', 'mp', 'mpa', 'multipilottime', 'mcc', 'flightmultipilot'],
  night: ['night', 'nighttime', 'flightnight'],
};

const MULTI_ENGINE_ALIASES = new Set([
  'multiengine',
  'me',
  'mel',
  'metime',
  'multienginetime',
  'flightmultiengine',
]);

const SINGLE_ENGINE_ALIASES = new Set([
  'singleengine',
  'se',
  'sel',
  'setime',
  'singleenginetime',
  'flightsingleengine',
]);

const JET_TURBINE_ALIASES = new Set([
  'turbine',
  'jet',
  'turbofan',
  'turboprop',
  'turbinepic',
  'jettime',
  'turbinetime',
  'jetturboprop',
  'flightturbine',
  'flightjet',
]);

const IFR_ALIASES = new Set([
  'ifr',
  'instrument',
  'actualinstrument',
  'simulatedinstrument',
  'hood',
  'ifrtime',
  'imc',
  'flightactualinstrument',
  'flightsimulatedinstrument',
  'flightinstrument',
]);

const CROSS_COUNTRY_ALIASES = new Set([
  'crosscountry',
  'xc',
  'xctime',
  'crosscountrytime',
  'flightcrosscountry',
]);

const SIM_ALIASES = new Set([
  'simulator',
  'sim',
  'ffs',
  'fnpt',
  'ftd',
  'groundtrainer',
  'synthetictraining',
  'simulatortime',
  'simulatedflight',
  'flightsimulator',
]);

const LANDINGS_DAY_ALIASES = new Set([
  'daylandings',
  'daylandingsfullstop',
  'landingsday',
  'dayldg',
  'flightdaylandings',
]);

const LANDINGS_NIGHT_ALIASES = new Set([
  'nightlandings',
  'nightlandingsfullstop',
  'landingsnight',
  'nightldg',
  'flightnightlandings',
]);

function findFirstMatch(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.indexOf(cand);
    if (idx !== -1) return idx;
  }
  return -1;
}

function findAllMatches(headers: string[], aliasSet: Set<string>): number[] {
  return headers.map((h, idx) => (aliasSet.has(h) ? idx : -1)).filter((idx) => idx !== -1);
}

function mapColumns(rawHeaders: string[]): ColumnMap {
  const headers = rawHeaders.map(normalizeHeader);
  return {
    aircraft: findFirstMatch(headers, HEADER_ALIASES.aircraft),
    aircraftId: findFirstMatch(headers, HEADER_ALIASES.aircraftId),
    totalTime: findFirstMatch(headers, HEADER_ALIASES.totalTime),
    pic: findFirstMatch(headers, HEADER_ALIASES.pic),
    picus: findFirstMatch(headers, HEADER_ALIASES.picus),
    sic: findFirstMatch(headers, HEADER_ALIASES.sic),
    fi: findFirstMatch(headers, HEADER_ALIASES.fi),
    multiEngineCols: findAllMatches(headers, MULTI_ENGINE_ALIASES),
    singleEngineCols: findAllMatches(headers, SINGLE_ENGINE_ALIASES),
    multiPilot: findFirstMatch(headers, HEADER_ALIASES.multiPilot),
    jetTurbineCols: findAllMatches(headers, JET_TURBINE_ALIASES),
    ifrCols: findAllMatches(headers, IFR_ALIASES),
    night: findFirstMatch(headers, HEADER_ALIASES.night),
    crossCountryCols: findAllMatches(headers, CROSS_COUNTRY_ALIASES),
    simulatorCols: findAllMatches(headers, SIM_ALIASES),
    landingsDayCols: findAllMatches(headers, LANDINGS_DAY_ALIASES),
    landingsNightCols: findAllMatches(headers, LANDINGS_NIGHT_ALIASES),
  };
}

function detectLogbookFormat(rawHeaders: string[], preambleLines: string[]): LogbookFormat {
  const headerSet = new Set(rawHeaders.map(normalizeHeader));
  const preamble = preambleLines.join(' ').toLowerCase();

  if (
    preamble.includes('foreflight') ||
    headerSet.has('daylandingsfullstop') ||
    headerSet.has('nightlandingsfullstop') ||
    headerSet.has('alllandings') ||
    headerSet.has('hobbsstart') ||
    headerSet.has('simulatedflight')
  ) {
    return 'foreflight';
  }

  if (
    preamble.includes('garmin') ||
    headerSet.has('aircraftmakemodel') ||
    headerSet.has('tailnumber') ||
    (headerSet.has('turboprop') && (headerSet.has('singleengine') || headerSet.has('multiengine')))
  ) {
    return 'garmin';
  }

  if (
    preamble.includes('skydemon') ||
    (headerSet.has('departure') &&
      headerSet.has('arrival') &&
      (headerSet.has('p1') ||
        headerSet.has('p1s') ||
        headerSet.has('p1us') ||
        headerSet.has('put') ||
        headerSet.has('airbornetime') ||
        headerSet.has('landingsday') ||
        headerSet.has('landingsnight') ||
        headerSet.has('takeoffs')))
  ) {
    return 'skydemon';
  }

  if (
    preamble.includes('logten') ||
    headerSet.has('flighttotaltime') ||
    headerSet.has('aircraftaircrafttype') ||
    (headerSet.has('aircrafttype') &&
      (headerSet.has('actualinstrument') ||
        headerSet.has('simulatedinstrument') ||
        headerSet.has('dualgiven') ||
        headerSet.has('dualreceived')))
  ) {
    return 'logten';
  }

  return 'generic';
}

interface ForeFlightAircraftMeta {
  model: string;
  isMultiEngine: boolean;
  isSingleEngine: boolean;
  isJetTurbine: boolean;
}

function parseForeFlightAircraftTable(preambleLines: string[]): Map<string, ForeFlightAircraftMeta> {
  const map = new Map<string, ForeFlightAircraftMeta>();
  for (let i = 0; i < preambleLines.length; i++) {
    const sep = detectDelimiter(preambleLines[i]);
    const cells = splitCsvRow(preambleLines[i], sep);
    const norm = cells.map(normalizeHeader);
    const idIdx = norm.indexOf('aircraftid');
    const modelIdx = findFirstMatch(norm, ['typecode', 'model', 'make']);
    if (idIdx === -1 || modelIdx === -1) continue;

    const makeIdx = norm.indexOf('make');
    const catIdx = norm.indexOf('categoryclass');
    const engIdx = norm.indexOf('enginetype');

    for (let j = i + 1; j < preambleLines.length; j++) {
      const row = splitCsvRow(preambleLines[j], sep);
      if (row.length < 2) break;
      const firstNorm = normalizeHeader(row[0] ?? '');
      if (firstNorm === 'flightstable') break;
      const id = sanitizeCsvTextCell(row[idIdx] ?? '');
      if (!id) continue;
      const rawModel =
        (row[modelIdx] ?? '').trim() || (makeIdx >= 0 ? (row[makeIdx] ?? '').trim() : '');
      const model = sanitizeCsvTextCell(rawModel || id);
      const cat = (catIdx >= 0 ? row[catIdx] : '').toLowerCase();
      const eng = (engIdx >= 0 ? row[engIdx] : '').toLowerCase();
      map.set(id, {
        model,
        isMultiEngine: cat.includes('amel') || cat.includes('ames') || cat.includes('multi'),
        isSingleEngine: cat.includes('asel') || cat.includes('ases') || cat.includes('single'),
        isJetTurbine:
          eng.includes('jet') || eng.includes('turbo') || eng.includes('turbine'),
      });
    }
    break;
  }
  return map;
}

function sumCols(cells: string[], indices: number[]): number {
  return indices.reduce((acc, idx) => acc + parseDurationHours(cells[idx]), 0);
}

function sumIntCols(cells: string[], indices: number[]): number {
  return indices.reduce((acc, idx) => acc + parseLandingCount(cells[idx]), 0);
}

interface FleetBucket {
  hours: number;
  pic: number;
  sic: number;
}

function inferRoleLabel(bucket: FleetBucket): string {
  if (bucket.pic > 0 && bucket.sic > 0) return 'PIC / SIC';
  if (bucket.pic > 0) return 'PIC';
  if (bucket.sic > 0) return 'SIC / FO';
  return '';
}

function emptyFlightHours(): PilotCVData['flightHours'] {
  return {
    totalTime: '0',
    pic: '0',
    picus: '0',
    sic: '0',
    fi: '0',
    multiEngine: '0',
    multiPilot: '0',
    jetTurbine: '0',
    ifr: '0',
    night: '0',
    simulator: '0',
    breakdown: [],
  };
}

function emptyExtendedTotals(): LogbookExtendedTotals {
  return {
    totalTime: '0',
    pic: '0',
    sic: '0',
    multiEngine: '0',
    singleEngine: '0',
    ifr: '0',
    night: '0',
    crossCountry: '0',
    jetTurboprop: '0',
    landingsDay: 0,
    landingsNight: 0,
  };
}

function buildErrorResult(errorCode: LogbookErrorCode): LogbookParseResult {
  return {
    rowsParsed: 0,
    flightHours: emptyFlightHours(),
    detectedFormat: 'generic',
    extendedTotals: emptyExtendedTotals(),
    errorCode,
  };
}

export function parseLogbookCsv(
  csvContent: string,
  options?: LogbookParseOptions
): LogbookParseResult {
  if (options?.fileName && !isAllowedLogbookExtension(options.fileName)) {
    return buildErrorResult('invalidFileType');
  }

  if (
    typeof options?.fileSizeBytes === 'number' &&
    options.fileSizeBytes > MAX_LOGBOOK_FILE_SIZE_BYTES
  ) {
    return buildErrorResult('fileTooLarge');
  }

  const byteLength = new TextEncoder().encode(csvContent).length;
  if (byteLength > MAX_LOGBOOK_FILE_SIZE_BYTES) {
    return buildErrorResult('fileTooLarge');
  }

  const sanitizedContent = stripControlChars(csvContent);
  const lines = sanitizedContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headerIdx = findHeaderLineIndex(lines);
  if (headerIdx === -1) {
    return buildErrorResult('empty');
  }

  const dataRowCount = lines.length - (headerIdx + 1);
  if (dataRowCount > MAX_LOGBOOK_ROWS) {
    return buildErrorResult('tooManyRows');
  }

  const delimiter = detectDelimiter(lines[headerIdx]);
  const rawHeaders = splitCsvRow(lines[headerIdx], delimiter);
  const preambleLines = lines.slice(0, headerIdx);
  const detectedFormat = detectLogbookFormat(rawHeaders, preambleLines);
  const cols = mapColumns(rawHeaders);
  const ffAircraftMap =
    detectedFormat === 'foreflight' ? parseForeFlightAircraftTable(preambleLines) : new Map();

  const totals = {
    totalTime: 0,
    pic: 0,
    picus: 0,
    sic: 0,
    fi: 0,
    multiEngine: 0,
    singleEngine: 0,
    multiPilot: 0,
    jetTurbine: 0,
    ifr: 0,
    night: 0,
    crossCountry: 0,
    simulator: 0,
    landingsDay: 0,
    landingsNight: 0,
  };

  const fleetMap = new Map<string, FleetBucket>();
  let rowsParsed = 0;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = splitCsvRow(lines[i], delimiter);
    const tt = cols.totalTime >= 0 ? parseDurationHours(cells[cols.totalTime]) : 0;
    const sim = sumCols(cells, cols.simulatorCols);
    if (tt <= 0 && sim <= 0) continue;

    rowsParsed++;
    const pic = cols.pic >= 0 ? parseDurationHours(cells[cols.pic]) : 0;
    const picus = cols.picus >= 0 ? parseDurationHours(cells[cols.picus]) : 0;
    const sic = cols.sic >= 0 ? parseDurationHours(cells[cols.sic]) : 0;

    const acId = cols.aircraftId >= 0 ? sanitizeCsvTextCell(cells[cols.aircraftId] ?? '') : '';
    const ffMeta = acId ? ffAircraftMap.get(acId) : undefined;

    let me = sumCols(cells, cols.multiEngineCols);
    let se = sumCols(cells, cols.singleEngineCols);
    let jet = sumCols(cells, cols.jetTurbineCols);

    if (ffMeta && tt > 0) {
      if (cols.multiEngineCols.length === 0 && ffMeta.isMultiEngine) me += tt;
      if (cols.singleEngineCols.length === 0 && ffMeta.isSingleEngine) se += tt;
      if (cols.jetTurbineCols.length === 0 && ffMeta.isJetTurbine) jet += tt;
    }

    totals.totalTime += tt;
    totals.pic += pic;
    totals.picus += picus;
    totals.sic += sic;
    totals.fi += cols.fi >= 0 ? parseDurationHours(cells[cols.fi]) : 0;
    totals.multiEngine += me;
    totals.singleEngine += se;
    totals.multiPilot += cols.multiPilot >= 0 ? parseDurationHours(cells[cols.multiPilot]) : 0;
    totals.jetTurbine += jet;
    totals.ifr += sumCols(cells, cols.ifrCols);
    totals.night += cols.night >= 0 ? parseDurationHours(cells[cols.night]) : 0;
    totals.crossCountry += sumCols(cells, cols.crossCountryCols);
    totals.simulator += sim;
    totals.landingsDay += sumIntCols(cells, cols.landingsDayCols);
    totals.landingsNight += sumIntCols(cells, cols.landingsNightCols);

    let acModel = cols.aircraft >= 0 ? sanitizeCsvTextCell(cells[cols.aircraft] ?? '') : '';
    if (ffMeta && cols.aircraft === cols.aircraftId) {
      acModel = ffMeta.model;
    }

    if (acModel && tt > 0) {
      const prev = fleetMap.get(acModel) ?? { hours: 0, pic: 0, sic: 0 };
      fleetMap.set(acModel, {
        hours: prev.hours + tt,
        pic: prev.pic + pic + picus,
        sic: prev.sic + sic,
      });
    }
  }

  const breakdown: AircraftHours[] = Array.from(fleetMap.entries())
    .sort((a, b) => b[1].hours - a[1].hours)
    .slice(0, 8)
    .map(([aircraft, bucket], idx) => ({
      id: `csv-ac-${idx + 1}`,
      aircraft,
      hours: formatHoursNumber(bucket.hours),
      role: inferRoleLabel(bucket),
    }));

  const formattedTotalTime = formatHoursNumber(totals.totalTime);
  const formattedPic = formatHoursNumber(totals.pic);
  const formattedSic = formatHoursNumber(totals.sic);
  const formattedMultiEngine = formatHoursNumber(totals.multiEngine);
  const formattedSingleEngine = formatHoursNumber(totals.singleEngine);
  const formattedIfr = formatHoursNumber(totals.ifr);
  const formattedNight = formatHoursNumber(totals.night);
  const formattedCrossCountry = formatHoursNumber(totals.crossCountry);
  const formattedJetTurbine = formatHoursNumber(totals.jetTurbine);

  return {
    rowsParsed,
    detectedFormat,
    errorCode: rowsParsed === 0 ? 'empty' : undefined,
    flightHours: {
      totalTime: formattedTotalTime,
      pic: formattedPic,
      picus: formatHoursNumber(totals.picus),
      sic: formattedSic,
      fi: formatHoursNumber(totals.fi),
      multiEngine: formattedMultiEngine,
      multiPilot: formatHoursNumber(totals.multiPilot),
      jetTurbine: formattedJetTurbine,
      ifr: formattedIfr,
      night: formattedNight,
      simulator: formatHoursNumber(totals.simulator),
      breakdown,
    },
    extendedTotals: {
      totalTime: formattedTotalTime,
      pic: formattedPic,
      sic: formattedSic,
      multiEngine: formattedMultiEngine,
      singleEngine: formattedSingleEngine,
      ifr: formattedIfr,
      night: formattedNight,
      crossCountry: formattedCrossCountry,
      jetTurboprop: formattedJetTurbine,
      landingsDay: totals.landingsDay,
      landingsNight: totals.landingsNight,
    },
  };
}
