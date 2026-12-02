import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { RepositoryProvider } from './state/RepositoryProvider';
import { AppProvider } from './state/AppProvider';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RepositoryProvider>
      <AppProvider>
        <App />
      </AppProvider>
    </RepositoryProvider>
  </React.StrictMode>,
);
