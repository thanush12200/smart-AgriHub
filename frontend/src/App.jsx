import { Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { IS_DEMO } from './api/mode';
import DemoFooter from './components/DemoFooter';
import Navbar from './components/Navbar';
import NotSavedNotice from './components/NotSavedNotice';
import PageBoundary from './components/PageBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { lazyPage } from './utils/lazyPage';

// Lazy-loaded pages for code splitting
const AdminPage = lazyPage(() => import('./pages/AdminPage'));
const ChatbotPage = lazyPage(() => import('./pages/ChatbotPage'));
const CropPredictionPage = lazyPage(() => import('./pages/CropPredictionPage'));
const DashboardPage = lazyPage(() => import('./pages/DashboardPage'));
const FertilizerPage = lazyPage(() => import('./pages/FertilizerPage'));
const LoginPage = lazyPage(() => import('./pages/LoginPage'));
const MarketplacePage = lazyPage(() => import('./pages/MarketplacePage'));
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'));
const SignupPage = lazyPage(() => import('./pages/SignupPage'));
const WeatherPredictionPage = lazyPage(() => import('./pages/WeatherPredictionPage'));
const GovernmentSchemesPage = lazyPage(() => import('./pages/GovernmentSchemesPage'));
const ProfilePage = lazyPage(() => import('./pages/ProfilePage'));
const OrdersPage = lazyPage(() => import('./pages/OrdersPage'));
const PredictionHistoryPage = lazyPage(() => import('./pages/PredictionHistoryPage'));
const JournalPage = lazyPage(() => import('./pages/JournalPage'));
const CropCalendarPage = lazyPage(() => import('./pages/CropCalendarPage'));
const SystemEvalPage = lazyPage(() => import('./pages/SystemEvalPage'));

const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <div className="rounded-full border border-white/70 bg-white/70 p-4 shadow-shell backdrop-blur-xl">
      <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-surface-200 border-t-brand-500" />
    </div>
  </div>
);

/* A new page starts without the failure of the last one. */
const Page = ({ children }) => (
  <PageBoundary key={useLocation().pathname}>
    <Suspense fallback={<PageLoader />}>{children}</Suspense>
  </PageBoundary>
);

/* Clean shell — no more MODULE CONTEXT banner.
   Page headings belong *in* the page, not in a wrapper. */
const Shell = ({ children }) => (
  <div className="app-shell">
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-4 md:px-6 lg:px-8">
      <Navbar />
      {IS_DEMO && <NotSavedNotice />}
      <main className="mt-6">
        <Page>{children}</Page>
      </main>
      {IS_DEMO && <DemoFooter />}
    </div>
  </div>
);

/* A new page starts at its top, the back button returns to the old place. */
const StartAtTop = () => {
  const { pathname } = useLocation();
  const way = useNavigationType();
  useEffect(() => {
    if (way !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, way]);
  return null;
};

const App = () => {
  const { isAuthenticated } = useAuth();

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <StartAtTop />
      <Routes>
        <Route path="/login" element={IS_DEMO || isAuthenticated ? <Navigate to="/" replace /> : <Page><LoginPage /></Page>} />
        <Route path="/signup" element={IS_DEMO || isAuthenticated ? <Navigate to="/" replace /> : <Page><SignupPage /></Page>} />

        <Route path="/" element={<ProtectedRoute><Shell><DashboardPage /></Shell></ProtectedRoute>} />
        <Route path="/crop-prediction" element={<ProtectedRoute><Shell><CropPredictionPage /></Shell></ProtectedRoute>} />
        <Route path="/fertilizer" element={<ProtectedRoute><Shell><FertilizerPage /></Shell></ProtectedRoute>} />
        <Route path="/chatbot" element={<ProtectedRoute><Shell><ChatbotPage /></Shell></ProtectedRoute>} />
        <Route path="/marketplace" element={<ProtectedRoute><Shell><MarketplacePage /></Shell></ProtectedRoute>} />
        <Route path="/govt-schemes" element={<ProtectedRoute><Shell><GovernmentSchemesPage /></Shell></ProtectedRoute>} />
        <Route path="/weather-prediction" element={<ProtectedRoute><Shell><WeatherPredictionPage /></Shell></ProtectedRoute>} />

        <Route path="/profile" element={<ProtectedRoute><Shell><ProfilePage /></Shell></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><Shell><OrdersPage /></Shell></ProtectedRoute>} />
        <Route path="/prediction-history" element={<ProtectedRoute><Shell><PredictionHistoryPage /></Shell></ProtectedRoute>} />

        <Route path="/journal" element={<ProtectedRoute><Shell><JournalPage /></Shell></ProtectedRoute>} />
        <Route path="/crop-calendar" element={<ProtectedRoute><Shell><CropCalendarPage /></Shell></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Shell><AdminPage /></Shell></ProtectedRoute>} />
        <Route path="/system-eval" element={<ProtectedRoute><Shell><SystemEvalPage /></Shell></ProtectedRoute>} />

        <Route path="*" element={<Page><NotFoundPage /></Page>} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
