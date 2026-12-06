import type { AppRoute } from './Header.tsx';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer
      className="mt-16 border-t py-10"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
        <div>
          <p
            className="font-bold"
            style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}
          >
            편독
          </p>
          <p
            className="mt-1 text-[0.9rem]"
            style={{ color: 'var(--text-secondary)' }}
          >
            큰글자책·전자책·오디오북 통합 안내
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-[0.95rem] font-bold">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'explore' })}
            className="min-h-[44px] underline-offset-4 hover:underline"
            style={{ color: 'var(--text-primary)' }}
          >
            도서 탐색
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'popular' })}
            className="min-h-[44px] underline-offset-4 hover:underline"
            style={{ color: 'var(--text-primary)' }}
          >
            인기 도서
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'preview' })}
            className="min-h-[44px] underline-offset-4 hover:underline"
            style={{ color: 'var(--text-primary)' }}
          >
            독서 환경 설정
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'library' })}
            className="min-h-[44px] underline-offset-4 hover:underline"
            style={{ color: 'var(--text-primary)' }}
          >
            내 서재
          </button>
        </div>
      </div>
    </footer>
  );
}
