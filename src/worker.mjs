import { api } from './api.mjs';
import page from '../build/BrewCheck.html';
export async function handler(req, env, native) {
  const path = new URL(req.url).pathname;
  if (path === '/') return new Response(page, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    }
  });
  if (path !== '/api' || req.method !== 'POST') return new Response('Not found', {
    status: 404
  });
  if (!req.headers.get('content-type')?.startsWith('application/json') || +req.headers.get('content-length') > 12000000) return new Response('Invalid request', {
    status: 400
  });
  try {
    const result = await api(env.DB, env, await req.json(), req.headers.get('authorization')?.replace(/^Bearer /, ''), native);
    return Response.json(result, {
      headers: {
        'Cache-Control': 'no-store'
      }
    });
  } catch (e) {
    return Response.json({
      error: /^[А-ЯЁ]/.test(e.message) ? e.message : 'Не удалось обработать запрос. Проверьте данные.'
    }, {
      status: 400
    });
  }
}
export default {
  fetch: (req, env) => handler(req, env)
};
