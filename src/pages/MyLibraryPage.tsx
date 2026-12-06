import { Bookmark, Clock, SlidersHorizontal, Trash2 } from 'lucide-react';
import { usePyeondok } from '../context/PyeondokContext.tsx';
import type { AppRoute } from '../components/Header.tsx';
import { BookCover } from '../components/BookCover.tsx';

interface MyLibraryPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function MyLibraryPage({ onNavigate }: MyLibraryPageProps) {
  const {
    savedWorks,
    removeSavedWork,
    recentWorks,
    clearRecentWorks,
    settings,
  } = usePyeondok();

  const bgLabel =
    settings.backgroundTheme === 'white'
      ? '흰색'
      : settings.backgroundTheme === 'ivory'
      ? '아이보리'
      : '검은색';

  return (
    <div className="mx-auto max-w-[1200px] space-y-12 px-4 py-10 sm:px-6">
      <header
        className="border-b pb-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <h1
          className="font-myeongjo text-[1.6rem] font-bold sm:text-[1.85rem]"
          style={{ color: 'var(--text-primary)' }}
        >
          내 서재
        </h1>
      </header>

      {/* 1. 관심 도서 */}
      <section aria-labelledby="saved-works-heading">
        <div
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <Bookmark
              className="h-6 w-6"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <h2
              id="saved-works-heading"
              className="text-[1.45rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              관심 도서 ({savedWorks.length}권)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'explore' })}
            className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            도서 찾기
          </button>
        </div>

        {savedWorks.length === 0 ? (
          <div
            className="mt-6 rounded-2xl border-2 p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p
              className="text-[1.15rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              담아둔 관심 도서가 없습니다.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {savedWorks.map((work) => (
              <div
                key={work.workId}
                className="flex items-center justify-between gap-4 rounded-2xl border-2 p-5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'detail', workId: work.workId })
                    }
                    className="w-[82px] shrink-0"
                    aria-label={`${work.title} 상세 보기`}
                  >
                    <BookCover
                      title={work.title}
                      author={work.author}
                      classNm={work.classNm}
                      coverUrl={work.coverUrl}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: 'detail', workId: work.workId })
                      }
                      className="line-clamp-2 text-left text-[1.15rem] font-bold underline-offset-4 hover:underline"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {work.title}
                    </button>
                    <p
                      className="mt-1 truncate text-[0.95rem]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {work.author}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'detail', workId: work.workId })
                    }
                    className="min-h-[52px] whitespace-nowrap rounded-xl px-4 py-2.5 text-[0.95rem] font-bold"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast-text)',
                    }}
                  >
                    매체 비교
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedWork(work.workId)}
                    className="inline-flex min-h-[52px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 px-4 py-2.5 text-[0.95rem] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                    <span>삭제</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. 최근 확인한 도서 */}
      <section aria-labelledby="recent-works-heading">
        <div
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <Clock
              className="h-6 w-6"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <h2
              id="recent-works-heading"
              className="text-[1.45rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              최근 확인한 도서 ({recentWorks.length}권)
            </h2>
          </div>

          {recentWorks.length > 0 && (
            <button
              type="button"
              onClick={clearRecentWorks}
              className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.95rem] font-bold"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              기록 비우기
            </button>
          )}
        </div>

        {recentWorks.length === 0 ? (
          <div
            className="mt-6 rounded-2xl border-2 p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p
              className="text-[1.15rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              최근 확인한 도서가 없습니다.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentWorks.map((work) => (
              <button
                key={work.workId}
                type="button"
                onClick={() =>
                  onNavigate({ page: 'detail', workId: work.workId })
                }
                className="flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-shadow hover:shadow-sm"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="w-[74px] shrink-0">
                  <BookCover
                    title={work.title}
                    author={work.author}
                    classNm={work.classNm}
                    coverUrl={work.coverUrl}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="line-clamp-2 text-[1.1rem] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {work.title}
                  </p>
                  <p
                    className="mt-1 truncate text-[0.95rem]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {work.author}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 3. 저장된 독서 환경 설정 */}
      <section aria-labelledby="saved-settings-heading">
        <div
          className="flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal
              className="h-6 w-6"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <h2
              id="saved-settings-heading"
              className="text-[1.45rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              내 독서 환경 설정
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'preview' })}
            className="min-h-[54px] rounded-xl px-6 py-2.5 text-[1rem] font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            설정 변경하기
          </button>
        </div>

        <dl
          className="mt-6 grid grid-cols-2 gap-5 rounded-2xl border-2 p-6 sm:grid-cols-3 lg:grid-cols-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              글자 크기
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {settings.fontSize}px
            </dd>
          </div>
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              글자 간격
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {settings.letterSpacing.toFixed(2)}em
            </dd>
          </div>
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              줄 간격
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {settings.lineHeight.toFixed(1)}배
            </dd>
          </div>
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              글꼴
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {settings.fontFamily === 'gothic' ? '고딕체' : '명조체'}
            </dd>
          </div>
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              배경색
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {bgLabel}
            </dd>
          </div>
          <div>
            <dt className="text-[0.9rem]" style={{ color: 'var(--text-muted)' }}>
              고대비
            </dt>
            <dd
              className="mt-1 text-[1.05rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {settings.highContrast ? '켜짐' : '꺼짐'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
