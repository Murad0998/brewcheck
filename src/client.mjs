import { readLabel } from './scanner.mjs';
import { apply, initial, suggest } from './catalog.mjs';
import { day, uid } from './domain.mjs';
export const offline = globalThis.location?.protocol === 'file:';
export const today = (n = 0) => day(n, new Date(Date.now() + 10800000));
const memory = {};
export const stored = k => {
  try {
    return localStorage.getItem(k);
  } catch {
    return memory[k];
  }
};
export const save = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    memory[k] = v;
  }
};
// Count one landing session per tab. App reloads may briefly render Landing
// while an existing workspace is being restored.
let visitPending = false;
export async function recordVisit(send = call) {
  if (stored('brew-token') || visitPending) return;
  const key = 'brew-landing-visit';
  try {
    if (sessionStorage.getItem(key)) return;
  } catch {
    // When storage is unavailable the in-memory flag still covers remounts.
  }
  visitPending = true;
  try {
    await send({ type: 'visit' });
  } catch {
    visitPending = false;
    return;
  }
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    // The visit was recorded. Do not retry on a storage error.
  }
}
const sessionData = new Map();
let temporary=false;
async function local(key,value){
  if(!temporary){
    try{return await persistent(key,value)}
    catch(e){
      if(!['SecurityError','InvalidStateError','ReferenceError','NotAllowedError'].includes(e.name))throw e;
      temporary=true;
      globalThis.alert?.('Хранилище браузера отключено. Данные будут доступны до закрытия страницы.');
    }
  }
  if(value) sessionData.set(key,structuredClone(value));
  return structuredClone(sessionData.get(key));
}
function persistent(key, value) {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open('brewcheck-v1', 1);
    db.onupgradeneeded = () => db.result.createObjectStore('data');
    db.onerror = () => reject(db.error);
    db.onsuccess = () => {
      const tx = db.result.transaction('data', 'readwrite');
      const store = tx.objectStore('data');
      const req = value ? store.put(value, key) : store.get(key);
      tx.oncomplete = () => {
        db.result.close();
        resolve(req.result);
      };
      tx.onabort = () => reject(Error('Не удалось сохранить данные'));
    };
  });
}
export async function call(body, token) {
  const {
    type
  } = body;
  if (type === 'load' && !/^[a-f0-9-]{36}$/.test(token) && token !== 'demo') throw Error('Проверьте код доступа');
  if (offline || token === 'demo') {
    if (type === 'visit') return local(uid(), {
      type,
      at: Date.now()
    });
    if (type === 'lead') return local(uid(), body);
    if (type === 'register') {
      token = uid();
      await local(token, initial(body.name));
    }
    if (type === 'suggest') return {
      template: suggest(body.prompt),
      engine: 'Локальный подбор из базы вопросов'
    };
    if (type === 'ocr') return scan(body.image);
    let state = await local(token);
    if (!state && token === 'demo') {
      state = initial('Кофейни', true, today());
      await local(token, state);
    }
    if (!state) throw Error('Код не найден в этом браузере');
    if (type !== 'load' && type !== 'register') {
      if (body.version !== state.version) throw Error('Обновите страницу');
      state = apply(state, body, today());
      await local(token, state);
    }
    return {
      state,
      mode: 'Tesseract.js',
      token
    };
  }
  const response = await fetch('/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {
        Authorization: 'Bearer ' + token
      } : {})
    },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (data.error) throw Error(data.error);
  if (data.browser) return scan(body.image);
  return data;
}
export async function scan(image, rectangle) {
  if (!window.Tesseract) await new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    el.onload = resolve;
    el.onerror = () => reject(Error('Для загрузки OCR нужен интернет. Введите дату вручную.'));
    document.head.append(el);
  });
  const worker = await window.Tesseract.createWorker('eng');
  try {
    return await readLabel(worker, image, rectangle);
  } finally {
    await worker.terminate();
  }
}
export async function compress(file) {
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [.85, .68, .48, .3]) {
      const data = canvas.toDataURL('image/jpeg', q);
      if (data.length < 900000) return data;
    }
    throw Error('Фото слишком большое');
  } finally {
    URL.revokeObjectURL(url);
  }
}
