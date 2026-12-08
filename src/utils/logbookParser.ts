import type { AircraftHours, PilotCVData } from '../types/pilot';

export interface LogbookParseResult {
  rowsParsed: number;
  flightHours: PilotCVData['flightHours'];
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
  'flighttime',
  'duration',
  'tt',
]);

function isHeaderRow(cells: string[]): boolean {
  const normalized = cells.map(normalizeHeader);
  return normalized.some((h) => TOTAL_TIME_HEADERS.has(h));
}

function findHeaderLineIndex(lines: string[]): number {
  const limit = Math.min(lines.length, 25);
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
  totalTime: number;
  pic: number;
  picus: number;
  sic: number;
  fi: number;
  multiEngine: number;
  multiPilot: number;
  jetTurbine: number;
  ifrCols: number[];
  night: number;
  simulatorCols: number[];
};

const HEADER_ALIASES: Record<string, string[]> = {
  aircraft: ['aircrafttype', 'makemodel', 'model', 'type', 'aircraftmodel', 'acmodel', 'actype'],
  totalTime: Array.from(TOTAL_TIME_HEADERS),
  pic: ['pic', 'p1', 'pilotincmd', 'pilotincommand', 'command'],
  picus: ['picus', 'p1us', 'picundersupervision'],
  sic: ['sic', 'p2', 'copilot', 'firstofficer', 'secondincommand', 'fo'],
  fi: ['fi', 'instructor', 'flightinstructor', 'dualgiven', 'instructorhours', 'instructortime'],
  multiEngine: ['multiengine', 'me', 'mel', 'metime', 'multienginetime'],
  multiPilot: ['multipilot', 'mp', 'mpa', 'multipilottime', 'mcc'],
  jetTurbine: ['turbine', 'jet', 'turbofan', 'turboprop', 'turbinepic', 'jettime', 'turbinetime'],
  night: ['night', 'nighttime'],
};

const IFR_ALIASES = new Set([
  'ifr',
  'instrument',
  'actualinstrument',
  'simulatedinstrument',
  'hood',
  'ifrtime',
  'imc',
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
]);

function findFirstMatch(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.indexOf(cand);
    if (idx !== -1) return idx;
  }
  return -1;
}

function mapColumns(rawHeaders: string[]): ColumnMap {
  const headers = rawHeaders.map(normalizeHeader);
  return {
    aircraft: findFirstMatch(headers, HEADER_ALIASES.aircraft),
    totalTime: findFirstMatch(headers, HEADER_ALIASES.totalTime),
    pic: findFirstMatch(headers, HEADER_ALIASES.pic),
    picus: findFirstMatch(headers, HEADER_ALIASES.picus),
    sic: findFirstMatch(headers, HEADER_ALIASES.sic),
    fi: findFirstMatch(headers, HEADER_ALIASES.fi),
    multiEngine: findFirstMatch(headers, HEADER_ALIASES.multiEngine),
    multiPilot: findFirstMatch(headers, HEADER_ALIASES.multiPilot),
    jetTurbine: findFirstMatch(headers, HEADER_ALIASES.jetTurbine),
    ifrCols: headers.map((h, idx) => (IFR_ALIASES.has(h) ? idx : -1)).filter((idx) => idx !== -1),
    night: findFirstMatch(headers, HEADER_ALIASES.night),
    simulatorCols: headers.map((h, idx) => (SIM_ALIASES.has(h) ? idx : -1)).filter((idx) => idx !== -1),
  };
}

function sumCols(cells: string[], indices: number[]): number {
  return indices.reduce((acc, idx) => acc + parseDurationHours(cells[idx]), 0);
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

export function parseLogbookCsv(csvContent: string): LogbookParseResult {
  const lines = csvContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headerIdx = findHeaderLineIndex(lines);
  if (headerIdx === -1) {
    return { rowsParsed: 0, flightHours: emptyFlightHours() };
  }

  const delimiter = detectDelimiter(lines[headerIdx]);
  const cols = mapColumns(splitCsvRow(lines[headerIdx], delimiter));

  const totals = {
    totalTime: 0,
    pic: 0,
    picus: 0,
    sic: 0,
    fi: 0,
    multiEngine: 0,
    multiPilot: 0,
    jetTurbine: 0,
    ifr: 0,
    night: 0,
    simulator: 0,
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

    totals.totalTime += tt;
    totals.pic += pic;
    totals.picus += picus;
    totals.sic += sic;
    totals.fi += cols.fi >= 0 ? parseDurationHours(cells[cols.fi]) : 0;
    totals.multiEngine += cols.multiEngine >= 0 ? parseDurationHours(cells[cols.multiEngine]) : 0;
    totals.multiPilot += cols.multiPilot >= 0 ? parseDurationHours(cells[cols.multiPilot]) : 0;
    totals.jetTurbine += cols.jetTurbine >= 0 ? parseDurationHours(cells[cols.jetTurbine]) : 0;
    totals.ifr += sumCols(cells, cols.ifrCols);
    totals.night += cols.night >= 0 ? parseDurationHours(cells[cols.night]) : 0;
    totals.simulator += sim;

    const acModel = cols.aircraft >= 0 ? (cells[cols.aircraft] ?? '').trim() : '';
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

  return {
    rowsParsed,
    flightHours: {
      totalTime: formatHoursNumber(totals.totalTime),
      pic: formatHoursNumber(totals.pic),
      picus: formatHoursNumber(totals.picus),
      sic: formatHoursNumber(totals.sic),
      fi: formatHoursNumber(totals.fi),
      multiEngine: formatHoursNumber(totals.multiEngine),
      multiPilot: formatHoursNumber(totals.multiPilot),
      jetTurbine: formatHoursNumber(totals.jetTurbine),
      ifr: formatHoursNumber(totals.ifr),
      night: formatHoursNumber(totals.night),
      simulator: formatHoursNumber(totals.simulator),
      breakdown,
    },
  };
}
