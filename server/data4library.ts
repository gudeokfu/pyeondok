import type {
  HoldingLibrary,
  LibraryHoldingsResponse,
} from '../src/types/book.ts';

export const DATA4LIBRARY_REGIONS = [
  { code: '11', name: '서울특별시' },
  { code: '21', name: '부산광역시' },
  { code: '22', name: '대구광역시' },
  { code: '23', name: '인천광역시' },
  { code: '24', name: '광주광역시' },
  { code: '25', name: '대전광역시' },
  { code: '26', name: '울산광역시' },
  { code: '29', name: '세종특별자치시' },
  { code: '31', name: '경기도' },
  { code: '32', name: '강원특별자치도' },
  { code: '33', name: '충청북도' },
  { code: '34', name: '충청남도' },
  { code: '35', name: '전북특별자치도' },
  { code: '36', name: '전라남도' },
  { code: '37', name: '경상북도' },
  { code: '38', name: '경상남도' },
  { code: '39', name: '제주특별자치도' },
] as const;

const VALID_REGION_SET = new Set<string>(
  DATA4LIBRARY_REGIONS.map((r) => r.code)
);

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24시간 캐싱
const MAX_CACHE_ENTRIES = 2000;
const PAGE_SIZE = 10;

interface CacheEntry {
  expiresAt: number;
  data: Omit<LibraryHoldingsResponse, 'cached'>;
}

const holdingsCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<
  string,
  Promise<Omit<LibraryHoldingsResponse, 'cached'>>
>();

export class HoldingsApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sanitizeHomepageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : trimmed.includes('.') && !trimmed.includes(':')
      ? `https://${trimmed}`
      : trimmed;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizeText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

function pruneCacheIfNeeded() {
  const now = Date.now();
  for (const [key, entry] of holdingsCache.entries()) {
    if (entry.expiresAt <= now) {
      holdingsCache.delete(key);
    }
  }
  while (holdingsCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = holdingsCache.keys().next().value;
    if (!firstKey) break;
    holdingsCache.delete(firstKey);
  }
}

export function normalizeIsbn13(rawIsbn: string | null | undefined): string | null {
  if (!rawIsbn) return null;
  const digits = rawIsbn.replace(/[^0-9Xx]/g, '').trim();
  if (/^\d{13}$/.test(digits)) {
    return digits;
  }
  return null;
}

export function isValidRegionCode(region: string): boolean {
  return VALID_REGION_SET.has(region);
}

interface RawData4LibraryLib {
  libCode?: unknown;
  libName?: unknown;
  address?: unknown;
  tel?: unknown;
  homepage?: unknown;
}

interface RawData4LibraryResponse {
  response?: {
    error?: unknown;
    numFound?: unknown;
    libs?: Array<{ lib?: RawData4LibraryLib }> | { lib?: RawData4LibraryLib };
  };
}

export async function searchLibrariesByIsbn(params: {
  isbn: string;
  region: string;
  pageNo: number;
}): Promise<LibraryHoldingsResponse> {
  const apiKey = process.env.DATA4LIBRARY_API_KEY?.trim();
  if (!apiKey) {
    throw new HoldingsApiError(
      '도서관정보나루 API 인증키가 설정되지 않았습니다.',
      503,
      'API_KEY_MISSING'
    );
  }

  const cleanIsbn = normalizeIsbn13(params.isbn);
  if (!cleanIsbn) {
    throw new HoldingsApiError(
      '유효한 ISBN13 정보가 없습니다.',
      400,
      'INVALID_ISBN'
    );
  }

  if (!isValidRegionCode(params.region)) {
    throw new HoldingsApiError(
      '올바른 지역을 선택해주세요.',
      400,
      'INVALID_REGION'
    );
  }

  const pageNo = Math.min(100, Math.max(1, Math.floor(params.pageNo || 1)));
  const cacheKey = `${cleanIsbn}:${params.region}:${pageNo}`;

  const cachedEntry = holdingsCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    return {
      ...cachedEntry.data,
      cached: true,
    };
  }

  let pending = inFlightRequests.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const url = new URL('https://data4library.kr/api/libSrchByBook');
      url.searchParams.set('authKey', apiKey);
      url.searchParams.set('isbn', cleanIsbn);
      url.searchParams.set('region', params.region);
      url.searchParams.set('pageNo', String(pageNo));
      url.searchParams.set('pageSize', String(PAGE_SIZE));
      url.searchParams.set('format', 'json');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      let response: Response;
      try {
        response = await fetch(url.toString(), {
          method: 'GET',
          signal: controller.signal,
          headers: { Accept: '*/*' },
        });
      } catch {
        throw new HoldingsApiError(
          '도서관정보나루 서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.',
          502,
          'UPSTREAM_UNREACHABLE'
        );
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        throw new HoldingsApiError(
          '도서관 소장 정보를 조회하지 못했습니다. 잠시 후 다시 시도해주세요.',
          502,
          'UPSTREAM_HTTP_ERROR'
        );
      }

      let raw: RawData4LibraryResponse;
      try {
        raw = (await response.json()) as RawData4LibraryResponse;
      } catch {
        throw new HoldingsApiError(
          '도서관 소장 정보 응답 형식을 읽지 못했습니다.',
          502,
          'UPSTREAM_PARSE_ERROR'
        );
      }

      const body = raw?.response;
      if (!body) {
        throw new HoldingsApiError(
          '도서관 소장 정보 응답이 올바르지 않습니다.',
          502,
          'UPSTREAM_EMPTY'
        );
      }

      if (body.error) {
        throw new HoldingsApiError(
          '도서관정보나루 API 조회 중 오류가 발생했습니다. 인증키 또는 호출 한도를 확인해주세요.',
          502,
          'UPSTREAM_API_ERROR'
        );
      }

      const rawLibs = Array.isArray(body.libs)
        ? body.libs
        : body.libs && typeof body.libs === 'object'
        ? [body.libs]
        : [];

      const libraries: HoldingLibrary[] = [];
      for (const item of rawLibs) {
        const lib = item?.lib;
        if (!lib) continue;
        const libName = sanitizeText(lib.libName);
        if (!libName) continue;

        libraries.push({
          libCode: sanitizeText(lib.libCode),
          libName,
          address: sanitizeText(lib.address),
          tel: sanitizeText(lib.tel),
          homepage: sanitizeHomepageUrl(lib.homepage),
        });
      }

      const numFoundRaw = Number(body.numFound ?? libraries.length);
      const numFound = Number.isFinite(numFoundRaw) && numFoundRaw >= 0 ? numFoundRaw : libraries.length;

      const payload: Omit<LibraryHoldingsResponse, 'cached'> = {
        isbn: cleanIsbn,
        region: params.region,
        pageNo,
        pageSize: PAGE_SIZE,
        numFound,
        libraries,
      };

      pruneCacheIfNeeded();
      holdingsCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: payload,
      });

      return payload;
    })();

    inFlightRequests.set(cacheKey, pending);
  }

  try {
    const result = await pending;
    return {
      ...result,
      cached: false,
    };
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}
