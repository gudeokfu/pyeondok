import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  Headphones,
  RotateCcw,
  Search,
  Tablet,
} from 'lucide-react';
import type { CatalogStats, WorkSummary } from '../types/book.ts';
import type { AppRoute } from '../components/Header.tsx';
import { BookCard } from '../components/BookCard.tsx';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [searchText, setSearchText] = useState('');
  const [meta, setMeta] = useState<CatalogStats | null>(null);
  const [popularWorks, setPopularWorks] = useState<WorkSummary[]>([]);
  const [threeFormatWorks, setThreeFormatWorks] = useState<WorkSummary[]>([]);
  const [libraryDigitalWorks, setLibraryDigitalWorks] = useState<WorkSummary[]>(
    []
  );
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [metaRes, popRes, threeRes, libRes] = await Promise.all([
        fetch('/api/meta'),
        fetch('/api/works?sort=popular&pageSize=4'),
        fetch('/api/works?collection=three-formats&sort=popular&pageSize=4'),
        fetch('/api/works?collection=library-digital&sort=popular&pageSize=4'),
      ]);

      if (!metaRes.ok || !popRes.ok || !threeRes.ok || !libRes.ok) {
        const errBody = await metaRes.json().catch(() => null);
        throw new Error(
          errBody?.error ||
            '도서 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.'
        );
      }

      const [metaJson, popJson, threeJson, libJson] = await Promise.all([
        metaRes.json(),
        popRes.json(),
        threeRes.json(),
        libRes.json(),
      ]);

      setMeta(metaJson);
      setPopularWorks(popJson.works ?? []);
      setThreeFormatWorks(threeJson.works ?? []);
      setLibraryDigitalWorks(libJson.works ?? []);
    } catch (err) {
      setMeta(null);
      setPopularWorks([]);
      setThreeFormatWorks([]);
      setLibraryDigitalWorks([]);
      setError(
        err instanceof Error
          ? err.message
          : '도서 정보를 불러오지 못했습니다.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'explore', q: searchText.trim() });
  };

  const formatCards = [
    {
      code: 'LARGE_PRINT',
      title: '큰글자책',
      shortLine: '큰 글씨로 편하게 읽는 책',
      count: meta?.largePrintWorks,
      icon: BookOpenText,
    },
    {
      code: 'EBOOK',
      title: '전자책',
      shortLine: '글자 크기를 조절하는 책',
      count: meta?.ebookWorks,
      icon: Tablet,
    },
    {
      code: 'AUDIOBOOK',
      title: '오디오북',
      shortLine: '눈을 쉬며 귀로 듣는 책',
      count: meta?.audiobookWorks,
      icon: Headphones,
    },
  ];

  const categories = meta?.categories ?? [];
  const visibleCategories = showAllCategories
    ? categories
    : categories.slice(0, 8);

  return (
    <div>
      {/* Hero & Search Section */}
      <section
        className="border-b py-12 sm:py-16"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="mx-auto max-w-[860px] text-center">
            <h1
              className="font-myeongjo font-bold tracking-tight"
              style={{
                fontSize: 'clamp(1.65rem, 3.6vw, 2.25rem)',
                lineHeight: 1.32,
                color: 'var(--text-primary)',
                textWrap: 'balance',
              }}
            >
              읽고 싶은 책, 나에게 편한 방식으로
            </h1>

            {/* 핵심 도서 검색창 */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-8 flex flex-col gap-3 rounded-2xl border-2 p-3 sm:flex-row sm:p-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--accent-primary)',
              }}
              role="search"
              aria-label="도서명 및 저자 검색"
            >
              <label htmlFor="home-book-search" className="sr-only">
                도서명 또는 저자 입력
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 h-6 w-6 -translate-y-1/2"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <input
                  id="home-book-search"
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="책 제목이나 작가 이름을 입력하세요"
                  className="min-h-[60px] w-full rounded-xl border pr-4 pl-13 text-[1.05rem] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <button
                type="submit"
                className="min-h-[60px] shrink-0 whitespace-nowrap rounded-xl px-8 py-3 text-[1.1rem] font-bold transition-colors"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast-text)',
                }}
              >
                도서 검색
              </button>
            </form>
          </div>

          {/* 세 가지 독서 매체 선택 카드 */}
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {formatCards.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'explore', format: item.code })
                  }
                  className="group flex min-h-[172px] w-full flex-col justify-between rounded-2xl border-2 p-6 text-left transition-shadow hover:shadow-md"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      <Icon className="h-9 w-9" aria-hidden="true" />
                    </span>

                    {typeof item.count === 'number' && (
                      <span
                        className="text-[1.35rem] font-bold tabular-nums"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {item.count.toLocaleString('ko-KR')}작품
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <h2
                        className="text-[1.45rem] font-bold leading-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {item.title}
                      </h2>
                      <p
                        className="mt-1.5 text-[0.95rem] font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.shortLine}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1"
                      style={{ color: 'var(--accent-primary)' }}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="mx-auto max-w-[1200px] space-y-16 px-4 py-12 sm:px-6 sm:py-14">
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border-2 p-6 sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--warning-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--warning-text)',
            }}
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-1 h-7 w-7 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-[1.15rem] font-bold">도서 정보를 불러올 수 없습니다</p>
                <p className="mt-1 text-[0.98rem]">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadHomeData}
              className="inline-flex min-h-[54px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-[1rem] font-bold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast-text)',
              }}
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>다시 시도</span>
            </button>
          </div>
        ) : (
          <>
            {/* 1. 인기대출도서 */}
            <section aria-labelledby="section-popular">
              <div
                className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h2
                  id="section-popular"
                  className="text-[1.5rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  인기대출도서
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'popular' })}
                  className="inline-flex min-h-[52px] items-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>전체 보기</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {loading ? (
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
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {popularWorks.map((work, index) => (
                    <BookCard
                      key={work.workId}
                      work={work}
                      rankNumber={index + 1}
                      onSelectWork={(workId) =>
                        onNavigate({ page: 'detail', workId })
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 2. 세 가지 독서 매체가 모두 등록된 도서 */}
            <section aria-labelledby="section-three-formats">
              <div
                className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h2
                  id="section-three-formats"
                  className="text-[1.5rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  세 가지 매체 모두 있는 도서
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'explore', collection: 'three-formats' })
                  }
                  className="inline-flex min-h-[52px] items-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>전체 보기</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {threeFormatWorks.map((work) => (
                  <BookCard
                    key={work.workId}
                    work={work}
                    onSelectWork={(workId) =>
                      onNavigate({ page: 'detail', workId })
                    }
                  />
                ))}
              </div>
            </section>

            {/* 3. 도서관에서 대출할 수 있는 전자책 및 오디오북 */}
            <section aria-labelledby="section-library-digital">
              <div
                className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h2
                  id="section-library-digital"
                  className="text-[1.5rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  도서관 전자책·오디오북 안내
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'explore', collection: 'library-digital' })
                  }
                  className="inline-flex min-h-[52px] items-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>전체 보기</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                {libraryDigitalWorks.map((work) => (
                  <BookCard
                    key={work.workId}
                    work={work}
                    onSelectWork={(workId) =>
                      onNavigate({ page: 'detail', workId })
                    }
                  />
                ))}
              </div>
            </section>

            {/* 4. 주제별 도서 탐색 */}
            <section aria-labelledby="section-categories">
              <div
                className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h2
                  id="section-categories"
                  className="text-[1.5rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  주제별 도서 탐색
                </h2>

                {categories.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCategories((v) => !v)}
                    className="min-h-[52px] whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {showAllCategories
                      ? '간략히 보기'
                      : `주제 전체 (${categories.length}개)`}
                  </button>
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'explore', category: cat.name })
                    }
                    className="flex min-h-[82px] items-center justify-between gap-3 rounded-2xl border-2 px-5 py-4 text-left transition-shadow hover:shadow-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <span
                      className="line-clamp-2 font-bold leading-snug"
                      style={{
                        fontSize: '1rem',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {cat.name.split('>').pop()?.trim() || cat.name}
                    </span>
                    <span
                      className="shrink-0 text-[0.95rem] font-bold tabular-nums"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      {cat.count}권
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
