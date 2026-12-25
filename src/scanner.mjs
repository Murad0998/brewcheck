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

// A repaired or targeted reading is only a suggestion, even if it says EXP.
function suggestions(text, engine) {
  const clean = text.replace(/\b(?:20\d\d|\d{2})[ \t]*[./-][ \t]*\d{2}[ \t]*[./-][ \t]*(?:20\d\d|\d{2})\b/g,
    stamp => stamp.replace(/[ \t]/g, ''));
  const result = scanResult(clean, engine, '');
  return { ...result, review: true, raw: text.slice(0, 180) };
}

export async function readLabel(worker, image, rectangle) {
  if (rectangle) {
    await worker.setParameters({ tessedit_pageseg_mode: '7' });
    const { data } = await worker.recognize(image, { rectangle });
    return suggestions(data.text, 'Tesseract.js · строка');
  }
  const { data } = await worker.recognize(image);
  const first = scanResult(data.text, 'Tesseract.js');
  const spaced = suggestions(data.text, first.engine);
  const dates = [...new Set([...first.dates, ...spaced.dates])];
  if (dates.length) return { ...first, dates, review: dates.length > first.dates.length, date: dates.length === 1 ? first.date : '' };

  // Sparse text mode can recover small, isolated markings on a busy package.
  await worker.setParameters({ tessedit_pageseg_mode: '11' });
  const retry = await worker.recognize(image);
  return suggestions(retry.data.text, 'Tesseract.js · повторный поиск');
}

export function selectionBox(a, b, width, height) {
  const clamp = x => Math.max(0, Math.min(1, x));
  const [x1,x2] = [a.x,b.x].map(v=>Math.round(clamp(v)*width)).sort((x,y)=>x-y);
  const [y1,y2] = [a.y,b.y].map(v=>Math.round(clamp(v)*height)).sort((x,y)=>x-y);
  if (x2-x1 < 24 || y2-y1 < 10) return null;
  return { left:x1, top:y1, width:x2-x1, height:y2-y1 };
}
