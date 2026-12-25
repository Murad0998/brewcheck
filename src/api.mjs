import { apply, initial } from './catalog.mjs';
import { check, day, uid } from './domain.mjs';
import { ai } from './ai.mjs';
const photo = x => check(typeof x === 'string' && x.length < 900000 && /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(x), 'Нужен снимок JPEG до 650 КБ');
export async function api(db, env, body, token, native) {
  const {
    type
  } = body;
  const first = (sql, ...args) => db.prepare(sql).bind(...args).first();
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
  if (type === 'visit' || type === 'lead') {
    const contact = String(body.contact || '').trim();
    if (type === 'lead') check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && contact.length < 160, 'Проверьте почту');
    await run('INSERT INTO interactions(id,kind,contact) VALUES(?,?,?)', uid(), type, type === 'lead' ? contact : null);
    return {
      saved: true
    };
  }
  if (type === 'register') {
    check(typeof body.name === 'string' && body.name.trim() && body.name.length <= 60, 'Введите название первой кофейни');
    token = uid();
  }
  check(/^[0-9a-f-]{36}$/.test(token || ''), 'Проверьте код доступа');
  const key = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
  const mode = env.OPENAI_API_KEY ? 'OpenAI' : native ? 'Apple Vision' : 'Tesseract.js';
  if (type === 'register') {
    const state = initial(body.name.trim());
    await run('INSERT INTO workspaces VALUES(?,?,?)', key, 0, JSON.stringify(state));
    return {
      token,
      state,
      mode
    };
  }
  const row = await first('SELECT payload FROM workspaces WHERE key=?', key);
  check(row, 'Проверьте код доступа');
  if (type === 'load') return {
    state: JSON.parse(row.payload),
    mode
  };
  if (type === 'photo') return {
    image: (await first('SELECT data FROM photos WHERE owner=? AND id=?', key, body.id))?.data
  };
  if (type === 'suggest' || type === 'ocr') {
    if (type === 'ocr') photo(body.image);
    return ai(env, body, native);
  }
  const prev = JSON.parse(row.payload);
  check(body.version === prev.version, 'Данные изменились. Обновите страницу.');
  const state = apply(prev, body, day(0, new Date(Date.now() + 3 * 3600000)));
  const uploads = [];
  function attach(obj, field) {
    if (!obj[field]) return;
    photo(obj[field]);
    const id = uid();
    // The uploads and final UPDATE share the same revision guard and transaction.
    // A competing writer that lost the race inserts zero rows.
    uploads.push(db.prepare(
      'INSERT INTO photos(id,owner,data) SELECT ?,key,? FROM workspaces WHERE key=? AND rev=?'
    ).bind(id, obj[field], key, prev.version));
    obj[field] = id;
  }
  if (type === 'audit') state.audits[0].rows.forEach(row => attach(row, 'file'));
  if (type === 'close') attach(state.tasks.find(task => task.id === body.id), 'after');
  const payload = JSON.stringify(state);
  check(new TextEncoder().encode(payload).length < 1800000, 'Достигнут лимит демоверсии');
  const update = db.prepare('UPDATE workspaces SET payload=?,rev=? WHERE key=? AND rev=?').bind(payload, state.version, key, prev.version);
  const out = (await db.batch([...uploads, update])).at(-1);
  check(out.meta.changes === 1, 'Данные изменились. Обновите страницу.');
  return {
    state
  };
}
