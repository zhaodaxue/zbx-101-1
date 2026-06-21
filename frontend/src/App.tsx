import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import Login from './pages/Login';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Plans from './pages/Plans';
import PlanReview from './pages/PlanReview';
import Apprenticeships from './pages/Apprenticeships';
import TrainingRecords from './pages/TrainingRecords';
import Archive from './pages/Archive';
import ArchiveDetail from './pages/ArchiveDetail';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="plans" element={<Plans />} />
        <Route path="plan-review" element={<PlanReview />} />
        <Route path="apprenticeships" element={<Apprenticeships />} />
        <Route path="training" element={<TrainingRecords />} />
        <Route path="archive" element={<Archive />} />
        <Route path="archive/:year" element={<ArchiveDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
