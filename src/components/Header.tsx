import { useState } from 'react';
import { BookOpen, Contrast, Menu, Type, X } from 'lucide-react';
import { usePyeondok } from '../context/PyeondokContext.tsx';

export type AppRoute =
  | { page: 'home' }
  | {
      page: 'explore';
      q?: string;
      format?: string;
      category?: string;
      provider?: string;
      collection?: 'all' | 'three-formats' | 'library-digital' | 'popular';
      sort?: 'popular' | 'title';
    }
  | { page: 'popular' }
  | { page: 'preview' }
  | { page: 'library' }
  | { page: 'detail'; workId: number };

interface HeaderProps {
  currentPage: AppRoute['page'];
  onNavigate: (route: AppRoute) => void;
}

export function Header({ currentPage, onNavigate }: HeaderProps) {
  const { settings, cycleGlobalFontScale, toggleHighContrast } = usePyeondok();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { label: string; page: AppRoute['page']; route: AppRoute }[] = [
    { label: '홈', page: 'home', route: { page: 'home' } },
    { label: '도서 탐색', page: 'explore', route: { page: 'explore' } },
    { label: '인기 도서', page: 'popular', route: { page: 'popular' } },
    { label: '독서 환경 설정', page: 'preview', route: { page: 'preview' } },
    { label: '내 서재', page: 'library', route: { page: 'library' } },
  ];

  const fontScaleLabel =
    settings.globalFontScale === 'normal'
      ? '보통'
      : settings.globalFontScale === 'large'
      ? '크게'
      : '매우 크게';

  const handleNavClick = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b transition-colors"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: 편독 로고 */}
        <button
          type="button"
          onClick={() => handleNavClick({ page: 'home' })}
          className="flex min-h-[52px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2 py-1 text-left transition-opacity hover:opacity-85"
          aria-label="편독 홈으로 이동"
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-lg"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast-text)',
            }}
          >
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <span
            className="font-bold tracking-tight"
            style={{
              fontSize: '28px',
              lineHeight: 1.1,
              color: 'var(--text-primary)',
            }}
          >
            편독
          </span>
        </button>

        {/* Center: 5대 주요 메뉴 (Desktop) */}
        <nav aria-label="주 메뉴" className="hidden items-center gap-5 lg:flex">
          {navItems.map((item) => {
            const isActive =
              currentPage === item.page ||
              (currentPage === 'detail' && item.page === 'explore');
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNavClick(item.route)}
                aria-current={isActive ? 'page' : undefined}
                className="min-h-[48px] shrink-0 whitespace-nowrap border-b-3 px-1.5 py-2 font-bold transition-colors"
                style={{
                  fontSize: '19px',
                  borderColor: isActive ? 'var(--accent-primary)' : 'transparent',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: 글자 크기 조절 + 고대비 모드 */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={cycleGlobalFontScale}
            className="flex min-h-[52px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border-2 px-3.5 py-2 font-bold transition-colors"
            style={{
              fontSize: '18px',
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
            aria-label={`글자 크기 조절 (현재 ${fontScaleLabel})`}
          >
            <Type className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>글자: {fontScaleLabel}</span>
          </button>

          <button
            type="button"
            onClick={toggleHighContrast}
            aria-pressed={settings.highContrast}
            className="flex min-h-[52px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border-2 px-3.5 py-2 font-bold transition-colors"
            style={{
              fontSize: '18px',
              backgroundColor: settings.highContrast
                ? 'var(--accent-primary)'
                : 'var(--bg-card)',
              borderColor: settings.highContrast
                ? 'var(--accent-primary)'
                : 'var(--border-strong)',
              color: settings.highContrast
                ? 'var(--accent-contrast-text)'
                : 'var(--text-primary)',
            }}
          >
            <Contrast className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>고대비</span>
          </button>
        </div>

        {/* Mobile menu trigger */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            className="flex min-h-[52px] min-w-[52px] items-center justify-center gap-1.5 rounded-xl border-2 px-4 py-2 font-bold"
            style={{
              fontSize: '18px',
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {mobileMenuOpen ? (
              <>
                <X className="h-6 w-6" aria-hidden="true" />
                <span>닫기</span>
              </>
            ) : (
              <>
                <Menu className="h-6 w-6" aria-hidden="true" />
                <span>메뉴</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="border-t px-4 py-4 lg:hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <nav aria-label="모바일 메뉴" className="flex flex-col gap-2.5">
            {navItems.map((item) => {
              const isActive = currentPage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  className="flex min-h-[54px] w-full items-center justify-between rounded-xl px-4 py-3 text-left font-bold"
                  style={{
                    fontSize: '20px',
                    backgroundColor: isActive
                      ? 'var(--accent-primary)'
                      : 'var(--bg-card)',
                    color: isActive
                      ? 'var(--accent-contrast-text)'
                      : 'var(--text-primary)',
                  }}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className="mt-4 grid grid-cols-1 gap-2.5 border-t pt-4 sm:grid-cols-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <button
              type="button"
              onClick={cycleGlobalFontScale}
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 font-bold"
              style={{
                fontSize: '19px',
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Type className="h-5 w-5" aria-hidden="true" />
              <span>글자 크기: {fontScaleLabel}</span>
            </button>
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={settings.highContrast}
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 font-bold"
              style={{
                fontSize: '19px',
                backgroundColor: settings.highContrast
                  ? 'var(--accent-primary)'
                  : 'var(--bg-card)',
                borderColor: 'var(--border-strong)',
                color: settings.highContrast
                  ? 'var(--accent-contrast-text)'
                  : 'var(--text-primary)',
              }}
            >
              <Contrast className="h-5 w-5" aria-hidden="true" />
              <span>고대비 {settings.highContrast ? '켜짐' : '꺼짐'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
