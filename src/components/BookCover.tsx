import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverProps {
  title: string;
  author: string;
  classNm?: string | null;
  coverUrl?: string | null;
  className?: string;
}

const COVER_PALETTES = [
  { bg: '#1D4D3B', text: '#FBF9F4', sub: '#CDE2D8' },
  { bg: '#2C4257', text: '#FBF9F4', sub: '#CBD8E4' },
  { bg: '#5C3D2E', text: '#FBF9F4', sub: '#E8D8CE' },
  { bg: '#4E4438', text: '#FBF9F4', sub: '#DFD8CE' },
  { bg: '#3B4F39', text: '#FBF9F4', sub: '#D2DFD0' },
];

function normalizeCoverUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://image.aladin.co.kr/')) {
    return trimmed.replace('http://', 'https://');
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function BookCover({
  title,
  author,
  classNm,
  coverUrl,
  className = '',
}: BookCoverProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [coverUrl]);

  const paletteIndex =
    title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
    COVER_PALETTES.length;
  const palette = COVER_PALETTES[paletteIndex];

  const safeCoverUrl = normalizeCoverUrl(coverUrl);
  const hasValidImage = Boolean(safeCoverUrl && !imgError);

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border ${className}`}
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: palette.bg,
      }}
    >
      {hasValidImage ? (
        <img
          src={safeCoverUrl ?? undefined}
          alt={`${title} 표지`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-between p-3.5 text-center"
          style={{
            backgroundColor: palette.bg,
            color: palette.text,
          }}
        >
          <div className="flex w-full items-center justify-center pt-2">
            <BookOpen
              className="h-10 w-10"
              style={{ color: palette.text }}
              aria-hidden="true"
            />
          </div>

          <div className="my-auto px-1 py-1">
            <p
              className="line-clamp-3 font-myeongjo font-bold leading-snug"
              style={{ fontSize: '18px', color: palette.text }}
            >
              {title}
            </p>
          </div>

          <div
            className="w-full border-t pt-2"
            style={{ borderColor: 'rgba(255,255,255,0.28)' }}
          >
            <p className="truncate text-[15px] font-semibold" style={{ color: palette.sub }}>
              {author}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
