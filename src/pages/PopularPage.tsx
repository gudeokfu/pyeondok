import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { WorksQueryResponse } from '../types/book.ts';
import type { AppRoute } from '../components/Header.tsx';
import { BookCard } from '../components/BookCard.tsx';

interface PopularPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function PopularPage({ onNavigate }: PopularPageProps) {
  const [data, setData] = useState<WorksQueryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPopular = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/works?sort=popular&page=${page}&pageSize=10`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(
          errBody?.error || '인기 도서 목록을 불러오지 못했습니다.'
        );
      }
      const json: WorksQueryResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '인기 도서 목록을 불러오는 중 오류가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadPopular();
  }, [loadPopular]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b pb-6"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <h1
          className="font-myeongjo text-[1.6rem] font-bold sm:text-[1.85rem]"
          style={{ color: 'var(--text-primary)' }}
        >
          인기 도서
        </h1>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'explore' })}
          className="inline-flex min-h-[52px] items-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <span>조건 검색</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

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
            onClick={loadPopular}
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
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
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
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {(data?.works ?? []).map((work, index) => (
              <BookCard
                key={work.workId}
                work={work}
                rankNumber={(page - 1) * 10 + index + 1}
                onSelectWork={(workId) =>
                  onNavigate({ page: 'detail', workId })
                }
              />
            ))}
          </div>

          {data && data.totalPages > 1 && (
            <nav
              aria-label="인기 도서 페이지 이동"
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
              {Array.from({ length: data.totalPages }, (_, i) => i + 1)
                .filter(
                  (num) =>
                    num === 1 ||
                    num === data.totalPages ||
                    Math.abs(num - page) <= 2
                )
                .map((num, idx, arr) => {
                  const active = num === page;
                  const prevNum = arr[idx - 1];
                  const showEllipsis = prevNum && num - prevNum > 1;
                  return (
                    <React.Fragment key={num}>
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
                        onClick={() => setPage(num)}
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
                        {num}
                      </button>
                    </React.Fragment>
                  );
                })}
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.totalPages, p + 1))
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
