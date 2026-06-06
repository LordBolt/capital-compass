import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { THEME_STORAGE_KEY } from './constants';
import { darkColors, lightColors } from './theme.js';

const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
document.documentElement.classList.add(savedTheme);
document.documentElement.style.backgroundColor =
  savedTheme === 'light' ? lightColors.bgDeep : darkColors.bgDeep;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
