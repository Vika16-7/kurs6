import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { CardsPage } from '../pages/CardsPage';
import { DictionaryPage } from '../pages/DictionaryPage';
import { CardDetailPage } from '../pages/CardDetailPage';
import { CardFormPage } from '../pages/CardFormPage';
import { DecksPage } from '../pages/DecksPage';
import { DeckDetailPage } from '../pages/DeckDetailPage';
import { ProfilePage } from '../pages/ProfilePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { StudyPage } from '../pages/StudyPage';
import { TestsPage } from '../pages/TestsPage';
import { StatsPage } from '../pages/StatsPage';
import { AdminPage } from '../pages/AdminPage';

export const router = createBrowserRouter([
  { path: '/', element: <Layout />, children: [
    { index: true, element: <Navigate to="/cards" replace /> },
    { path: 'login', element: <LoginPage /> },
    { path: 'register', element: <RegisterPage /> },
    { element: <ProtectedRoute />, children: [
      { path: 'dictionary', element: <DictionaryPage /> },
      { path: 'study', element: <StudyPage /> },
      { path: 'tests', element: <TestsPage /> },
      { path: 'stats', element: <StatsPage /> },
      { path: 'admin', element: <AdminPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'decks', element: <DecksPage /> },
      { path: 'decks/:id', element: <DeckDetailPage /> },
      { path: 'cards', element: <CardsPage /> },
      { path: 'cards/new', element: <CardFormPage /> },
      { path: 'cards/:id', element: <CardDetailPage /> },
      { path: 'cards/:id/edit', element: <CardFormPage /> }
    ]},
    { path: '*', element: <NotFoundPage /> }
  ]}
]);
