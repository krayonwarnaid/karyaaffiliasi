import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        registration.update().catch(() => undefined);
      })
      .catch(() => {
        // Biarkan aplikasi tetap berjalan normal jika registrasi SW ditolak browser/webview
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
