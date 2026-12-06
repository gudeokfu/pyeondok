import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2';
import type {
  AccessPriority,
  CatalogStats,
  EditionInfo,
  FormatCode,
  ReadingRoute,
  WorkDetail,
  WorksQueryResponse,
  WorkSummary,
} from '../src/types/book.ts';

let pool: mysql.Pool | null = null;

function validateDbEnv(): {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
} {
  const host = process.env.DB_HOST?.trim();
  const portRaw = process.env.DB_PORT?.trim();
  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME?.trim();

  if (!host || !portRaw || !user || password === undefined || password === '' || !database) {
    throw new Error('DB_ENV_MISSING');
  }

  const port = Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error('DB_ENV_INVALID_PORT');
  }

  return { host, port, user, password, database };
}

function getPool(): mysql.Pool {
  if (!pool) {
    const cfg = validateDbEnv();
    pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
      },
    });
  }
  return pool;
}

export function normalizeFormatCode(raw: string | null | undefined): FormatCode {
  const val = (raw ?? '').trim().toUpperCase();
  if (
    val === 'EBOOK' ||
    val === 'E-BOOK' ||
    val === 'EB' ||
    val === '전자책'
  ) {
    return 'EBOOK';
  }
  if (
    val === 'AUDIOBOOK' ||
    val === 'AUDIO' ||
    val === 'AB' ||
    val === '오디오북'
  ) {
    return 'AUDIOBOOK';
  }
  return 'LARGE_PRINT';
}

function normalizePriority(
  rawPriority: number | null | undefined,
  accessType: string | null | undefined
): AccessPriority {
  if (rawPriority === 1 || rawPriority === 2 || rawPriority === 3) {
    return rawPriority;
  }
  const typeText = (accessType ?? '').toLowerCase();
  if (
    typeText.includes('도서관') ||
    typeText.includes('library') ||
    typeText.includes('대출')
  ) {
    return 1;
  }
  if (
    typeText.includes('민간') ||
    typeText.includes('구매') ||
    typeText.includes('구독') ||
    typeText.includes('commercial') ||
    typeText.includes('platform')
  ) {
    return 2;
  }
  return 3;
}

