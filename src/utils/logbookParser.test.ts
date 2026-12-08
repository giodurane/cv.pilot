import { describe, expect, it } from 'vitest';
import { parseLogbookCsv } from './logbookParser';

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
  });
});
