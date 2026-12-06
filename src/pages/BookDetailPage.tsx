import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Headphones,
  Info,
  Tablet,
} from 'lucide-react';
import type {
  EditionInfo,
  FormatCode,
  ReadingRoute,
  WorkDetail,
} from '../types/book.ts';
import type { AppRoute } from '../components/Header.tsx';
import { usePyeondok } from '../context/PyeondokContext.tsx';
import { BookCover } from '../components/BookCover.tsx';
import { LargePrintHoldingsFinder } from '../components/LargePrintHoldingsFinder.tsx';

interface BookDetailPageProps {
  workId: number;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

const FORMAT_INFO: Record<
  FormatCode,
  { name: string; icon: typeof BookOpenText }
> = {
  LARGE_PRINT: { name: '큰글자책', icon: BookOpenText },
  EBOOK: { name: '전자책', icon: Tablet },
  AUDIOBOOK: { name: '오디오북', icon: Headphones },
};

function getSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatVolumeLabel(label: string | null | undefined): string | null {
  if (!label) return null;
  const trimmed = label.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    return `${trimmed}권`;
  }
  return trimmed;
}

interface RoutePresentation {
  kind: 'free' | 'paid' | 'info';
  categoryText: string;
  requirementText: string | null;
  buttonText: string;
  detailText: string;
}

function getRoutePresentation(route: ReadingRoute): RoutePresentation {
  const accessLower = (route.accessType ?? '').toLowerCase();
  const providerLower = (route.providerName ?? '').toLowerCase();
  const urlLower = (route.sourceUrl ?? '').toLowerCase();

  if (route.priorityNo === 1) {
    return {
      kind: 'free',
      categoryText: '무료 대출',
      requirementText: '도서관 회원 필요',
      buttonText: '도서관 대출 안내',
      detailText:
        '도서관 회원 가입 및 거주·재직 지역 제한이 있을 수 있습니다. 현재 대출 가능 여부는 연결된 도서관에서 직접 확인해주세요.',
    };
  }

  if (route.priorityNo === 2) {
    const isSubscriptionPlatform =
      providerLower.includes('밀리') ||
      providerLower.includes('윌라') ||
      (accessLower.includes('구독') && !accessLower.includes('구매'));

    if (isSubscriptionPlatform) {
      return {
        kind: 'paid',
        categoryText: '유료 구독',
        requirementText: '구독 이용권 필요',
        buttonText: '구독 서비스 보기',
        detailText: route.routeLabel || '월정액 구독 서비스에서 이용할 수 있습니다.',
      };
    }

    const isPurchaseOnly =
      accessLower.includes('구매') && !accessLower.includes('구독');
    const isProductPage =
      urlLower.includes('/product/goods') ||
      urlLower.includes('/books/') ||
      urlLower.includes('yes24.com') ||
      urlLower.includes('ridibooks.com') ||
      urlLower.includes('kyobobook.co.kr');

    const categoryText = isPurchaseOnly ? '유료 구매' : '유료 이용 안내';

    let buttonText = '유료 이용 안내';
    if (isPurchaseOnly || isProductPage) {
      if (route.formatCode === 'AUDIOBOOK') {
        buttonText = '오디오북 구매하기';
      } else if (route.formatCode === 'EBOOK') {
        buttonText = '전자책 구매하기';
      } else {
        buttonText = '도서 정보 보기';
      }
    }

    return {
      kind: 'paid',
      categoryText,
      requirementText: isPurchaseOnly ? '개별 구매' : '구매 또는 구독 확인 필요',
      buttonText,
      detailText:
        route.routeLabel ||
        '구매 또는 구독 이용 조건은 연결된 플랫폼에서 확인할 수 있습니다.',
    };
  }

  return {
    kind: 'info',
    categoryText: '도서 정보',
    requirementText: '소장 도서관·서지 확인',
    buttonText: '도서 정보 보기',
    detailText:
      route.routeLabel ||
      '전국 공공도서관 소장 현황 및 서지 정보를 확인할 수 있습니다.',
  };
}

