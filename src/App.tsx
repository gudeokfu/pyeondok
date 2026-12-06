import { useState } from 'react';
import { PyeondokProvider, usePyeondok } from './context/PyeondokContext.tsx';
import { Header, type AppRoute } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { PopularPage } from './pages/PopularPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { ReadingPreviewPage } from './pages/ReadingPreviewPage.tsx';
import { MyLibraryPage } from './pages/MyLibraryPage.tsx';

function ToastRegion() {
  const { toastMessage } = usePyeondok();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-6 left-4 z-50 mx-auto max-w-[460px] rounded-xl border px-5 py-3.5 text-center text-[0.95rem] font-bold shadow-lg"
      style={{
        backgroundColor: 'var(--accent-primary)',
        borderColor: 'var(--border-strong)',
        color: 'var(--accent-contrast-text)',
      }}
    >
      {toastMessage}
    </div>
  );
}

function PyeondokShell() {
  const [history, setHistory] = useState<AppRoute[]>([{ page: 'home' }]);
  const currentRoute = history[history.length - 1];

  const navigate = (route: AppRoute) => {
    setHistory((prev) => [...prev, route]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header currentPage={currentRoute.page} onNavigate={navigate} />

      <main className="flex-1">
        {currentRoute.page === 'home' && <HomePage onNavigate={navigate} />}
        {currentRoute.page === 'explore' && (
          <ExplorePage
            initialQuery={currentRoute.q}
            initialFormat={currentRoute.format}
            initialCategory={currentRoute.category}
            initialProvider={currentRoute.provider}
            initialCollection={currentRoute.collection}
            initialSort={currentRoute.sort}
            onNavigate={navigate}
          />
        )}
        {currentRoute.page === 'popular' && (
          <PopularPage onNavigate={navigate} />
        )}
        {currentRoute.page === 'detail' && (
          <BookDetailPage
            workId={currentRoute.workId}
            onBack={goBack}
            onNavigate={navigate}
          />
        )}
        {currentRoute.page === 'preview' && <ReadingPreviewPage />}
        {currentRoute.page === 'library' && (
          <MyLibraryPage onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />
      <ToastRegion />
    </div>
  );
}

export default function App() {
  return (
    <PyeondokProvider>
      <PyeondokShell />
    </PyeondokProvider>
  );
}
