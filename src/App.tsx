import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { GodsPage } from './pages/GodsPage';
import { GodDetailPage } from './pages/GodDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';

const BuildsPage = lazy(() => import('./pages/BuildsPage'));
const TierListPage = lazy(() => import('./pages/TierListPage'));
const WeeklyPage = lazy(() => import('./pages/WeeklyPage'));
const MyBuildsPage = lazy(() => import('./pages/MyBuildsPage'));
const CounterPicksPage = lazy(() => import('./pages/CounterPicksPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const TeamBuilderPage = lazy(() => import('./pages/TeamBuilderPage'));
const ItemsPage = lazy(() => import('./pages/ItemsPage'));
const ItemDetailPage = lazy(() => import('./pages/ItemDetailPage'));
const PatchNotesPage = lazy(() => import('./pages/PatchNotesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

export function App() {
  return (
    <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="gods" element={<GodsPage />} />
          <Route path="gods/:godId" element={<GodDetailPage />} />
          <Route path="builds" element={<BuildsPage />} />
          <Route path="tier-lists" element={<TierListPage />} />
          <Route path="weekly" element={<WeeklyPage />} />
          <Route path="my-builds" element={<MyBuildsPage />} />
          <Route path="counter-picks" element={<CounterPicksPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="team-builder" element={<TeamBuilderPage />} />
          <Route path="items" element={<ItemsPage />} />
          <Route path="items/:itemId" element={<ItemDetailPage />} />
          <Route path="patch-notes" element={<PatchNotesPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
    </Routes>
  );
}
