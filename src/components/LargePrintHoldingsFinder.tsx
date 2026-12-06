import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  MapPin,
  Phone,
  Search,
} from 'lucide-react';
import type { EditionInfo, LibraryHoldingsResponse } from '../types/book.ts';
import { OFFICIAL_REGIONS } from '../constants/regions.ts';

interface LargePrintHoldingsFinderProps {
  workId: number;
  editions: EditionInfo[];
}

function formatVolumeLabel(
  label: string | null | undefined,
  index: number
): string {
  const trimmed = label?.trim();
  if (!trimmed) return `${index + 1}권`;
  if (/^\d+$/.test(trimmed)) return `${trimmed}권`;
  return trimmed;
}

export function LargePrintHoldingsFinder({
  workId,
  editions,
}: LargePrintHoldingsFinderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEditionId, setSelectedEditionId] = useState<number>(
    editions[0]?.editionId ?? 0
  );
  const [region, setRegion] = useState<string>('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<LibraryHoldingsResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    setIsOpen(false);
    setSelectedEditionId(editions[0]?.editionId ?? 0);
    setRegion('');
    setResult(null);
    setApiError(null);
    setSearching(false);
  }, [workId, editions]);

  const selectedEdition =
    editions.find((e) => e.editionId === selectedEditionId) ?? editions[0];
  const hasIsbn = Boolean(selectedEdition?.isbn13?.trim());

  const runSearch = async (targetPageNo: number) => {
    if (!selectedEdition || !hasIsbn || !region || searching) return;

    setSearching(true);
    setApiError(null);

    try {
      const params = new URLSearchParams({
        workId: String(workId),
        editionId: String(selectedEdition.editionId),
        region,
        pageNo: String(targetPageNo),
      });

      const res = await fetch(`/api/holdings?${params.toString()}`);
      const body = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          body?.error || '도서관 소장 정보를 조회하지 못했습니다.'
        );
      }

      setResult(body as LibraryHoldingsResponse);
    } catch (err) {
      setResult(null);
      setApiError(
        err instanceof Error
          ? err.message
          : '도서관 소장 조회 연결에 실패했습니다.'
      );
    } finally {
      setSearching(false);
    }
  };

  const totalPages = result
    ? Math.max(1, Math.ceil(result.numFound / result.pageSize))
    : 1;

  if (editions.length === 0) {
    return null;
  }

  return (
    <div
      className="mt-6 border-t pt-6"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl border-2 px-6 py-3 text-[1.02rem] font-bold transition-colors"
        style={{
          backgroundColor: isOpen ? 'var(--accent-soft)' : 'var(--accent-primary)',
          borderColor: 'var(--accent-primary)',
          color: isOpen
            ? 'var(--accent-soft-text)'
            : 'var(--accent-contrast-text)',
        }}
      >
        <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{isOpen ? '소장 도서관 찾기 닫기' : '소장 도서관 찾기'}</span>
      </button>

      {isOpen && (
        <div
          className="mt-5 rounded-2xl border-2 p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="space-y-5">
            {/* 분권 권차 선택 */}
            {editions.length > 1 && (
              <div>
                <p
                  className="text-[0.98rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  권차 선택
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {editions.map((ed, idx) => {
                    const active = ed.editionId === selectedEdition?.editionId;
                    return (
                      <button
                        key={ed.editionId}
                        type="button"
                        onClick={() => {
                          setSelectedEditionId(ed.editionId);
                          setResult(null);
                          setApiError(null);
                        }}
                        aria-pressed={active}
                        className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.98rem] font-bold"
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
                        {formatVolumeLabel(ed.volumeLabel, idx)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ISBN 미확인 안내 */}
            {!hasIsbn && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border-2 p-4 text-[0.98rem] font-bold"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--warning-text)',
                }}
              >
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>ISBN 정보 미확인</span>
              </div>
            )}

            {/* 지역 선택 + 검색 버튼 */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor={`holdings-region-${workId}`}
                  className="block text-[0.98rem] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  지역 선택
                </label>
                <select
                  id={`holdings-region-${workId}`}
                  value={region}
                  onChange={(e) => {
                    setRegion(e.target.value);
                    setResult(null);
                    setApiError(null);
                  }}
                  disabled={!hasIsbn || searching}
                  className="mt-2 min-h-[54px] w-full rounded-xl border-2 px-4 py-2.5 text-[1rem] font-medium disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="">지역을 선택하세요</option>
                  {OFFICIAL_REGIONS.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => runSearch(1)}
                disabled={!hasIsbn || !region || searching}
                className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-3 text-[1.02rem] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast-text)',
                }}
              >
                <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {searching ? '도서관 조회 중...' : '소장 도서관 검색'}
                </span>
              </button>
            </div>

            {/* API 연결 오류 */}
            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border-2 p-4 text-[0.98rem] font-bold"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--warning-text)',
                }}
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <span>{apiError}</span>
              </div>
            )}

            {/* 검색 결과 */}
            {result && (
              <div className="space-y-4 pt-2">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <p
                    className="text-[1.05rem] font-bold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    소장 도서관 {result.numFound.toLocaleString('ko-KR')}곳
                  </p>
                  <p
                    className="text-[0.92rem] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    현재 대출 가능 여부는 도서관에서 확인해주세요.
                  </p>
                </div>

                {result.libraries.length === 0 ? (
                  <div
                    className="rounded-xl border-2 p-6 text-center text-[1.05rem] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    선택한 지역에서 소장 도서관을 찾지 못했습니다.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {result.libraries.map((lib, idx) => (
                      <div
                        key={lib.libCode ?? `${lib.libName}-${idx}`}
                        className="flex flex-col justify-between gap-4 rounded-xl border-2 p-5 md:flex-row md:items-center"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <Building2
                              className="h-5 w-5 shrink-0"
                              style={{ color: 'var(--accent-primary)' }}
                              aria-hidden="true"
                            />
                            <p
                              className="text-[1.18rem] font-bold"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {lib.libName}
                            </p>
                          </div>

                          {lib.address && (
                            <p
                              className="text-[0.95rem]"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {lib.address}
                            </p>
                          )}

                          {lib.tel && (
                            <p
                              className="inline-flex items-center gap-1.5 text-[0.95rem] font-medium tabular-nums"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{lib.tel}</span>
                            </p>
                          )}
                        </div>

                        {lib.homepage && (
                          <div className="shrink-0">
                            <a
                              href={lib.homepage}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2.5 text-[0.98rem] font-bold transition-colors md:w-auto"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent-primary)',
                                color: 'var(--accent-soft-text)',
                              }}
                            >
                              <span>도서관 홈페이지 바로가기</span>
                              <ArrowUpRight
                                className="h-5 w-5 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={result.pageNo <= 1 || searching}
                      onClick={() => runSearch(result.pageNo - 1)}
                      className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.95rem] font-bold disabled:opacity-40"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      이전
                    </button>
                    <span
                      className="text-[0.98rem] font-bold tabular-nums"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {result.pageNo} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={result.pageNo >= totalPages || searching}
                      onClick={() => runSearch(result.pageNo + 1)}
                      className="min-h-[52px] rounded-xl border-2 px-5 py-2.5 text-[0.95rem] font-bold disabled:opacity-40"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      다음
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
