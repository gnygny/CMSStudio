import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Clean up any stale service workers during dev preview and safely register production SW
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            const scriptUrl = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
            if (import.meta.env.DEV || scriptUrl.includes('dev-sw.js')) {
              void reg.unregister();
            }
          }
        })
        .catch(() => {});

      if (import.meta.env.PROD && window.self === window.top) {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
      }
    } catch {
      // Ignore browser privacy/iframe restrictions on Service Workers
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
