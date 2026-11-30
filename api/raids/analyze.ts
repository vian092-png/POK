import type { IncomingMessage, ServerResponse } from 'node:http';
import { analyzeRaidParty } from '../../server/pogoService.ts';
import type { RaidAnalysisRequest } from '../../src/types/pokemon.ts';

type ReqWithBody = IncomingMessage & { body?: unknown };

async function readJsonBody(req: ReqWithBody): Promise<RaidAnalysisRequest> {
  if (req.body && typeof req.body === 'object') {
    return req.body as RaidAnalysisRequest;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as RaidAnalysisRequest;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8');
  return (raw ? JSON.parse(raw) : {}) as RaidAnalysisRequest;
}

export default async function handler(req: ReqWithBody, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const analysis = await analyzeRaidParty(body);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(analysis));
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: '레이드 클리어 분석 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}
