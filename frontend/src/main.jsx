import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// Separate admin portal, same React/Vite project. All authorization stays on NestJS.
const AdminApp = React.lazy(() => import('./admin/AdminApp.jsx'));
const isAdminRoute = /^\/admin(?:\/|$)/.test(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={<p style={{ padding: '2rem', fontFamily: 'sans-serif' }}>Loading SheShop…</p>}>
      {isAdminRoute ? <AdminApp /> : <App />}
    </Suspense>
  </React.StrictMode>
);
