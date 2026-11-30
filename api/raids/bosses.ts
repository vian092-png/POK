import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRaidBosses } from '../../server/pogoService.ts';

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const data = await getRaidBosses();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=43200');
    res.end(JSON.stringify(data));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: '레이드 보스 데이터를 불러오지 못했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}
