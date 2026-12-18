import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

// Boot the Open Agentic Web assistant (public/site.js) beside the React page.
// It loads the runtime from the same folder as the published agent files.
void import(/* @vite-ignore */ `${import.meta.env.BASE_URL}site.js`).catch((error: unknown) => {
  console.error('Assistant startup failed', error);
});

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
