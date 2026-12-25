import { validDay } from './label-dates.mjs';
export { validDay, parseDate } from './label-dates.mjs';
export function check(ok, message) {
  if (!ok) throw new Error(message);
}
export const day = (delta = 0, now = new Date()) => new Date(+now + 86400000 * delta).toISOString().slice(0, 10);
export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = b[6] & 15 | 64;
  b[8] = b[8] & 63 | 128;
  const hex = Array.from(b, v => v.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
export function normalizeTemplate(t) {
  check(t.title?.trim() && t.title.length <= 100, 'Укажите название шаблона');
  check(Array.isArray(t.items) && t.items.length > 0 && t.items.length <= 30, 'Нужно от 1 до 30 пунктов');
  return {
    id: t.id || uid(),
    title: t.title.trim(),
    items: t.items.map(i => {
      check(i.q?.trim() && i.q.length <= 250, 'Заполните все вопросы');
      check(Number.isInteger(+i.points) && +i.points >= 1 && +i.points <= 100, 'Вес пункта от 1 до 100');
      return {
        q: i.q.trim(),
        points: +i.points,
        photo: !!i.photo
      };
    })
  };
}
export function score(items) {
  check(items.length && items.every(i => typeof i.ok === 'boolean' && i.points > 0), 'Ответьте на все вопросы');
  return Math.round(100 * items.reduce((s, i) => s + (i.ok ? i.points : 0), 0) / items.reduce((s, i) => s + i.points, 0));
}
export function inspect(template, place, answers, today = day()) {
  const tpl = normalizeTemplate(template);
  const id = uid(),
    tasks = [];
  check(place?.trim(), 'Выберите кофейню');
  const rows = tpl.items.map((item, k) => {
    const a = answers[k] || {};
    check(!item.photo || a.file, 'Нужно фото к пункту ' + (k + 1));
    // Older tabs embedded the verdict in the editable comment.
    const note = a.note?.trim() || '';
    const legacy = /^Годен до (\d{2})\.(\d{2})\.(20\d{2})\. (Срок истёк |Последний день срока|До окончания срока )/.exec(note);
    if (legacy) {
      const [,d,m,y,label] = legacy;
      check(expiry([y,m,d].join('-'), today).ok === a.ok && a.ok === !label.startsWith('Срок истёк'),
        'Обновите страницу и проверьте срок годности');
    }
    if (a.expiresOn != null) {
      check(expiry(a.expiresOn, today).ok === a.ok, 'Проверьте срок годности в пункте ' + (k + 1));
    }
    if (a.ok === false) {
      check(a.owner?.trim() && validDay(a.due) && a.due >= today, 'Проверьте ответственного и срок');
      tasks.push({
        id: uid(),
        audit: id,
        k,
        place,
        title: note || (a.expiresOn ? 'Срок истёк · ' + item.q : item.q),
        owner: a.owner.trim(),
        due: a.due
      });
    }
    return {
      ...item,
      ok: a.ok,
      file: a.file || '',
      ...(a.expiresOn ? { expiresOn: a.expiresOn } : {}),
      note
    };
  });
  return {
    audit: {
      id,
      place,
      title: tpl.title,
      date: today,
      rows,
      score: score(rows)
    },
    tasks
  };
}
export const status = (t, today = day()) => t.after ? 'Закрыта' : t.due < today ? 'Просрочена' : 'Открыта';
export function closeTask(task, after, today = day()) {
  check(task && !task.after, 'Задача уже закрыта или удалена');
  check(after, 'Добавьте фото после исправления');
  return {
    ...task,
    after,
    closed: today
  };
}
export function expiry(date, today = day()) {
  check(validDay(date) && validDay(today), 'Проверьте дату');
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  return {
    ok: days >= 0,
    label: days < 0 ? 'Срок истёк ' + date : days === 0 ? 'Последний день срока' : 'До окончания срока ' + days + ' дн.'
  };
}
