import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getPokedexSummary,
  refreshPokedexCache,
  getPokemonDetail,
  getRaidBosses,
  getRaidCounters,
  analyzeRaidParty,
} from './server/pogoService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'go-dex' });
  });

  app.get('/api/pokedex/summary', async (_req, res) => {
    try {
      const data = await getPokedexSummary();
      res.json(data);
    } catch (error) {
      console.error('Pokedex summary error:', error);
      res.status(502).json({
        error: '포켓몬 GO 데이터를 불러오는 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  app.post('/api/pokedex/refresh', async (_req, res) => {
    try {
      const meta = await refreshPokedexCache();
      res.json({ meta });
    } catch (error) {
      res.status(502).json({
        error: '데이터 새로고침에 실패했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  app.get('/api/pokedex/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: '유효하지 않은 도감 번호입니다.' });
      return;
    }
    try {
      const detail = await getPokemonDetail(id);
      if (!detail) {
        res.status(404).json({ error: '해당 포켓몬을 찾을 수 없습니다.' });
        return;
      }
      res.json(detail);
    } catch (error) {
      console.error(`Pokedex detail error (${id}):`, error);
      res.status(502).json({
        error: '포켓몬 상세 정보를 불러오는 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  app.get('/api/raids/bosses', async (_req, res) => {
    try {
      const data = await getRaidBosses();
      res.json(data);
    } catch (error) {
      console.error('Raid bosses error:', error);
      res.status(502).json({
        error: '레이드 보스 데이터를 불러오지 못했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  app.get('/api/raids/counters/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: '유효하지 않은 포켓몬 번호입니다.' });
      return;
    }
    try {
      const counters = await getRaidCounters(id);
      if (!counters) {
        res.status(404).json({ error: '레이드 보스 정보를 찾을 수 없습니다.' });
        return;
      }
      res.json(counters);
    } catch (error) {
      console.error(`Raid counters error (${id}):`, error);
      res.status(502).json({
        error: '카운터 분석 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  app.post('/api/raids/analyze', async (req, res) => {
    try {
      const analysis = await analyzeRaidParty(req.body);
      res.json(analysis);
    } catch (error) {
      console.error('Raid analyze error:', error);
      res.status(500).json({
        error: '레이드 클리어 분석 중 오류가 발생했습니다.',
        detail: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GO DEX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