export function BookDetailPage({
  workId,
  onBack,
  onNavigate,
}: BookDetailPageProps) {
  const { isSavedWork, toggleSaveWork, recordRecentWork } = usePyeondok();
  const [work, setWork] = useState<WorkDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRoutes, setExpandedRoutes] = useState<Record<number, boolean>>(
    {}
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setExpandedRoutes({});

    fetch(`/api/works/${workId}`)
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error || '도서 정보를 불러오지 못했습니다.');
        }
        return res.json();
      })
      .then((data: { work: WorkDetail }) => {
        if (!cancelled) {
          setWork(data.work);
          recordRecentWork({
            workId: data.work.workId,
            title: data.work.title,
            author: data.work.author,
            classNo: data.work.classNo,
            classNm: data.work.classNm,
            coverUrl: data.work.coverUrl,
            largePrintLoanCount: data.work.largePrintLoanCount,
            bestLoanRank: data.work.bestLoanRank,
            availableFormats: data.work.availableFormats,
            providers: data.work.providers,
            hasLibraryEbookOrAudio: data.work.hasLibraryEbookOrAudio,
            largePrintVolumeCount: data.work.largePrintVolumeCount,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : '도서 정보를 불러오는 중 오류가 발생했습니다.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workId]);

  const toggleRouteDetails = (linkId: number) => {
    setExpandedRoutes((prev) => ({
      ...prev,
      [linkId]: !prev[linkId],
    }));
  };

  const scrollToFormat = (code: FormatCode) => {
    const el = document.getElementById(`format-section-${code}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div
          className="h-80 animate-pulse rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        />
      </div>
    );
  }

  if (error || !work) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border-2 p-8 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <p
            className="text-[1.2rem] font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {error || '도서 정보를 찾을 수 없습니다.'}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 min-h-[54px] rounded-xl px-7 py-3 text-[1rem] font-bold"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            돌아가기
          </button>
        </div>
      </div>
    );
  }

  const saved = isSavedWork(work.workId);
  const allFormats: FormatCode[] = ['LARGE_PRINT', 'EBOOK', 'AUDIOBOOK'];
  const shortCategory = work.classNm
    ? work.classNm.split('>').pop()?.trim() || work.classNm
    : null;

  const hasRoutesForFormat = (code: FormatCode): boolean => {
    return work.editionsByFormat[code].some((ed) => ed.routes.length > 0);
  };

  const renderRouteCard = (route: ReadingRoute) => {
    const pres = getRoutePresentation(route);
    const safeHref = getSafeExternalUrl(route.sourceUrl);
    const isExpanded = Boolean(expandedRoutes[route.linkId]);

    const cardBg =
      pres.kind === 'free'
        ? 'var(--accent-soft)'
        : pres.kind === 'paid'
        ? 'var(--paid-bg)'
        : 'var(--bg-surface)';

    const cardBorder =
      pres.kind === 'free'
        ? 'var(--accent-primary)'
        : pres.kind === 'paid'
        ? 'var(--paid-border)'
        : 'var(--border-hairline)';

    const tagBg =
      pres.kind === 'free'
        ? 'var(--accent-primary)'
        : pres.kind === 'paid'
        ? 'var(--bg-card)'
        : 'var(--bg-card)';

    const tagText =
      pres.kind === 'free'
        ? 'var(--accent-contrast-text)'
        : 'var(--text-primary)';

    return (
      <div
        key={route.linkId}
        className="rounded-2xl border-2 p-5 sm:p-6"
        style={{
          backgroundColor: cardBg,
          borderColor: cardBorder,
        }}
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            {/* 무료 / 유료 / 도서 정보 명시 라벨 */}
            <span
              className="inline-block rounded-lg border px-3 py-1 text-[0.9rem] font-bold"
              style={{
                backgroundColor: tagBg,
                borderColor:
                  pres.kind === 'free'
                    ? 'var(--accent-primary)'
                    : 'var(--border-strong)',
                color: tagText,
              }}
            >
              {pres.categoryText}
            </span>

            <p
              className="mt-3 text-[1.25rem] font-bold leading-snug"
              style={{ color: 'var(--text-primary)' }}
            >
              {route.providerName}
            </p>

            {pres.requirementText && (
              <p
                className="mt-1 text-[0.95rem] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {pres.requirementText}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 px-6 py-3 text-[1.02rem] font-bold transition-colors sm:w-auto"
                style={{
                  backgroundColor:
                    pres.kind === 'free'
                      ? 'var(--accent-primary)'
                      : 'var(--bg-card)',
                  borderColor:
                    pres.kind === 'free'
                      ? 'var(--accent-primary)'
                      : 'var(--border-strong)',
                  color:
                    pres.kind === 'free'
                      ? 'var(--accent-contrast-text)'
                      : 'var(--text-primary)',
                }}
              >
                <span>{pres.buttonText}</span>
                <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <div
                className="min-h-[52px] rounded-xl border px-4 py-3 text-[0.92rem] font-bold"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                연결 주소 없음
              </div>
            )}

            <button
              type="button"
              onClick={() => toggleRouteDetails(route.linkId)}
              aria-expanded={isExpanded}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.9rem] font-bold underline-offset-4 hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              <span>이용 조건 자세히 보기</span>
              {isExpanded ? (
                <ChevronUp className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div
            className="mt-4 space-y-1.5 border-t pt-4 text-[0.92rem]"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <p>{pres.detailText}</p>
            {route.checkedOn && (
              <p className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                정보 확인일: {route.checkedOn}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderEditionGroup = (edition: EditionInfo, showVolumeHeader: boolean) => {
    const sortedRoutes = [...edition.routes].sort(
      (a, b) => a.priorityNo - b.priorityNo || a.linkId - b.linkId
    );
    const volumeText = formatVolumeLabel(edition.volumeLabel);

    return (
      <div key={edition.editionId} className="space-y-4">
        {(showVolumeHeader || volumeText || edition.isbn13) && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b pb-2.5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex flex-wrap items-center gap-3">
              {volumeText && (
                <span
                  className="text-[1.1rem] font-bold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {volumeText}
                </span>
              )}
              {edition.isbn13 && (
                <span
                  className="text-[0.9rem] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  ISBN {edition.isbn13}
                </span>
              )}
            </div>
            {edition.loanCount !== null && edition.loanCount > 0 && (
              <span
                className="text-[0.9rem] font-medium tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                대출 {edition.loanCount.toLocaleString('ko-KR')}회
              </span>
            )}
          </div>
        )}

        {sortedRoutes.length > 0 ? (
          <div className="space-y-4">{sortedRoutes.map(renderRouteCard)}</div>
        ) : (
          <p
            className="rounded-xl border p-5 text-[0.95rem] font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            확인된 이용처가 없습니다.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border-2 px-5 py-2.5 text-[1rem] font-bold"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        <span>목록으로</span>
      </button>

      {/* 도서 기본 정보 */}
      <section
        aria-label="도서 기본 정보"
        className="mt-6 rounded-2xl border-2 p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
          <div className="w-[180px] shrink-0 sm:w-[210px]">
            <BookCover
              title={work.title}
              author={work.author}
              classNm={shortCategory}
              coverUrl={work.coverUrl}
            />
          </div>

          <div className="min-w-0 flex-1">
            {shortCategory && (
              <p
                className="text-[0.95rem] font-bold"
                style={{ color: 'var(--accent-primary)' }}
              >
                {shortCategory}
              </p>
            )}

            <h1
              className="mt-2 font-myeongjo text-[1.65rem] font-bold leading-snug sm:text-[2.1rem]"
              style={{ color: 'var(--text-primary)' }}
            >
              {work.title}
            </h1>

            <p
              className="mt-2 text-[1.15rem] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              {work.author}
            </p>

            {work.largePrintLoanCount > 0 && (
              <p
                className="mt-3 text-[0.95rem] font-medium tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                큰글자책 대출 {work.largePrintLoanCount.toLocaleString('ko-KR')}회
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => toggleSaveWork(work)}
                aria-pressed={saved}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border-2 px-6 py-3 text-[1rem] font-bold transition-colors"
                style={{
                  backgroundColor: saved
                    ? 'var(--accent-primary)'
                    : 'var(--bg-surface)',
                  borderColor: saved
                    ? 'var(--accent-primary)'
                    : 'var(--border-strong)',
                  color: saved
                    ? 'var(--accent-contrast-text)'
                    : 'var(--text-primary)',
                }}
              >
                {saved ? (
                  <>
                    <Check className="h-5 w-5" aria-hidden="true" />
                    <span>내 서재에 저장됨</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-5 w-5" aria-hidden="true" />
                    <span>관심 도서 담기</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'preview' })}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border-2 px-5 py-3 text-[1rem] font-bold"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>글자 크기 미리보기</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 매체 빠른 이동 */}
      <section aria-labelledby="compare-heading" className="mt-10">
        <h2
          id="compare-heading"
          className="text-[1.5rem] font-bold"
          style={{ color: 'var(--text-primary)' }}
        >
          독서 매체별 이용처 비교
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {allFormats.map((code) => {
            const info = FORMAT_INFO[code];
            const Icon = info.icon;
            const editions = work.editionsByFormat[code];
            const routeCount = editions.reduce(
              (sum, ed) => sum + ed.routes.length,
              0
            );
            const available = routeCount > 0;

            return (
              <button
                key={code}
                type="button"
                onClick={() => scrollToFormat(code)}
                className="flex min-h-[96px] items-center justify-between gap-4 rounded-2xl border-2 p-5 text-left transition-shadow hover:shadow-sm"
                style={{
                  backgroundColor: available
                    ? 'var(--bg-card)'
                    : 'var(--bg-surface)',
                  borderColor: available
                    ? 'var(--accent-primary)'
                    : 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: available
                        ? 'var(--accent-soft)'
                        : 'var(--bg-card)',
                      color: available
                        ? 'var(--accent-soft-text)'
                        : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span
                    className="text-[1.2rem] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {info.name}
                  </span>
                </div>

                <span
                  className="shrink-0 text-[0.98rem] font-bold tabular-nums"
                  style={{
                    color: available
                      ? 'var(--accent-primary)'
                      : 'var(--text-muted)',
                  }}
                >
                  {available ? `${routeCount}곳` : '없음'}
                </span>
              </button>
            );
          })}
        </div>

        {/* 큰글자책 / 전자책 / 오디오북 독립 섹션 */}
        <div className="mt-8 space-y-8">
          {allFormats.map((code) => {
            const info = FORMAT_INFO[code];
            const Icon = info.icon;
            const editions = work.editionsByFormat[code];
            const hasAnyRoutes = hasRoutesForFormat(code);
            const otherAvailableFormats = allFormats.filter(
              (other) => other !== code && hasRoutesForFormat(other)
            );

            return (
              <section
                key={code}
                id={`format-section-${code}`}
                aria-labelledby={`format-title-${code}`}
                className="scroll-mt-24 rounded-2xl border-2 p-6 sm:p-8"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-4 border-b pb-5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: hasAnyRoutes
                          ? 'var(--accent-soft)'
                          : 'var(--bg-surface)',
                        color: hasAnyRoutes
                          ? 'var(--accent-soft-text)'
                          : 'var(--text-muted)',
                      }}
                    >
                      <Icon className="h-8 w-8" aria-hidden="true" />
                    </span>
                    <h3
                      id={`format-title-${code}`}
                      className="text-[1.5rem] font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {info.name}
                    </h3>
                  </div>

                  {code === 'LARGE_PRINT' && editions.length > 1 && (
                    <span
                      className="rounded-xl border px-4 py-2 text-[0.95rem] font-bold tabular-nums"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--accent-soft-text)',
                      }}
                    >
                      총 {editions.length}권 분권
                    </span>
                  )}
                </div>

                <div className="mt-6">
                  {hasAnyRoutes ? (
                    <div className="space-y-6">
                      {editions.map((ed) =>
                        renderEditionGroup(ed, editions.length > 1)
                      )}
                    </div>
                  ) : (
                    <div
                      className="rounded-2xl border p-6"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <Info
                          className="mt-1 h-6 w-6 shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                          aria-hidden="true"
                        />
                        <div>
                          <p
                            className="text-[1.1rem] font-bold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            현재 확인된 이용처가 없습니다.
                          </p>
                          {otherAvailableFormats.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-3">
                              {otherAvailableFormats.map((otherCode) => (
                                <button
                                  key={otherCode}
                                  type="button"
                                  onClick={() => scrollToFormat(otherCode)}
                                  className="min-h-[52px] rounded-xl px-5 py-2.5 text-[1rem] font-bold"
                                  style={{
                                    backgroundColor: 'var(--accent-primary)',
                                    color: 'var(--accent-contrast-text)',
                                  }}
                                >
                                  {FORMAT_INFO[otherCode].name} 보기
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {code === 'LARGE_PRINT' && (
                    <LargePrintHoldingsFinder
                      workId={work.workId}
                      editions={editions}
                    />
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
