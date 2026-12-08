import React, { useRef } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import type { AircraftHours, Language, PilotCVData } from '../../types/pilot';
import {
  isAllowedLogbookExtension,
  MAX_LOGBOOK_FILE_SIZE_BYTES,
  parseLogbookCsv,
} from '../../utils/logbookParser';
import { makeId, removeById, updateById } from './formHelpers';

interface FlightHoursSectionProps {
  lang: Language;
  data: PilotCVData;
  onChange: (next: PilotCVData) => void;
  onNotify?: (message: string) => void;
}

type HoursScalarKey = Exclude<keyof PilotCVData['flightHours'], 'breakdown'>;

export const FlightHoursSection: React.FC<FlightHoursSectionProps> = ({
  lang,
  data,
  onChange,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const f = TRANSLATIONS[lang].form;
  const toasts = TRANSLATIONS[lang].toasts;
  const { flightHours } = data;

  const hourFields: Array<{ id: string; key: HoursScalarKey; label: string; placeholder: string }> = [
    { id: 'fh-tt', key: 'totalTime', label: 'Total Time (TT)', placeholder: '4,250' },
    { id: 'fh-pic', key: 'pic', label: 'PIC', placeholder: '1,120' },
    { id: 'fh-picus', key: 'picus', label: 'PICUS', placeholder: '380' },
    { id: 'fh-sic', key: 'sic', label: 'SIC / FO', placeholder: '2,750' },
    { id: 'fh-fi', key: 'fi', label: 'FI (Instructor)', placeholder: '1,300' },
    { id: 'fh-me', key: 'multiEngine', label: 'Multi-Engine (ME)', placeholder: '4,020' },
    { id: 'fh-mpa', key: 'multiPilot', label: 'Multi-Pilot (MPA)', placeholder: '3,890' },
    { id: 'fh-jet', key: 'jetTurbine', label: 'Jet / Turbine', placeholder: '3,890' },
    { id: 'fh-ifr', key: 'ifr', label: 'IFR / Instrument', placeholder: '3,940' },
    { id: 'fh-night', key: 'night', label: 'Night', placeholder: '860' },
    { id: 'fh-sim', key: 'simulator', label: f.simulator, placeholder: '145' },
  ];

  const updateScalar = (key: HoursScalarKey, value: string) => {
    onChange({ ...data, flightHours: { ...flightHours, [key]: value } });
  };

  const updateBreakdown = (nextBreakdown: AircraftHours[]) => {
    onChange({ ...data, flightHours: { ...flightHours, breakdown: nextBreakdown } });
  };

  const handleCsvSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isAllowedLogbookExtension(file.name)) {
      onNotify?.(toasts.csvInvalidFileType);
      return;
    }

    if (file.size > MAX_LOGBOOK_FILE_SIZE_BYTES) {
      onNotify?.(toasts.csvFileTooLarge);
      return;
    }

    const text = await file.text();
    const result = parseLogbookCsv(text, {
      fileName: file.name,
      fileSizeBytes: file.size,
    });

    if (result.errorCode === 'fileTooLarge') {
      onNotify?.(toasts.csvFileTooLarge);
      return;
    }
    if (result.errorCode === 'tooManyRows') {
      onNotify?.(toasts.csvTooManyRows);
      return;
    }
    if (result.errorCode === 'invalidFileType') {
      onNotify?.(toasts.csvInvalidFileType);
      return;
    }

    if (result.rowsParsed > 0) {
      onChange({ ...data, flightHours: result.flightHours });
      onNotify?.(toasts.csvImported(result.rowsParsed, result.flightHours.totalTime));
    } else {
      onNotify?.(toasts.csvEmpty);
    }
  };

  return (
    <div>
      <div className="section-head-row">
        <div>
          <h2 className="form-section-title">{f.hoursTitle}</h2>
          <p className="form-section-desc">{f.hoursDesc}</p>
        </div>
        <div className="csv-import-box">
          <input
            ref={fileInputRef}
            id="logbook-csv-input"
            type="file"
            accept=".csv,.txt,.tsv"
            style={{ display: 'none' }}
            onChange={handleCsvSelect}
          />
          <button
            id="import-logbook-csv-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            aria-describedby="logbook-csv-hint"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={13} aria-hidden="true" />
            <span>{f.importCsvBtn}</span>
          </button>
        </div>
      </div>
      <p id="logbook-csv-hint" className="csv-import-hint">
        {f.importCsvHint}
      </p>

      <div className="field-grid-3">
        {hourFields.map((hf) => (
          <div key={hf.key} className="field">
            <label htmlFor={hf.id}>{hf.label}</label>
            <input
              id={hf.id}
              name={hf.key}
              inputMode="decimal"
              autoCorrect="off"
              spellCheck={false}
              className="input mono"
              value={flightHours[hf.key]}
              onChange={(e) => updateScalar(hf.key, e.target.value)}
              placeholder={hf.placeholder}
            />
          </div>
        ))}
      </div>

      <div className="sub-block-header">
        <h3>{f.breakdownHeading}</h3>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            updateBreakdown([
              ...flightHours.breakdown,
              { id: makeId('ac'), aircraft: '', hours: '', role: '' },
            ])
          }
        >
          <Plus size={13} />
          <span>{f.addFleet}</span>
        </button>
      </div>

      <div className="repeat-list">
        {flightHours.breakdown.map((row, idx) => (
          <div key={row.id} className="repeat-card">
            <div className="repeat-card-head">
              <span className="repeat-card-title">
                {f.aircraftItem} #{idx + 1}
              </span>
              <button
                type="button"
                className="btn-danger-ghost"
                aria-label={f.deleteAircraft}
                title={f.deleteAircraft}
                onClick={() => updateBreakdown(removeById(flightHours.breakdown, row.id))}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="field-grid-3">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label htmlFor={`ac-${row.id}-model`}>{f.aircraftModel}</label>
                <input
                  id={`ac-${row.id}-model`}
                  className="input"
                  value={row.aircraft}
                  placeholder="Airbus A320 / A321neo"
                  onChange={(e) =>
                    updateBreakdown(updateById(flightHours.breakdown, row.id, { aircraft: e.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`ac-${row.id}-hours`}>{f.hoursLabel}</label>
                <input
                  id={`ac-${row.id}-hours`}
                  inputMode="decimal"
                  className="input mono"
                  value={row.hours}
                  placeholder="2,640"
                  onChange={(e) =>
                    updateBreakdown(updateById(flightHours.breakdown, row.id, { hours: e.target.value }))
                  }
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`ac-${row.id}-role`}>{f.roleLabel}</label>
                <input
                  id={`ac-${row.id}-role`}
                  className="input"
                  value={row.role}
                  placeholder="SFO / FO"
                  onChange={(e) =>
                    updateBreakdown(updateById(flightHours.breakdown, row.id, { role: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
