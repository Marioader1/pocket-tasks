import './style.css';
import { createApp } from './app.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root) {
  createApp(root);
  root.querySelector<HTMLInputElement>('#new-task')?.focus();
}
