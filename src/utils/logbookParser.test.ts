import { describe, expect, it } from 'vitest';
import {
  isAllowedLogbookExtension,
  MAX_LOGBOOK_FILE_SIZE_BYTES,
  MAX_LOGBOOK_ROWS,
  parseLogbookCsv,
  sanitizeCsvTextCell,
} from './logbookParser';

describe('parseLogbookCsv', () => {
  it('parses decimal flight hours and aggregates totals and fleet breakdown (LogTen / ForeFlight style)', () => {
    const csv = [
      'Date,Aircraft Type,Aircraft ID,TotalTime,PIC,SIC,FI,Night,ActualInstrument,SimulatedInstrument,MultiEngine,Turbine,Simulator',
      '2026-01-10,A320,EC-AAA,2.5,0,2.5,0,1.0,2.2,0,2.5,2.5,0',
      '2026-01-11,A320,EC-BBB,3.0,3.0,0,0,0.5,2.8,0,3.0,3.0,0',
      '2026-01-12,C172,EC-CCC,1.5,1.5,0,1.5,0,0,0.5,0,0,0',
      '2026-01-15,A320 FFS,,0,0,0,0,0,0,0,0,0,4.0',
    ].join('\n');

    const result = parseLogbookCsv(csv);
    expect(result.rowsParsed).toBe(4);
    expect(result.flightHours.totalTime).toBe('7');
    expect(result.flightHours.pic).toBe('4.5');
    expect(result.flightHours.sic).toBe('2.5');
    expect(result.flightHours.fi).toBe('1.5');
    expect(result.flightHours.night).toBe('1.5');
    expect(result.flightHours.ifr).toBe('5.5');
    expect(result.flightHours.multiEngine).toBe('5.5');
    expect(result.flightHours.jetTurbine).toBe('5.5');
    expect(result.flightHours.simulator).toBe('4');

    expect(result.flightHours.breakdown).toHaveLength(2);
    expect(result.flightHours.breakdown[0].aircraft).toBe('A320');
    expect(result.flightHours.breakdown[0].hours).toBe('5.5');
    expect(result.flightHours.breakdown[0].role).toBe('PIC / SIC');
    expect(result.flightHours.breakdown[1].aircraft).toBe('C172');
    expect(result.flightHours.breakdown[1].hours).toBe('1.5');
    expect(result.flightHours.breakdown[1].role).toBe('PIC');
  });

  it('parses semicolon-separated HH:MM European EASA / PilotLog exports cleanly', () => {
    const csv = [
      'Flights Table',
      'Date;Model;Reg;Total Time;PIC;PICUS;Co-Pilot;Multi-Pilot;IFR;Night',
      '2026-02-01;B738;EI-ABC;02:30;00:00;02:30;00:00;02:30;02:30;01:15',
      '2026-02-02;B738;EI-ABD;01:45;00:00;00:00;01:45;01:45;01:45;00:00',
    ].join('\n');

    const result = parseLogbookCsv(csv);
    expect(result.rowsParsed).toBe(2);
    expect(result.flightHours.totalTime).toBe('4.3');
    expect(result.flightHours.picus).toBe('2.5');
    expect(result.flightHours.sic).toBe('1.8');
    expect(result.flightHours.multiPilot).toBe('4.3');
    expect(result.flightHours.ifr).toBe('4.3');
    expect(result.flightHours.night).toBe('1.3');
    expect(result.flightHours.breakdown[0].aircraft).toBe('B738');
    expect(result.flightHours.breakdown[0].hours).toBe('4.3');
  });

  it('handles quoted CSV cells and returns zero rows on empty/invalid input without throwing', () => {
    const quotedCsv = [
      '"Date","Make & Model","Total Time","PIC"',
      '"2026-03-01","Cessna 172S, Skyhawk","1,200.0","800.0"',
    ].join('\n');

    const parsed = parseLogbookCsv(quotedCsv);
    expect(parsed.rowsParsed).toBe(1);
    expect(parsed.flightHours.totalTime).toBe('1,200');
    expect(parsed.flightHours.pic).toBe('800');
    expect(parsed.flightHours.breakdown[0].aircraft).toBe('Cessna 172S, Skyhawk');

    const empty = parseLogbookCsv('   \n  ');
    expect(empty.rowsParsed).toBe(0);
    expect(empty.errorCode).toBe('empty');
  });

  it('auto-detects ForeFlight CSV export with Aircraft Table and Flights Table', () => {
    const foreflightCsv = [
      'ForeFlight Logbook Import',
      'Aircraft Table',
      'AircraftID,EquipmentType,TypeCode,Year,Make,Model,GearType,EngineType,CategoryClass',
      'N123FF,Aircraft,A320,2020,Airbus,A320neo,Retractable,Turbofan,AMEL',
      'N456FF,Aircraft,C172,2018,Cessna,172S,Fixed,Piston,ASEL',
      'Flights Table',
      'Date,AircraftID,From,To,TotalTime,PIC,SIC,Night,CrossCountry,DayLandingsFullStop,NightLandingsFullStop,AllLandings,ActualInstrument,SimulatedInstrument,DualGiven,SimulatedFlight',
      '2026-03-01,N123FF,LEMD,EGLL,2.5,0,2.5,1.0,2.5,1,1,2,2.0,0,0,0',
      '2026-03-02,N456FF,LECU,LETO,1.5,1.5,0,0,1.5,2,0,2,0,0.5,1.5,0',
      '2026-03-03,,LEMD,LEMD,0,0,0,0,0,0,0,0,0,0,0,2.0',
    ].join('\n');

    const result = parseLogbookCsv(foreflightCsv, { fileName: 'foreflight_export.csv' });
    expect(result.errorCode).toBeUndefined();
    expect(result.detectedFormat).toBe('foreflight');
    expect(result.rowsParsed).toBe(3);
    expect(result.flightHours.totalTime).toBe('4');
    expect(result.flightHours.pic).toBe('1.5');
    expect(result.flightHours.sic).toBe('2.5');
    expect(result.flightHours.multiEngine).toBe('2.5');
    expect(result.flightHours.jetTurbine).toBe('2.5');
    expect(result.flightHours.ifr).toBe('2.5');
    expect(result.flightHours.night).toBe('1');
    expect(result.flightHours.fi).toBe('1.5');
    expect(result.flightHours.simulator).toBe('2');
    expect(result.flightHours.breakdown[0].aircraft).toBe('A320');
    expect(result.flightHours.breakdown[1].aircraft).toBe('C172');

    expect(result.extendedTotals.singleEngine).toBe('1.5');
    expect(result.extendedTotals.crossCountry).toBe('4');
    expect(result.extendedTotals.jetTurboprop).toBe('2.5');
    expect(result.extendedTotals.landingsDay).toBe(3);
    expect(result.extendedTotals.landingsNight).toBe(1);
  });

  it('auto-detects LogTen Pro TSV export and normalizes extended totals', () => {
    const logtenTsv = [
      'flight_flightDate\taircraft_aircraftType\tflight_totalTime\tflight_pic\tflight_sic\tflight_night\tflight_actualInstrument\tflight_simulatedInstrument\tflight_crossCountry\tflight_singleEngine\tflight_multiEngine\tflight_turbine\tflight_dayLandings\tflight_nightLandings',
      '2026-04-01\tB737-800\t3.2\t3.2\t0\t1.2\t2.8\t0\t3.2\t0\t3.2\t3.2\t1\t1',
      '2026-04-02\tPA-28\t1.8\t1.8\t0\t0\t0\t0.4\t1.0\t1.8\t0\t0\t3\t0',
    ].join('\n');

    const result = parseLogbookCsv(logtenTsv, { fileName: 'logten_export.tsv' });
    expect(result.errorCode).toBeUndefined();
    expect(result.detectedFormat).toBe('logten');
    expect(result.rowsParsed).toBe(2);
    expect(result.flightHours.totalTime).toBe('5');
    expect(result.flightHours.pic).toBe('5');
    expect(result.flightHours.multiEngine).toBe('3.2');
    expect(result.flightHours.jetTurbine).toBe('3.2');
    expect(result.flightHours.ifr).toBe('3.2');
    expect(result.flightHours.night).toBe('1.2');
    expect(result.extendedTotals.singleEngine).toBe('1.8');
    expect(result.extendedTotals.crossCountry).toBe('4.2');
    expect(result.extendedTotals.landingsDay).toBe(4);
    expect(result.extendedTotals.landingsNight).toBe(1);
  });

  it('auto-detects Garmin Pilot CSV export including Turboprop + Jet columns', () => {
    const garminCsv = [
      'Date,Tail Number,Aircraft Make/Model,Departure,Destination,Total Time,PIC,SIC,Cross Country,Night,Actual Instrument,Simulated Instrument,Single Engine,Multi Engine,Turboprop,Jet,Day Landings,Night Landings',
      '2026-05-01,N800GP,King Air 350,KAPA,KDEN,2.4,2.4,0,2.4,0.5,1.5,0,0,2.4,2.4,0,1,1',
      '2026-05-02,N900GP,Citation CJ3,KDEN,KASE,1.6,0,1.6,1.6,0,1.6,0,0,1.6,0,1.6,1,0',
    ].join('\n');

    const result = parseLogbookCsv(garminCsv, { fileName: 'garmin_pilot.csv' });
    expect(result.errorCode).toBeUndefined();
    expect(result.detectedFormat).toBe('garmin');
    expect(result.rowsParsed).toBe(2);
    expect(result.flightHours.totalTime).toBe('4');
    expect(result.flightHours.pic).toBe('2.4');
    expect(result.flightHours.sic).toBe('1.6');
    expect(result.flightHours.multiEngine).toBe('4');
    expect(result.flightHours.jetTurbine).toBe('4');
    expect(result.flightHours.ifr).toBe('3.1');
    expect(result.extendedTotals.crossCountry).toBe('4');
    expect(result.extendedTotals.jetTurboprop).toBe('4');
    expect(result.extendedTotals.landingsDay).toBe(2);
    expect(result.extendedTotals.landingsNight).toBe(1);
    expect(result.flightHours.breakdown[0].aircraft).toBe('King Air 350');
  });

  it('auto-detects SkyDemon CSV export', () => {
    const skydemonCsv = [
      'Date,Aircraft,Registration,Departure,Arrival,Total Time,P1,P2,Night,IFR,Cross Country,Single Engine,Multi Engine,Day Landings,Night Landings',
      '2026-06-01,PA28-181,G-ABCD,EGKA,EGHH,1.5,1.5,0,0,0.5,1.5,1.5,0,2,0',
      '2026-06-02,DA42,G-EFGH,EGHH,EGJJ,2.0,0,2.0,0.8,1.5,2.0,0,2.0,1,1',
    ].join('\n');

    const result = parseLogbookCsv(skydemonCsv, { fileName: 'skydemon.csv' });
    expect(result.errorCode).toBeUndefined();
    expect(result.detectedFormat).toBe('skydemon');
    expect(result.rowsParsed).toBe(2);
    expect(result.flightHours.totalTime).toBe('3.5');
    expect(result.flightHours.pic).toBe('1.5');
    expect(result.flightHours.sic).toBe('2');
    expect(result.flightHours.multiEngine).toBe('2');
    expect(result.flightHours.ifr).toBe('2');
    expect(result.flightHours.night).toBe('0.8');
    expect(result.extendedTotals.singleEngine).toBe('1.5');
    expect(result.extendedTotals.crossCountry).toBe('3.5');
    expect(result.extendedTotals.landingsDay).toBe(3);
    expect(result.extendedTotals.landingsNight).toBe(1);
  });

  it('falls back to generic format for minimal custom headers', () => {
    const genericCsv = [
      'FlightDate,Plane,TT,Command',
      '2026-07-01,DR400,1.2,1.2',
    ].join('\n');

    const result = parseLogbookCsv(genericCsv);
    expect(result.detectedFormat).toBe('generic');
    expect(result.rowsParsed).toBe(1);
    expect(result.flightHours.totalTime).toBe('1.2');
    expect(result.flightHours.pic).toBe('1.2');
  });

  it('rejects files exceeding 5 MB limit', () => {
    const smallValid = 'Date,Total Time,PIC\n2026-01-01,1.0,1.0';
    const byMeta = parseLogbookCsv(smallValid, {
      fileName: 'huge.csv',
      fileSizeBytes: MAX_LOGBOOK_FILE_SIZE_BYTES + 1,
    });
    expect(byMeta.rowsParsed).toBe(0);
    expect(byMeta.errorCode).toBe('fileTooLarge');

    const oversizedString = 'a'.repeat(MAX_LOGBOOK_FILE_SIZE_BYTES + 10);
    const byContent = parseLogbookCsv(oversizedString);
    expect(byContent.rowsParsed).toBe(0);
    expect(byContent.errorCode).toBe('fileTooLarge');
  });

  it('rejects files exceeding 25,000 rows', () => {
    const header = 'Date,Aircraft Type,Total Time,PIC';
    const row = '2026-01-01,C172,1.0,1.0';
    const rows = new Array(MAX_LOGBOOK_ROWS + 1).fill(row);
    const csv = [header, ...rows].join('\n');

    const result = parseLogbookCsv(csv, { fileName: 'too_many.csv' });
    expect(result.rowsParsed).toBe(0);
    expect(result.errorCode).toBe('tooManyRows');
  });

  it('validates allowed file extensions (.csv, .tsv, .txt)', () => {
    expect(isAllowedLogbookExtension('logbook.csv')).toBe(true);
    expect(isAllowedLogbookExtension('logbook.TSV')).toBe(true);
    expect(isAllowedLogbookExtension('export.txt')).toBe(true);
    expect(isAllowedLogbookExtension('malware.exe')).toBe(false);
    expect(isAllowedLogbookExtension('document.pdf')).toBe(false);
    expect(isAllowedLogbookExtension('.csv')).toBe(false);

    const rejected = parseLogbookCsv('Date,Total Time\n2026-01-01,2.0', {
      fileName: 'payload.xlsx',
    });
    expect(rejected.rowsParsed).toBe(0);
    expect(rejected.errorCode).toBe('invalidFileType');
  });

  it('strips control characters and neutralizes CSV injection in text cells', () => {
    expect(sanitizeCsvTextCell('=CMD|"/C calc"!A0')).toBe("'=CMD|\"/C calc\"!A0");
    expect(sanitizeCsvTextCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvTextCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvTextCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvTextCell('\t=HYPERLINK("http://evil")')).toBe('\'=HYPERLINK("http://evil")');
    expect(sanitizeCsvTextCell('A320\x00\x07\x1Bneo\x7F')).toBe('A320neo');

    const maliciousCsv = [
      'Date,Aircraft Type,Total Time,PIC',
      '2026-08-01,"=CMD|\'/C calc\'!A0",2.0,2.0',
      '2026-08-02,"+1+1\x00\x08",1.5,1.5',
      '2026-08-03,"-2+3",1.0,1.0',
      '2026-08-04,"@SUM(A1)",0.5,0.5',
    ].join('\n');

    const result = parseLogbookCsv(maliciousCsv);
    expect(result.rowsParsed).toBe(4);
    for (const entry of result.flightHours.breakdown) {
      expect(entry.aircraft).not.toMatch(/^[=+\-@\t\r]/);
      const hasForbiddenControl = Array.from(entry.aircraft).some((ch) => {
        const code = ch.charCodeAt(0);
        return (code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f;
      });
      expect(hasForbiddenControl).toBe(false);
    }
    expect(result.flightHours.breakdown[0].aircraft).toBe("'=CMD|'/C calc'!A0");
    expect(result.flightHours.breakdown[1].aircraft).toBe("'+1+1");
  });
});
