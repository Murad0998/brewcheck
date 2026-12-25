export function validDay(value) {
  return typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

// Allow one missing separator within a line. Three space-separated numbers
// could just as easily be a batch number or a time.
const stamp = /\b(?:(20\d\d)[./-](\d{2})[./-](\d{2})|(\d{2})(?:[./-]|[ \t\u00a0]+(?=\d{2}[./-]\d{2}(?![./-]\d)))(\d{2})(?:[./-]|[ \t\u00a0]+)(20\d\d|\d{2}))\b/g;
const expiryLabel = /(?:(?:^|\n)\s*до|(?:^|[^\p{L}\d])(?:год(?:ен|на|но|ны)\s+до|употребить\s+до|срок\s+годности|exp(?:iry|iration)?(?:\s+date)?|best\s+before|use\s+by))[\s:.-]*$/iu;
const production = /изгот|произв|упакован|\b(?:mfg|prod|packed|manufactur)/i;

export function labelDates(raw) {
  const found = new Set();
  let labelled = false;
  for (const match of raw.matchAll(stamp)) {
    const [, year, month, day, d, m, y] = match;
    const value = year ? [year, month, day].join('-') : [y.length === 2 ? '20' + y : y, m, d].join('-');
    if (!validDay(value)) continue;
    found.add(value);
    if (expiryLabel.test(raw.slice(0, match.index))) labelled = true;
  }
  const dates = [...found];
  const date = dates.length === 1 && labelled && !production.test(raw) ? dates[0] : '';
  return { dates, date };
}

export function parseDate(raw) {
  return labelDates(raw).date;
}
