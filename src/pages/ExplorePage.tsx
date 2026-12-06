import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { CatalogStats, WorksQueryResponse } from '../types/book.ts';
import type { AppRoute } from '../components/Header.tsx';
import { BookCard } from '../components/BookCard.tsx';

interface ExplorePageProps {
  initialQuery?: string;
  initialFormat?: string;
  initialCategory?: string;
  initialProvider?: string;
  initialCollection?: 'all' | 'three-formats' | 'library-digital' | 'popular';
  initialSort?: 'popular' | 'title';
  onNavigate: (route: AppRoute) => void;
}

export function ExplorePage({
  initialQuery = '',
  initialFormat = '',
  initialCategory = '전체',
  initialProvider = '전체',
  initialCollection = 'all',
  initialSort = 'popular',
  onNavigate,
}: ExplorePageProps) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [format, setFormat] = useState(initialFormat);
  const [category, setCategory] = useState(initialCategory || '전체');
  const [provider, setProvider] = useState(initialProvider || '전체');
  const [collection, setCollection] = useState<
    'all' | 'three-formats' | 'library-digital' | 'popular'
  >(initialCollection);
  const [sort, setSort] = useState<'popular' | 'title'>(initialSort);
  const [page, setPage] = useState(1);

  const [meta, setMeta] = useState<CatalogStats | null>(null);
  const [result, setResult] = useState<WorksQueryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(initialQuery);
    setAppliedQuery(initialQuery);
    setFormat(initialFormat);
    setCategory(initialCategory || '전체');
    setProvider(initialProvider || '전체');
    setCollection(initialCollection);
    setSort(initialSort);
    setPage(1);
  }, [
    initialQuery,
    initialFormat,
    initialCategory,
    initialProvider,
    initialCollection,
    initialSort,
  ]);

  useEffect(() => {
    fetch('/api/meta')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setMeta(data);
      })
      .catch(() => {
        // Ignore non-fatal meta errors
      });
  }, []);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (appliedQuery) params.set('q', appliedQuery);
      if (format) params.set('format', format);
      if (category && category !== '전체') params.set('category', category);
      if (provider && provider !== '전체') params.set('provider', provider);
      if (collection !== 'all') params.set('collection', collection);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('pageSize', '10');

      const res = await fetch(`/api/works?${params.toString()}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(
          errBody?.error || '도서 목록을 불러오지 못했습니다.'
        );
      }
      const json: WorksQueryResponse = await res.json();
      setResult(json);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '도서 목록을 불러오는 중 문제가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, format, category, provider, collection, sort, page]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
    setPage(1);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setAppliedQuery('');
    setFormat('');
    setCategory('전체');
    setProvider('전체');
    setCollection('all');
    setSort('popular');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(appliedQuery) ||
    Boolean(format) ||
    category !== '전체' ||
    provider !== '전체' ||
    collection !== 'all';

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <header className="border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
        <h1
          className="font-myeongjo text-[1.6rem] font-bold sm:text-[1.85rem]"
          style={{ color: 'var(--text-primary)' }}
        >
          도서 탐색
        </h1>

        <form
          onSubmit={handleSearch}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
          role="search"
        >
          <label htmlFor="explore-search-input" className="sr-only">
            도서명 및 저자 검색
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-6 w-6 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              id="explore-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="책 제목이나 작가 이름 입력"
              className="min-h-[56px] w-full rounded-xl border-2 pr-4 pl-12 text-[1rem]"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <button
            type="submit"
            className="min-h-[56px] shrink-0 whitespace-nowrap rounded-xl px-7 py-3 text-[1.05rem] font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            검색하기
          </button>
        </form>
      </header>

      {/* 필터 */}
      <section
        aria-label="검색 조건"
        className="mt-6 rounded-2xl border p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap gap-3">
          {[
            { code: '', label: '전체 매체' },
            { code: 'LARGE_PRINT', label: '큰글자책' },
            { code: 'EBOOK', label: '전자책' },
            { code: 'AUDIOBOOK', label: '오디오북' },
          ].map((item) => {
            const active = format === item.code;
            return (
              <button
                key={item.code || 'all'}
                type="button"
                onClick={() => {
                  setFormat(item.code);
                  setPage(1);
                }}
                aria-pressed={active}
                className="min-h-[52px] whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold transition-colors"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-card)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-hairline)',
                  color: active
                    ? 'var(--accent-contrast-text)'
                    : 'var(--text-primary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="filter-provider"
              className="block text-[0.95rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              이용처
            </label>
            <select
              id="filter-provider"
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value);
                setPage(1);
              }}
              className="mt-2 min-h-[54px] w-full rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="전체">전체 이용처</option>
              {(meta?.providers ?? []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-[0.95rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              주제
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="mt-2 min-h-[54px] w-full rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="전체">전체 주제</option>
              {(meta?.categories ?? []).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-collection"
              className="block text-[0.95rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              도서 모음
            </label>
            <select
              id="filter-collection"
              value={collection}
              onChange={(e) => {
                setCollection(
                  e.target.value as
                    | 'all'
                    | 'three-formats'
                    | 'library-digital'
                );
                setPage(1);
              }}
              className="mt-2 min-h-[54px] w-full rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">전체 도서</option>
              <option value="three-formats">세 가지 매체 모두 보유</option>
              <option value="library-digital">
                도서관 전자책·오디오북
              </option>
            </select>
          </div>
        </div>
      </section>

      {/* 결과 수 및 정렬 */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p
            className="text-[1.15rem] font-bold tabular-nums"
            style={{ color: 'var(--text-primary)' }}
          >
            총 {(result?.total ?? 0).toLocaleString('ko-KR')}권
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border-2 px-4 py-2 text-[0.95rem] font-bold"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>초기화</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5" role="group" aria-label="정렬">
          {[
            { key: 'popular' as const, label: '인기순' },
            { key: 'title' as const, label: '제목순' },
          ].map((item) => {
            const active = sort === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSort(item.key);
                  setPage(1);
                }}
                aria-pressed={active}
                className="min-h-[52px] whitespace-nowrap rounded-xl border-2 px-5 py-2 text-[0.95rem] font-bold"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-card)',
                  borderColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--border-hairline)',
                  color: active
                    ? 'var(--accent-contrast-text)'
                    : 'var(--text-primary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 목록 */}
      {error ? (
        <div
          role="alert"
          className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border-2 p-6 sm:flex-row sm:items-center"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--warning-text)',
          }}
        >
          <p className="text-[1rem] font-bold">{error}</p>
          <button
            type="button"
            onClick={fetchWorks}
            className="min-h-[52px] shrink-0 rounded-xl px-5 py-2.5 text-[1rem] font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            다시 시도
          </button>
        </div>
      ) : loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            />
          ))}
        </div>
      ) : result && result.works.length === 0 ? (
        <div
          className="mt-8 rounded-2xl border-2 p-10 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <p
            className="text-[1.2rem] font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            조건에 맞는 도서가 없습니다.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-6 min-h-[54px] rounded-xl px-7 py-3 text-[1.05rem] font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            전체 도서 보기
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {(result?.works ?? []).map((work) => (
              <BookCard
                key={work.workId}
                work={work}
                onSelectWork={(workId) =>
                  onNavigate({ page: 'detail', workId })
                }
              />
            ))}
          </div>

          {result && result.totalPages > 1 && (
            <nav
              aria-label="페이지 이동"
              className="mt-10 flex flex-wrap items-center justify-center gap-2.5"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.95rem] font-bold disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                이전
              </button>

              {Array.from({ length: result.totalPages }, (_, i) => i + 1)
                .filter(
                  (num) =>
                    num === 1 ||
                    num === result.totalPages ||
                    Math.abs(num - page) <= 2
                )
                .map((pageNum, idx, arr) => {
                  const active = pageNum === page;
                  const prevNum = arr[idx - 1];
                  const showEllipsis = prevNum && pageNum - prevNum > 1;
                  return (
                    <React.Fragment key={pageNum}>
                      {showEllipsis && (
                        <span
                          className="px-2 text-[1rem] font-bold"
                          style={{ color: 'var(--text-muted)' }}
                          aria-hidden="true"
                        >
                          …
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPage(pageNum)}
                        aria-current={active ? 'page' : undefined}
                        className="min-h-[52px] min-w-[52px] rounded-xl border-2 px-3 py-2 text-[0.98rem] font-bold tabular-nums"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-primary)'
                            : 'var(--bg-card)',
                          borderColor: active
                            ? 'var(--accent-primary)'
                            : 'var(--border-hairline)',
                          color: active
                            ? 'var(--accent-contrast-text)'
                            : 'var(--text-primary)',
                        }}
                      >
                        {pageNum}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(result.totalPages, p + 1))
                }
                className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.95rem] font-bold disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                다음
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
