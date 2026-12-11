import { el } from './UIManager.js';

// Small pop-up messages like "+50 🪙".
export function toast(msg, kind = '') {
  const box = document.getElementById('toasts');
  while (box.children.length > 3) box.firstElementChild.remove();
  const n = el(`<div class="toast ${kind}"></div>`);
  n.textContent = msg;
  box.appendChild(n);
  setTimeout(() => n.classList.add('out'), 2200);
  setTimeout(() => n.remove(), 2700);
}
