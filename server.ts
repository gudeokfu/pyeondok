import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getCatalogStats,
  getLargePrintEditionIsbn,
  getWorkDetailById,
  queryWorks,
} from './server/db.ts';
import {
  HoldingsApiError,
  searchLibrariesByIsbn,
} from './server/data4library.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOLDINGS_RATE_WINDOW_MS = 60_000;
const HOLDINGS_RATE_LIMIT = 20;
const holdingsRateMap = new Map<string, number[]>();

function isHoldingsRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = (holdingsRateMap.get(clientKey) ?? []).filter(
    (t) => now - t < HOLDINGS_RATE_WINDOW_MS
  );
  if (timestamps.length >= HOLDINGS_RATE_LIMIT) {
    holdingsRateMap.set(clientKey, timestamps);
    return true;
  }
  timestamps.push(now);
  holdingsRateMap.set(clientKey, timestamps);
  if (holdingsRateMap.size > 5000) {
    for (const [k, list] of holdingsRateMap.entries()) {
      if (list.every((t) => now - t >= HOLDINGS_RATE_WINDOW_MS)) {
        holdingsRateMap.delete(k);
      }
    }
  }
  return false;
}

async function createServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json());

  // API Routes (no DB credentials or API keys ever exposed to frontend or logs)
  app.get('/api/meta', async (_req, res) => {
    try {
      const stats = await getCatalogStats();
      res.json(stats);
    } catch (error) {
      const errCode =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'DB_ERROR';
      console.error('Database query failed (/api/meta):', errCode);
      res.status(503).json({
        error: '데이터베이스 연결에 실패했습니다. 잠시 후 다시 시도해주세요.',
      });
    }
  });

  app.get('/api/works', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const format =
        typeof req.query.format === 'string' && req.query.format.trim() !== ''
          ? req.query.format
          : undefined;
      const provider =
        typeof req.query.provider === 'string' ? req.query.provider : undefined;
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const collection =
        req.query.collection === 'three-formats' ||
        req.query.collection === 'library-digital' ||
        req.query.collection === 'popular'
          ? req.query.collection
          : 'all';
      const sort = req.query.sort === 'title' ? 'title' : 'popular';
      const page = req.query.page ? Number(req.query.page) : 1;
      const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 12;

      const data = await queryWorks({
        q,
        format,
        provider,
        category,
        collection,
        sort,
        page,
        pageSize,
      });
      res.json(data);
    } catch (error) {
      const errCode =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'DB_ERROR';
      console.error('Database query failed (/api/works):', errCode);
      res.status(503).json({
        error: '데이터베이스 연결에 실패했습니다. 도서 목록을 불러올 수 없습니다.',
      });
    }
  });

  app.get('/api/works/:workId', async (req, res) => {
    try {
      const workId = Number(req.params.workId);
      if (!Number.isInteger(workId) || workId <= 0) {
        res.status(400).json({ error: '올바른 도서 번호가 아닙니다.' });
        return;
      }

      const result = await getWorkDetailById(workId);
      if (!result.work) {
        res.status(404).json({ error: '해당 도서 정보를 찾을 수 없습니다.' });
        return;
      }

      res.json(result);
    } catch (error) {
      const errCode =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'DB_ERROR';
      console.error('Database query failed (/api/works/:workId):', errCode);
      res.status(503).json({
        error: '데이터베이스 연결에 실패했습니다. 도서 상세 정보를 불러올 수 없습니다.',
      });
    }
  });

  app.get('/api/holdings', async (req, res) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'unknown';

    if (isHoldingsRateLimited(clientIp)) {
      res.status(429).json({
        error: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const workId = Number(req.query.workId);
    const editionId = Number(req.query.editionId);
    const region =
      typeof req.query.region === 'string' ? req.query.region.trim() : '';
    const pageNo = req.query.pageNo ? Number(req.query.pageNo) : 1;

    if (
      !Number.isInteger(workId) ||
      workId <= 0 ||
      !Number.isInteger(editionId) ||
      editionId <= 0
    ) {
      res.status(400).json({
        error: '올바른 도서 판본 정보가 아닙니다.',
        code: 'INVALID_EDITION',
      });
      return;
    }

    try {
      const edition = await getLargePrintEditionIsbn(workId, editionId);
      if (!edition.found || !edition.isLargePrint) {
        res.status(404).json({
          error: '큰글자책 판본 정보를 찾을 수 없습니다.',
          code: 'EDITION_NOT_FOUND',
        });
        return;
      }

      if (!edition.isbn13) {
        res.status(400).json({
          error: 'ISBN 정보 미확인',
          code: 'ISBN_MISSING',
        });
        return;
      }

      const data = await searchLibrariesByIsbn({
        isbn: edition.isbn13,
        region,
        pageNo,
      });
      res.json(data);
    } catch (error) {
      if (error instanceof HoldingsApiError) {
        if (error.status >= 500 && error.code !== 'API_KEY_MISSING') {
          console.error('Holdings upstream error:', error.code);
        }
        res.status(error.status).json({
          error: error.message,
          code: error.code,
        });
        return;
      }
      console.error('Holdings lookup failed');
      res.status(503).json({
        error: '소장 도서관 조회 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
        code: 'HOLDINGS_LOOKUP_FAILED',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
