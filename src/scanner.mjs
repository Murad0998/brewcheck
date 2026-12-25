import { labelDates } from './label-dates.mjs';

export function scanResult(raw, engine, modelDate) {
  const { dates, date } = labelDates(raw);
  return {
    dates,
    date: modelDate === undefined || modelDate === date ? date : '',
    engine,
    raw: raw.slice(0, 180)
  };
}
