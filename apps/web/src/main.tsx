import React from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider } from './app/providers/AuthProvider';
import { LanguageProvider } from './context/LanguageContext';
import { AppRouter } from './app/router';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <LanguageProvider>
        <AppRouter />
      </LanguageProvider>
    </AuthProvider>
  </React.StrictMode>
);
