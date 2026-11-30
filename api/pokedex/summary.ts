import type { IncomingMessage, ServerResponse } from 'node:http';
import { getPokedexSummary } from '../../server/pogoService.ts';

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const data = await getPokedexSummary();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.end(JSON.stringify(data));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: '포켓몬 GO 데이터를 불러오는 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}
