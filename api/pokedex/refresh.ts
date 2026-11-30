import type { IncomingMessage, ServerResponse } from 'node:http';
import { refreshPokedexCache } from '../../server/pogoService.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  try {
    const meta = await refreshPokedexCache();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ meta }));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: '데이터 새로고침에 실패했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}
