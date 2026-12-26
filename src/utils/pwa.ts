import { Platform } from 'react-native';

/** Registra o service worker apenas na web em HTTPS ou localhost (evita cache no Electron). */
export function registerServiceWorker(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const { protocol, hostname } = window.location;
  if (protocol !== 'https:' && hostname !== 'localhost') return;

  const register = () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // PWA é opcional: o app continua funcionando sem service worker.
    });
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
