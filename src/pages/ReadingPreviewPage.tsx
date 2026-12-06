import {
  AlignJustify,
  Contrast,
  Minus,
  Moon,
  MoveHorizontal,
  Plus,
  RotateCcw,
  Save,
  Sun,
  Type,
} from 'lucide-react';
import { usePyeondok } from '../context/PyeondokContext.tsx';

const SAMPLE_PARAGRAPH_1 =
  '오래 좋아하던 책 한 권을 다시 펼쳤을 때, 글자가 작게 느껴진다면 나에게 맞는 독서 방식을 고를 때입니다.';
const SAMPLE_PARAGRAPH_2 =
  '글자 크기를 키우고 줄 사이를 넉넉히 띄워 두면 눈이 한결 편안해집니다. 밝은 바탕이나 어두운 바탕을 고르며 편한 속도로 읽어보세요.';

export function ReadingPreviewPage() {
  const {
    settings,
    updateSettings,
    saveSettingsExplicit,
    resetSettings,
  } = usePyeondok();

  const previewColors = {
    white: {
      bg: '#FFFFFF',
      text: '#141413',
      border: '#C9C4B8',
      label: '흰색 바탕',
    },
    ivory: {
      bg: '#FBF7EE',
      text: '#1E1C18',
      border: '#D6CEBE',
      label: '아이보리 바탕',
    },
    black: {
      bg: '#141413',
      text: '#F7F5EE',
      border: '#4A4740',
      label: '검은색 바탕',
    },
  }[settings.backgroundTheme];

  const effectiveBg = settings.highContrast ? '#090908' : previewColors.bg;
  const effectiveText = settings.highContrast ? '#FFFFFF' : previewColors.text;
  const effectiveBorder = settings.highContrast
    ? '#FACC15'
    : previewColors.border;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <header
        className="border-b pb-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <h1
          className="font-myeongjo text-[1.6rem] font-bold sm:text-[1.85rem]"
          style={{ color: 'var(--text-primary)' }}
        >
          독서 환경 설정
        </h1>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* 미리보기 영역 (모바일에서 먼저 보이도록 order-first, 데스크톱에서 우측 강조) */}
        <section
          aria-label="글자 미리보기"
          className="order-first flex flex-col justify-between rounded-2xl border-2 p-7 sm:p-10 lg:order-2 lg:col-span-7"
          style={{
            backgroundColor: effectiveBg,
            color: effectiveText,
            borderColor: effectiveBorder,
          }}
        >
          <div>
            <p
              className="border-b pb-3 text-[0.95rem] font-bold"
              style={{
                borderColor: effectiveBorder,
              }}
            >
              미리보기 · {settings.fontFamily === 'gothic' ? '고딕체' : '명조체'} ·{' '}
              {settings.fontSize}px ·{' '}
              {settings.highContrast ? '고대비' : previewColors.label}
            </p>

            <div
              className={`mt-6 space-y-6 ${
                settings.fontFamily === 'myeongjo'
                  ? 'font-myeongjo'
                  : 'font-gothic'
              }`}
              style={{
                fontSize: `${settings.fontSize}px`,
                letterSpacing: `${settings.letterSpacing}em`,
                lineHeight: settings.lineHeight,
              }}
            >
              <p>{SAMPLE_PARAGRAPH_1}</p>
              <p>{SAMPLE_PARAGRAPH_2}</p>
            </div>
          </div>
        </section>

        {/* 조작 패널 */}
        <section
          aria-label="설정 조절"
          className="order-2 space-y-6 rounded-2xl border-2 p-6 lg:order-1 lg:col-span-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {/* 글자 크기 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-2 text-[1rem] font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                <Type className="h-5 w-5" aria-hidden="true" />
                <span>글자 크기</span>
              </span>
              <span
                className="text-[1.05rem] font-bold tabular-nums"
                style={{ color: 'var(--accent-primary)' }}
              >
                {settings.fontSize}px
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="글자 크기 줄이기"
                onClick={() =>
                  updateSettings({
                    fontSize: Math.max(16, settings.fontSize - 2),
                  })
                }
                className="flex min-h-[52px] min-w-[64px] items-center justify-center gap-1 rounded-xl border-2 px-3 py-2 text-[0.95rem] font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
                <span>작게</span>
              </button>
              <input
                aria-label="글자 크기 조절"
                type="range"
                min={16}
                max={32}
                step={1}
                value={settings.fontSize}
                onChange={(e) =>
                  updateSettings({ fontSize: Number(e.target.value) })
                }
                className="h-3 flex-1 cursor-pointer accent-[var(--accent-primary)]"
              />
              <button
                type="button"
                aria-label="글자 크기 키우기"
                onClick={() =>
                  updateSettings({
                    fontSize: Math.min(32, settings.fontSize + 2),
                  })
                }
                className="flex min-h-[52px] min-w-[64px] items-center justify-center gap-1 rounded-xl border-2 px-3 py-2 text-[0.95rem] font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                <span>크게</span>
              </button>
            </div>
          </div>

          {/* 글자 간격 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-2 text-[1rem] font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                <MoveHorizontal className="h-5 w-5" aria-hidden="true" />
                <span>글자 간격</span>
              </span>
              <span
                className="text-[1rem] font-bold tabular-nums"
                style={{ color: 'var(--accent-primary)' }}
              >
                {settings.letterSpacing.toFixed(2)}em
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="글자 간격 좁히기"
                onClick={() =>
                  updateSettings({
                    letterSpacing: Math.max(
                      -0.02,
                      Number((settings.letterSpacing - 0.02).toFixed(2))
                    ),
                  })
                }
                className="flex min-h-[52px] min-w-[56px] items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
              </button>
              <input
                aria-label="글자 간격 조절"
                type="range"
                min={-0.02}
                max={0.12}
                step={0.01}
                value={settings.letterSpacing}
                onChange={(e) =>
                  updateSettings({ letterSpacing: Number(e.target.value) })
                }
                className="h-3 flex-1 cursor-pointer accent-[var(--accent-primary)]"
              />
              <button
                type="button"
                aria-label="글자 간격 넓히기"
                onClick={() =>
                  updateSettings({
                    letterSpacing: Math.min(
                      0.12,
                      Number((settings.letterSpacing + 0.02).toFixed(2))
                    ),
                  })
                }
                className="flex min-h-[52px] min-w-[56px] items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 줄 간격 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-2 text-[1rem] font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                <AlignJustify className="h-5 w-5" aria-hidden="true" />
                <span>줄 간격</span>
              </span>
              <span
                className="text-[1rem] font-bold tabular-nums"
                style={{ color: 'var(--accent-primary)' }}
              >
                {settings.lineHeight.toFixed(1)}배
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                aria-label="줄 간격 좁히기"
                onClick={() =>
                  updateSettings({
                    lineHeight: Math.max(
                      1.4,
                      Number((settings.lineHeight - 0.1).toFixed(1))
                    ),
                  })
                }
                className="flex min-h-[52px] min-w-[56px] items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
              </button>
              <input
                aria-label="줄 간격 조절"
                type="range"
                min={1.4}
                max={2.4}
                step={0.1}
                value={settings.lineHeight}
                onChange={(e) =>
                  updateSettings({ lineHeight: Number(e.target.value) })
                }
                className="h-3 flex-1 cursor-pointer accent-[var(--accent-primary)]"
              />
              <button
                type="button"
                aria-label="줄 간격 넓히기"
                onClick={() =>
                  updateSettings({
                    lineHeight: Math.min(
                      2.4,
                      Number((settings.lineHeight + 0.1).toFixed(1))
                    ),
                  })
                }
                className="flex min-h-[52px] min-w-[56px] items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 글꼴 */}
          <div>
            <p
              className="text-[1rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              글꼴
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              {[
                { key: 'gothic' as const, label: '고딕체' },
                { key: 'myeongjo' as const, label: '명조체' },
              ].map((item) => {
                const active = settings.fontFamily === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => updateSettings({ fontFamily: item.key })}
                    aria-pressed={active}
                    className="min-h-[54px] rounded-xl border-2 px-4 py-2.5 text-[1rem] font-bold"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--bg-surface)',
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

          {/* 배경색 */}
          <div>
            <p
              className="text-[1rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              배경색
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {[
                { key: 'white' as const, label: '흰색', bg: '#FFFFFF', fg: '#141413', icon: Sun },
                { key: 'ivory' as const, label: '아이보리', bg: '#FBF7EE', fg: '#1E1C18', icon: Sun },
                { key: 'black' as const, label: '검은색', bg: '#141413', fg: '#F7F5EE', icon: Moon },
              ].map((item) => {
                const active = settings.backgroundTheme === item.key;
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      updateSettings({ backgroundTheme: item.key })
                    }
                    aria-pressed={active}
                    className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-[0.95rem] font-bold"
                    style={{
                      backgroundColor: item.bg,
                      color: item.fg,
                      borderColor: active
                        ? 'var(--accent-primary)'
                        : 'var(--border-strong)',
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 고대비 */}
          <div
            className="flex items-center justify-between gap-4 border-t pt-5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span
              className="inline-flex items-center gap-2 text-[1rem] font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Contrast className="h-5 w-5" aria-hidden="true" />
              <span>고대비 모드</span>
            </span>
            <button
              type="button"
              onClick={() =>
                updateSettings({ highContrast: !settings.highContrast })
              }
              aria-pressed={settings.highContrast}
              className="inline-flex min-h-[52px] min-w-[104px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 px-5 py-2 text-[1rem] font-bold"
              style={{
                backgroundColor: settings.highContrast
                  ? 'var(--accent-primary)'
                  : 'var(--bg-surface)',
                borderColor: settings.highContrast
                  ? 'var(--accent-primary)'
                  : 'var(--border-strong)',
                color: settings.highContrast
                  ? 'var(--accent-contrast-text)'
                  : 'var(--text-primary)',
              }}
            >
              {settings.highContrast ? '켜짐' : '꺼짐'}
            </button>
          </div>

          {/* 초기화 / 저장 */}
          <div
            className="flex flex-wrap gap-3 border-t pt-5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <button
              type="button"
              onClick={resetSettings}
              className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 px-4 py-2.5 text-[1rem] font-bold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>초기화</span>
            </button>
            <button
              type="button"
              onClick={() => saveSettingsExplicit()}
              className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[1.05rem] font-bold"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast-text)',
              }}
            >
              <Save className="h-5 w-5" aria-hidden="true" />
              <span>설정 저장</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
