import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { App } from './App';
import { DataProvider } from './data/DataContext';
import './index.css';
import './themes.css';

// Design samples: ?theme=game or ?theme=temple
const theme = new URLSearchParams(window.location.search).get('theme');
if (theme) document.documentElement.dataset.theme = theme;

// Cloudflare Pages serves index.html for unknown paths. GitHub Pages serves 404.html, which the
// deploy workflow makes a copy of index.html. `npm run build:preview-hash` uses hash URLs instead.
const hash = import.meta.env.VITE_ROUTER === 'hash';
// On GitHub Pages the site lives under /<repo>/ (Vite's BASE_URL). The same build is also served
// at the root of smiteoracle.pages.dev, so the router only uses the sub-path when the URL has it.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const basename = base && window.location.pathname.startsWith(base) ? base : undefined;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      {hash ? (
        <HashRouter>
          <App />
        </HashRouter>
      ) : (
        <BrowserRouter basename={basename}>
          <App />
        </BrowserRouter>
      )}
    </DataProvider>
  </StrictMode>,
);
