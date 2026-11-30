import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRaidCounters } from '../../../server/pogoService.ts';

type ReqWithQuery = IncomingMessage & { query?: Record<string, string | string[]> };

export default async function handler(req: ReqWithQuery, res: ServerResponse) {
  const rawId = Array.isArray(req.query?.id)
    ? req.query?.id[0]
    : req.query?.id || (req.url || '').split('?')[0].split('/').pop();
  const id = Number(rawId);

  if (!Number.isInteger(id) || id < 1) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: '유효하지 않은 포켓몬 번호입니다.' }));
    return;
  }

  try {
    const counters = await getRaidCounters(id);
    if (!counters) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: '레이드 보스 정보를 찾을 수 없습니다.' }));
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.end(JSON.stringify(counters));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: '카운터 분석 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}
