// Helpers for the HTML layer (menus, panels, overlays).
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const UI = {
  get root() { return document.getElementById('screens'); },
  show(node) {
    this.clear();
    return this.overlay(node);
  },
  overlay(node) {
    this.root.appendChild(node);
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('in')));
    return node;
  },
  close(node) {
    node.classList.remove('in');
    node.classList.add('closing');           // fading out: taps go through to what's behind
    setTimeout(() => node.remove(), 300);
  },
  clear() { this.root.innerHTML = ''; },
  hud(show) { document.getElementById('hud').classList.toggle('hidden', !show); },
};

export function confirmPanel(message, onYes, { yes = 'Yes', no = 'No' } = {}) {
  const node = el(`<div class="screen overlay"><div class="panel center" style="max-width:420px"><h2>Are you sure?</h2><p class="msg"></p><div class="spacer"></div><div class="row"><button class="btn ghost" data-no>${esc(no)}</button><button class="btn pink" data-yes>${esc(yes)}</button></div></div></div>`);
  node.querySelector('.msg').textContent = message;
  node.querySelector('[data-no]').onclick = () => UI.close(node);
  node.querySelector('[data-yes]').onclick = () => { UI.close(node); onYes(); };
  UI.overlay(node);
}
