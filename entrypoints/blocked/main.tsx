import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/assets/tokens.css';
import '@/assets/fonts.css';
import '@/assets/spacing.css';
import '@/assets/radius.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Garden blocked page: #root element is missing from index.html');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
