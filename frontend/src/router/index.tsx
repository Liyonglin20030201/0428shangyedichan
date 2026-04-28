import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/pages/login';
import { useAuthStore } from '@/store';
import { Spin } from 'antd';

// 懒加载页面组件
const DashboardPage = lazy(() => import('@/pages/dashboard'));
const AssetsPage = lazy(() => import('@/pages/assets'));
const LeasesPage = lazy(() => import('@/pages/leases'));
const FinancePage = lazy(() => import('@/pages/finance'));
const WorkOrdersPage = lazy(() => import('@/pages/workOrders'));
const UsersPage = lazy(() => import('@/pages/users'));
const SettingsPage = lazy(() => import('@/pages/settings'));
const ParkingPage = lazy(() => import('@/pages/parking'));
const EnergyPage = lazy(() => import('@/pages/energy'));
const AnnouncementPage = lazy(() => import('@/pages/announcement'));

// 路由守卫组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// 加载组件
const LoadingFallback = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
    <Spin size="large" tip="加载中..." />
  </div>
);

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />
      },
      {
        path: 'dashboard',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <DashboardPage />
          </Suspense>
        )
      },
      {
        path: 'assets',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <AssetsPage />
          </Suspense>
        )
      },
      {
        path: 'leases',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <LeasesPage />
          </Suspense>
        )
      },
      {
        path: 'finance',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <FinancePage />
          </Suspense>
        )
      },
      {
        path: 'work-orders',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <WorkOrdersPage />
          </Suspense>
        )
      },
      {
        path: 'parking',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <ParkingPage />
          </Suspense>
        )
      },
      {
        path: 'energy',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <EnergyPage />
          </Suspense>
        )
      },
      {
        path: 'announcements',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <AnnouncementPage />
          </Suspense>
        )
      },
      {
        path: 'users',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <UsersPage />
          </Suspense>
        )
      },
      {
        path: 'settings',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <SettingsPage />
          </Suspense>
        )
      }
    ]
  }
]);

export default router;
