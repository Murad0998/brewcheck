// Cloudflare Pages serves index.html directly, with D1 bound as DB for /api.
import { handler } from './worker.mjs';

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path !== '/api') return env.ASSETS.fetch(request);
    if (!env.DB) {
      return Response.json({error:'База ещё не подключена. Пока доступно демо.'}, {status:503});
    }
    return handler(request, env);
  }
};
