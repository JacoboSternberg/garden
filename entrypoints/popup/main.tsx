import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/assets/colors.css';
import '@/assets/fonts.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Garden popup: #root element is missing from index.html');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
