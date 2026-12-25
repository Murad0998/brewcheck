import { day, inspect, normalizeTemplate, check, closeTask } from './domain.mjs';
const bank = [['Молоко и сливки в пределах срока годности?', 30, 'молоко срок годности дата продукты холодильник открытие бар маркировка'], ['Кофемашина промыта, паровая трубка чистая?', 20, 'оборудование кофемашина чистота уборка бар закрытие'], ['На витрине есть ценники ко всем позициям?', 20, 'ценники витрина десерты выпечка открытие'], ['Столы и стойка чистые?', 15, 'чистота зал уборка стойка открытие гости'], ['Касса готова к первому заказу?', 15, 'открытие касса утро готовность'], ['На открытых упаковках есть время вскрытия?', 20, 'хранение холодильник продукты маркировка молоко срок годности'], ['Бариста повторяет заказ перед оплатой?', 10, 'обслуживание сервис бариста касса гости'], ['Гостя приветствуют при входе?', 10, 'приветствие сервис общение обслуживание гости'], ['Рецептура контрольного напитка соблюдена?', 15, 'бариста напиток кофе эспрессо качество вкус помол'], ['Отходы вынесены, баки вымыты?', 15, 'уборка чистота мусор закрытие'], ['Смена на кассе закрыта?', 20, 'касса закрытие вечер деньги смена'], ['Температура холодильника соответствует режиму хранения?', 25, 'холодильник температура молоко продукты хранение'], ['У витрины чистое стекло?', 15, 'витрина уборка чистота десерты кондитерская'], ['Бариста в чистой форме с бейджем?', 10, 'обслуживание персонал одежда форма сервис'], ['В санузле есть мыло и бумага?', 10, 'уборка санузел гигиена чистота']];
export const base = {
  id: 'open',
  title: 'Открытие кофейни',
  items: bank.slice(0, 5).map(([q, points]) => ({
    q,
    points,
    photo: false
  }))
};
// Small local retrieval model. Character n-grams handle common Russian endings.
function grams(s) {
  const out = [];
  for (const word of s.toLowerCase().match(/[а-яёa-z0-9]+/g) || []) {
    for (let j = 0; j <= word.length - 3; j++) out.push(word.slice(j, j + 3));
  }
  return new Set(out);
}
function rank(prompt) {
  const query = grams(prompt.replace(/^(?:проверь(?:те)?|проверить|контроль|проверка)\s+/i, '')),
    docs = bank.map(([q, _, tags]) => grams(tags + ' ' + q));
  const ranked = docs.map((doc, i) => ({
    i,
    rank: [...query].reduce((r, g) => r + (doc.has(g) ? Math.log(1 + docs.length / docs.filter(d => d.has(g)).length) : 0), 0) / Math.sqrt(doc.size)
  }));
  return ranked.sort((a, b) => b.rank - a.rank).filter(({
    i
  }) => !(/закрыт/i.test(prompt) && i === 4) && !(/открыт/i.test(prompt) && i === 10)).slice(0, 5);
}
const weight = /(?:^|\s)(\d{1,3})\s*балл(?:ов|а)?(?=\s|$)/i;
const evidence = /(?:^|\s)(без фото|фото не обязательно|фото обязательно|обязательно(?:е)? фото|с фото|нужно фото|фото)(?=\s|$)/i;

function instructions(fragment) {
  const match = fragment.match(weight);
  const proof = fragment.match(evidence);
  const points = match && Number(match[1]);
  const options = {};
  if (points >= 1 && points <= 100) options.points = points;
  if (proof) options.photo = !/без|не обязательно/i.test(proof[1]);
  const text = options.points ? fragment.replace(weight, ' ') : fragment;
  const topic = text.replace(evidence, ' ').replace(/[\s:—–-]+$/,'').trim();
  return { topic, options };
}