function formatDateValue(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  const str = String(val);
  return str.length >= 10 ? str.slice(0, 10) : str;
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

interface EditionRow extends RowDataPacket {
  work_id: number;
  title: string;
  author: string;
  edition_id: number;
  format_code: string;
  volume_label: string | null;
  isbn13: string | null;
  loan_rank: number | null;
  loan_count: number | null;
  class_no: string | null;
  class_nm: string | null;
  cover_url: string | null;
}

interface ReadingRouteRow extends RowDataPacket {
  work_id: number;
  title: string;
  author: string;
  edition_id: number;
  format_code: string;
  volume_label: string | null;
  link_id: number | null;
  provider_name: string | null;
  source_url: string | null;
  access_type: string | null;
  checked_on: string | Date | null;
  priority_no: number | null;
  route_label: string | null;
}

interface FormatCountRow extends RowDataPacket {
  format_code: string;
  work_count: number;
}

interface TotalWorksRow extends RowDataPacket {
  total_works: number;
}

interface ProviderRow extends RowDataPacket {
  provider_name: string;
}

interface CategoryCountRow extends RowDataPacket {
  class_nm: string | null;
  work_count: number;
}

function assembleWorks(
  editionRows: EditionRow[],
  routeRows: ReadingRouteRow[]
): WorkDetail[] {
  const routesByEdition = new Map<number, ReadingRoute[]>();
  for (const row of routeRows) {
    if (!row.link_id || !row.provider_name) continue;
    const formatCode = normalizeFormatCode(row.format_code);
    const priorityNo = normalizePriority(row.priority_no, row.access_type);
    const list = routesByEdition.get(row.edition_id) ?? [];
    list.push({
      linkId: row.link_id,
      editionId: row.edition_id,
      formatCode,
      volumeLabel: row.volume_label,
      isbn13: null,
      providerName: row.provider_name,
      sourceUrl: row.source_url,
      accessType: row.access_type ?? '서지정보 및 이용 조건 확인',
      checkedOn: formatDateValue(row.checked_on),
      priorityNo,
      routeLabel: row.route_label ?? row.access_type ?? '이용 경로 안내',
    });
    routesByEdition.set(row.edition_id, list);
  }

  const worksMap = new Map<
    number,
    {
      workId: number;
      title: string;
      author: string;
      classNo: string | null;
      classNm: string | null;
      coverUrl: string | null;
      editions: EditionInfo[];
    }
  >();

  for (const row of editionRows) {
    let work = worksMap.get(row.work_id);
    if (!work) {
      work = {
        workId: row.work_id,
        title: row.title,
        author: row.author,
        classNo: row.class_no,
        classNm: row.class_nm,
        coverUrl: row.cover_url,
        editions: [],
      };
      worksMap.set(row.work_id, work);
    } else {
      if (!work.classNo && row.class_no) work.classNo = row.class_no;
      if (!work.classNm && row.class_nm) work.classNm = row.class_nm;
      if (!work.coverUrl && row.cover_url) work.coverUrl = row.cover_url;
    }

    const formatCode = normalizeFormatCode(row.format_code);
    const editionRoutes = (routesByEdition.get(row.edition_id) ?? []).map(
      (r) => ({
        ...r,
        isbn13: row.isbn13,
      })
    );

    work.editions.push({
      editionId: row.edition_id,
      formatCode,
      volumeLabel: row.volume_label,
      isbn13: row.isbn13,
      loanRank: row.loan_rank,
      loanCount: row.loan_count,
      routes: editionRoutes,
    });
  }

  const results: WorkDetail[] = [];
  for (const work of worksMap.values()) {
    const LARGE_PRINT = work.editions.filter(
      (e) => e.formatCode === 'LARGE_PRINT'
    );
    const EBOOK = work.editions.filter((e) => e.formatCode === 'EBOOK');
    const AUDIOBOOK = work.editions.filter(
      (e) => e.formatCode === 'AUDIOBOOK'
    );

    const availableFormats: FormatCode[] = [];
    if (LARGE_PRINT.length > 0) availableFormats.push('LARGE_PRINT');
    if (EBOOK.length > 0) availableFormats.push('EBOOK');
    if (AUDIOBOOK.length > 0) availableFormats.push('AUDIOBOOK');

    const allRoutes = work.editions.flatMap((e) => e.routes);
    const providers = Array.from(new Set(allRoutes.map((r) => r.providerName)));
    const hasLibraryEbookOrAudio = [...EBOOK, ...AUDIOBOOK]
      .flatMap((e) => e.routes)
      .some((r) => r.priorityNo === 1);

    const largePrintLoanCount = LARGE_PRINT.reduce(
      (sum, e) => sum + (e.loanCount ?? 0),
      0
    );
    const ranks = LARGE_PRINT.map((e) => e.loanRank).filter(
      (r): r is number => r !== null
    );
    const bestLoanRank = ranks.length > 0 ? Math.min(...ranks) : null;

    results.push({
      workId: work.workId,
      title: work.title,
      author: work.author,
      classNo: work.classNo,
      classNm: work.classNm,
      coverUrl: work.coverUrl,
      largePrintLoanCount,
      bestLoanRank,
      availableFormats,
      providers,
      hasLibraryEbookOrAudio,
      largePrintVolumeCount: LARGE_PRINT.length,
      editionsByFormat: {
        LARGE_PRINT,
        EBOOK,
        AUDIOBOOK,
      },
    });
  }

  return results;
}

function toSummary(detail: WorkDetail): WorkSummary {
  return {
    workId: detail.workId,
    title: detail.title,
    author: detail.author,
    classNo: detail.classNo,
    classNm: detail.classNm,
    coverUrl: detail.coverUrl,
    largePrintLoanCount: detail.largePrintLoanCount,
    bestLoanRank: detail.bestLoanRank,
    availableFormats: detail.availableFormats,
    providers: detail.providers,
    hasLibraryEbookOrAudio: detail.hasLibraryEbookOrAudio,
    largePrintVolumeCount: detail.largePrintVolumeCount,
  };
}

export interface WorkFilterParams {
  q?: string;
  format?: string;
  provider?: string;
  category?: string;
  collection?: 'all' | 'three-formats' | 'library-digital' | 'popular';
  sort?: 'popular' | 'title';
  page?: number;
  pageSize?: number;
}

export async function queryWorks(
  params: WorkFilterParams
): Promise<WorksQueryResponse> {
  const db = getPool();

  const qRaw = (params.q ?? '').trim();
  const formatFilter = params.format
    ? normalizeFormatCode(params.format)
    : null;
  const providerFilter = (params.provider ?? '').trim();
  const categoryFilter = (params.category ?? '').trim();
  const collection = params.collection ?? 'all';
  const sort = params.sort ?? 'popular';
  const page = Math.max(1, Number(params.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Number(params.pageSize ?? 12)));

  // Parameterized SQL filtering for search query
  const whereClauses: string[] = [];
  const queryParams: Array<string | number> = [];

  if (qRaw) {
    const likePattern = `%${escapeLikePattern(qRaw)}%`;
    whereClauses.push('(w.title LIKE ? OR w.author LIKE ?)');
    queryParams.push(likePattern, likePattern);
  }

  const whereSql =
    whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [editionRows] = await db.execute<EditionRow[]>(
    `
      SELECT
        w.work_id,
        w.title,
        w.author,
        e.edition_id,
        e.format_code,
        e.volume_label,
        e.isbn13,
        ls.loan_rank,
        ls.loan_count,
        ls.class_no,
        ls.class_nm,
        ls.cover_url
      FROM works w
      JOIN editions e ON e.work_id = w.work_id
      LEFT JOIN loan_stats ls ON ls.edition_id = e.edition_id
      ${whereSql}
      ORDER BY w.work_id ASC, e.edition_id ASC
    `,
    queryParams
  );

  const routeWhere =
    whereClauses.length > 0
      ? `WHERE link_id IS NOT NULL AND (title LIKE ? OR author LIKE ?)`
      : `WHERE link_id IS NOT NULL`;

  const [routeRows] = await db.execute<ReadingRouteRow[]>(
    `
      SELECT
        work_id,
        title,
        author,
        edition_id,
        format_code,
        volume_label,
        link_id,
        provider_name,
        source_url,
        access_type,
        checked_on,
        priority_no,
        route_label
      FROM reading_routes
      ${routeWhere}
      ORDER BY priority_no ASC, link_id ASC
    `,
    queryParams
  );

  const works = assembleWorks(editionRows, routeRows);

  let filtered = works.filter((w) => {
    if (params.format && formatFilter) {
      if (!w.availableFormats.includes(formatFilter)) return false;
    }

    if (providerFilter && providerFilter !== '전체') {
      if (!w.providers.includes(providerFilter)) return false;
    }

    if (categoryFilter && categoryFilter !== '전체') {
      if ((w.classNm ?? '기타') !== categoryFilter) return false;
    }

    if (collection === 'three-formats') {
      if (w.availableFormats.length < 3) return false;
    } else if (collection === 'library-digital') {
      if (!w.hasLibraryEbookOrAudio) return false;
    }

    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sort === 'title') {
      return a.title.localeCompare(b.title, 'ko');
    }
    if (b.largePrintLoanCount !== a.largePrintLoanCount) {
      return b.largePrintLoanCount - a.largePrintLoanCount;
    }
    const rankA = a.bestLoanRank ?? 999999;
    const rankB = b.bestLoanRank ?? 999999;
    if (rankA !== rankB) return rankA - rankB;
    return a.title.localeCompare(b.title, 'ko');
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const paginated = filtered.slice(start, start + pageSize).map(toSummary);

  return {
    works: paginated,
    total,
    page: safePage,
    pageSize,
    totalPages,
    isSampleData: false,
  };
}

export async function getWorkDetailById(
  workId: number
): Promise<{ work: WorkDetail | null; isSampleData: boolean }> {
  const db = getPool();

  const [editionRows] = await db.execute<EditionRow[]>(
    `
      SELECT
        w.work_id,
        w.title,
        w.author,
        e.edition_id,
        e.format_code,
        e.volume_label,
        e.isbn13,
        ls.loan_rank,
        ls.loan_count,
        ls.class_no,
        ls.class_nm,
        ls.cover_url
      FROM works w
      JOIN editions e ON e.work_id = w.work_id
      LEFT JOIN loan_stats ls ON ls.edition_id = e.edition_id
      WHERE w.work_id = ?
      ORDER BY e.edition_id ASC
    `,
    [workId]
  );

  if (editionRows.length === 0) {
    return { work: null, isSampleData: false };
  }

  const [routeRows] = await db.execute<ReadingRouteRow[]>(
    `
      SELECT
        work_id,
        title,
        author,
        edition_id,
        format_code,
        volume_label,
        link_id,
        provider_name,
        source_url,
        access_type,
        checked_on,
        priority_no,
        route_label
      FROM reading_routes
      WHERE work_id = ? AND link_id IS NOT NULL
      ORDER BY priority_no ASC, link_id ASC
    `,
    [workId]
  );

  const assembled = assembleWorks(editionRows, routeRows);
  return { work: assembled[0] ?? null, isSampleData: false };
}

interface EditionIsbnRow extends RowDataPacket {
  edition_id: number;
  work_id: number;
  format_code: string;
  isbn13: string | null;
}

export async function getLargePrintEditionIsbn(
  workId: number,
  editionId: number
): Promise<{ found: boolean; isLargePrint: boolean; isbn13: string | null }> {
  const db = getPool();
  const [rows] = await db.execute<EditionIsbnRow[]>(
    `
      SELECT edition_id, work_id, format_code, isbn13
      FROM editions
      WHERE work_id = ? AND edition_id = ?
      LIMIT 1
    `,
    [workId, editionId]
  );

  const row = rows[0];
  if (!row) {
    return { found: false, isLargePrint: false, isbn13: null };
  }

  return {
    found: true,
    isLargePrint: normalizeFormatCode(row.format_code) === 'LARGE_PRINT',
    isbn13: row.isbn13,
  };
}

export async function getCatalogStats(): Promise<CatalogStats> {
  const db = getPool();

  // Compute exact distinct work counts directly via SQL COUNT(DISTINCT work_id)
  const [totalRows] = await db.query<TotalWorksRow[]>(
    'SELECT COUNT(DISTINCT work_id) AS total_works FROM works'
  );

  const [formatRows] = await db.query<FormatCountRow[]>(
    'SELECT format_code, COUNT(DISTINCT work_id) AS work_count FROM editions GROUP BY format_code'
  );

  const [providerRows] = await db.query<ProviderRow[]>(
    `
      SELECT DISTINCT p.provider_name
      FROM providers p
      JOIN access_links al ON al.provider_id = p.provider_id
      ORDER BY p.provider_name ASC
    `
  );

  const [categoryRows] = await db.query<CategoryCountRow[]>(
    `
      SELECT
        COALESCE(NULLIF(TRIM(ls.class_nm), ''), '기타') AS class_nm,
        COUNT(DISTINCT e.work_id) AS work_count
      FROM editions e
      LEFT JOIN loan_stats ls ON ls.edition_id = e.edition_id
      WHERE ls.class_nm IS NOT NULL OR NOT EXISTS (
        SELECT 1
        FROM editions e2
        JOIN loan_stats ls2 ON ls2.edition_id = e2.edition_id
        WHERE e2.work_id = e.work_id AND ls2.class_nm IS NOT NULL
      )
      GROUP BY COALESCE(NULLIF(TRIM(ls.class_nm), ''), '기타')
      ORDER BY work_count DESC, class_nm ASC
    `
  );

  let largePrintWorks = 0;
  let ebookWorks = 0;
  let audiobookWorks = 0;

  for (const row of formatRows) {
    const code = normalizeFormatCode(row.format_code);
    const count = Number(row.work_count ?? 0);
    if (code === 'LARGE_PRINT') largePrintWorks += count;
    else if (code === 'EBOOK') ebookWorks += count;
    else if (code === 'AUDIOBOOK') audiobookWorks += count;
  }

  const totalWorks = Number(totalRows[0]?.total_works ?? 0);
  const providers = providerRows
    .map((r) => r.provider_name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ko'));

  const categories = categoryRows.map((r) => ({
    name: r.class_nm || '기타',
    count: Number(r.work_count ?? 0),
  }));

  return {
    totalWorks,
    largePrintWorks,
    ebookWorks,
    audiobookWorks,
    isSampleData: false,
    categories,
    providers,
  };
}
