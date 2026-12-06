import { Bookmark, BookOpenText, Check, Headphones, Tablet } from 'lucide-react';
import type { FormatCode, WorkSummary } from '../types/book.ts';
import { usePyeondok } from '../context/PyeondokContext.tsx';
import { BookCover } from './BookCover.tsx';

interface BookCardProps {
  work: WorkSummary;
  onSelectWork: (workId: number) => void;
  rankNumber?: number;
}

const FORMAT_META: Record<
  FormatCode,
  { label: string; icon: typeof BookOpenText }
> = {
  LARGE_PRINT: { label: '큰글자책', icon: BookOpenText },
  EBOOK: { label: '전자책', icon: Tablet },
  AUDIOBOOK: { label: '오디오북', icon: Headphones },
};

export function BookCard({ work, onSelectWork, rankNumber }: BookCardProps) {
  const { isSavedWork, toggleSaveWork } = usePyeondok();
  const saved = isSavedWork(work.workId);

  const shortCategory = work.classNm
    ? work.classNm.split('>').pop()?.trim() || work.classNm
    : null;

  return (
    <article
      className="flex h-full flex-col justify-between rounded-2xl border-2 p-5 sm:p-6 transition-shadow hover:shadow-md"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div>
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
          <button
            type="button"
            onClick={() => onSelectWork(work.workId)}
            className="w-[120px] shrink-0 self-start text-left transition-transform hover:scale-[1.02] sm:w-[132px]"
            aria-label={`${work.title} 매체 비교하기`}
          >
            <BookCover
              title={work.title}
              author={work.author}
              classNm={shortCategory}
              coverUrl={work.coverUrl}
            />
          </button>

          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              {rankNumber !== undefined && (
                <p
                  className="mb-1 text-[0.95rem] font-bold tabular-nums"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  인기 {rankNumber}위
                </p>
              )}

              <h3>
                <button
                  type="button"
                  onClick={() => onSelectWork(work.workId)}
                  className="line-clamp-2 text-left text-[1.25rem] font-bold leading-snug underline-offset-4 hover:underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {work.title}
                </button>
              </h3>

              <p
                className="mt-1.5 text-[1rem] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {work.author}
              </p>
            </div>

            {/* 부차 정보: 주제분류 · 대출 횟수 */}
            {(shortCategory || work.largePrintLoanCount > 0) && (
              <p
                className="mt-3 text-[0.9rem] tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {shortCategory && <span>{shortCategory}</span>}
                {shortCategory && work.largePrintLoanCount > 0 && (
                  <span aria-hidden="true"> · </span>
                )}
                {work.largePrintLoanCount > 0 && (
                  <span>
                    대출 {work.largePrintLoanCount.toLocaleString('ko-KR')}회
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* 확인된 독서 매체만 표시 */}
        <div
          className="mt-5 border-t pt-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-wrap gap-x-5 gap-y-2.5">
            {(['LARGE_PRINT', 'EBOOK', 'AUDIOBOOK'] as FormatCode[])
              .filter((code) => work.availableFormats.includes(code))
              .map((code) => {
                const meta = FORMAT_META[code];
                const Icon = meta.icon;
                return (
                  <span
                    key={code}
                    className="inline-flex items-center gap-2 text-[0.95rem] font-bold"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                );
              })}
          </div>
        </div>
      </div>

      {/* 하단 큰 버튼 */}
      <div className="mt-5 flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onSelectWork(work.workId)}
          className="flex min-h-[54px] flex-1 items-center justify-center rounded-xl px-5 py-3 text-[1rem] font-bold transition-colors"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast-text)',
          }}
        >
          매체 비교하기
        </button>

        <button
          type="button"
          onClick={() => toggleSaveWork(work)}
          aria-pressed={saved}
          className="flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-[0.95rem] font-bold transition-colors"
          style={{
            backgroundColor: saved ? 'var(--accent-soft)' : 'var(--bg-surface)',
            borderColor: saved
              ? 'var(--accent-primary)'
              : 'var(--border-strong)',
            color: saved ? 'var(--accent-soft-text)' : 'var(--text-primary)',
          }}
        >
          {saved ? (
            <>
              <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>저장됨</span>
            </>
          ) : (
            <>
              <Bookmark className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>담기</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