export function splitNotes(raw) {
  const items = [], seen = new Map(), review = [];
  const parts = raw.split(/[,.](?!\d)|[;!?\n]/).map(s => s.trim()).filter(Boolean);
  for (const fragment of parts) {
    const {topic,options} = instructions(fragment);
    if (!topic && items.length) {
      Object.assign(items.at(-1),options);
      continue;
    }
    if (items.length >= 30) break;
    const [first,second] = rank(topic);
    // Keep unfamiliar instructions and quantitative conditions verbatim.
    if (!topic || /\d/.test(topic) || first.rank < 0.7 || first.rank-second.rank < 0.12) {
      const q = topic || fragment;
      review.push(q);
      items.push({ q:q.slice(0,250), points:10, photo:false, ...options });
      continue;
    }
    const previous = seen.get(first.i);
    if (previous) {
      Object.assign(previous,options);
      continue;
    }
    const [q,points] = bank[first.i];
    const item = {q,points,photo:false,...options};
    seen.set(first.i,item);
    items.push(item);
  }
  return {items,review};
}

export function suggest(prompt) {
  const title = prompt.trim().slice(0,80);
  const explicit = /[,;\n]/.test(prompt) || weight.test(prompt) || evidence.test(prompt);
  if (explicit) {
    const {items} = splitNotes(prompt);
    if (items.length) return {title,items};
  }
  if (/^открытие (кофейни|смены)$/i.test(title)) return {title,items:structuredClone(base.items)};
  const chosen = rank(prompt);
  if (chosen[0].rank < 0.7 || /\d/.test(prompt)) {
    return {title, items:[{q:prompt.trim().slice(0,250), points:10, photo:false}]};
  }
  return {
    title,
    items: chosen.map(({i}) => ({
      q: bank[i][0], points: bank[i][1], photo: false
    }))
  };
}
export function initial(name, demo = false, today = day()) {
  const data = {
    name,
    places: demo ? ['Покровка', 'Чистые пруды', 'Сретенка'] : [name],
    templates: [base],
    audits: [],
    tasks: [],
    events: demo ? [] : [{
      type: 'registration',
      at: Date.now()
    }],
    version: 0,
    demo
  };
  if (demo) {
    let n = 0;
    for (const fail of [0, 1, 3, 2, 4, 0, 1, -1, 3, -1, 0, 4]) {
      const type = base.items.map((_, k) => ({
        ok: k !== fail,
        owner: ['Аня', 'Илья', 'Максим'][n % 3],
        due: day(1 + n % 2, new Date(today))
      }));
      const result = inspect(base, data.places[n % 3], type, day(Math.floor(n / 3) * 2 - 6, new Date(today)));
      if (n < 9 && result.tasks.length) result.tasks[0].after = 'demo';
      data.audits.unshift(result.audit);
      data.tasks.unshift(...result.tasks);
      n++;
    }
  }
  return data;
}
export function apply(data, action, today = day()) {
  const s = structuredClone(data);
  function event(type) {
    if (!s.events.some(e => e.type === type)) s.events.push({
      type,
      at: Date.now()
    });
  }
  switch (action.type) {
    case 'place':
      {
        const p = action.name.trim();
        check(p && p.length <= 60 && !s.places.includes(p), 'Проверьте название. Возможно, точка уже есть');
        s.places.push(p);
        break;
      }
    case 'template':
      {
        const template = normalizeTemplate(action.value);
        s.templates = [template, ...s.templates.filter(t => t.id !== template.id)];
        event('template');
        break;
      }
    case 'audit':
      {
        const tpl = s.templates.find(t => t.id === action.id);
        check(tpl && s.places.includes(action.place), 'Шаблон или точка не найдены');
        const {
          audit,
          tasks
        } = inspect(tpl, action.place, action.answers, today);
        s.audits.unshift(audit);
        s.tasks.unshift(...tasks);
        event('template');
        event('audit');
        if (tasks.length) event('task');
        break;
      }
    case 'close':
      {
        const i = s.tasks.findIndex(t => t.id === action.id);
        s.tasks[i] = closeTask(s.tasks[i], action.after, today);
        break;
      }
    default:
      throw Error('Неизвестное действие');
  }
  s.version++;
  return s;
}
