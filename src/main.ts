import './style.css';
import { createApp } from './app.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  createApp(root);
  root.querySelector<HTMLInputElement>('#new-task')?.focus();
}

// Offline support. Updates install in the background and apply on the next visit,
// so the app never reloads while someone is using it.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline support is a bonus; the app works without it.
    });
  });
}
