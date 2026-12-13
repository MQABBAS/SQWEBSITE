/* Ravi Canvas Studio. Change the studio's details here. */
const CONFIG = {
  whatsapp: '923000000000',        // REPLACE: number in international format, no + or spaces
  phoneText: '+92 300 0000000',    // REPLACE
  email: 'hello@example.com',      // REPLACE
  address: 'Gulberg III, Lahore',  // REPLACE
};

{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const wa = text => `https://wa.me/${CONFIG.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  const openWA = url => { try { const w = window.open(url, '_blank', 'noopener'); return !!w; } catch { return false; } };

  // contact details from CONFIG
  $$('[data-wa]').forEach(a => { a.href = wa(a.dataset.wa); });
  $$('[data-cfg="phone"]').forEach(a => { a.textContent = CONFIG.phoneText; a.href = wa(''); });
  $$('[data-cfg="email"]').forEach(a => { a.textContent = CONFIG.email; a.href = 'mailto:' + CONFIG.email; });
  $$('[data-cfg="address"]').forEach(a => { a.textContent = CONFIG.address; });
  $('#yr').textContent = new Date().getFullYear();

  // mobile menu
  const nav = $('#nav'), menu = $('.menu');
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); } });

  // gallery filter
  const cards = $$('.card'), count = $('#count');
  $$('.chips button').forEach(b => b.addEventListener('click', () => {
    $$('.chips button').forEach(o => o.setAttribute('aria-pressed', o === b));
    const f = b.dataset.f;
    let n = 0;
    cards.forEach(c => { const show = f === 'all' || c.dataset.cat === f; c.hidden = !show; n += show; });
    count.textContent = f === 'all' ? `Showing all ${n} paintings. New work is added every month.` : `Showing ${n} of ${cards.length} paintings.`;
  }));

  // lightbox
  const ARTS = window.ARTS || [];
  const lb = $('#lb');
  let cur = 0;
  const visible = () => cards.filter(c => !c.hidden).map(c => +c.dataset.i);
  const show = i => {
    cur = i;
    const a = ARTS[i];
    $('#lb-img').src = `img/${a.f}.svg`;
    $('#lb-img').alt = a.a;
    $('#lb-t').textContent = a.t;
    $('#lb-d').textContent = `${a.s} · ${a.m}. Framed, signed and delivered free anywhere in Lahore.`;
    $('#lb-p').textContent = a.p;
    $('#lb-wa').href = wa(`Hello! Is "${a.t}" (${a.s}, ${a.p}) still available?`);
  };
  const step = d => { const v = visible(); const k = v.indexOf(cur); show(v[(k + d + v.length) % v.length]); };
  cards.forEach(c => c.addEventListener('click', () => {
    show(+c.dataset.i);
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }));
  lb.addEventListener('click', e => {
    if (e.target === lb || e.target.closest('[data-close]')) lb.close();
    const s = e.target.closest('[data-step]');
    if (s) step(+s.dataset.step);
  });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  lb.addEventListener('close', () => { const c = cards.find(o => +o.dataset.i === cur); c?.focus(); });

  // enquiry form: build a WhatsApp message
  const form = $('#enquiry');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const name = $('#f-name');
    if (!d.name.trim()) { name.focus(); name.setCustomValidity('Please tell us your name'); name.reportValidity(); return; }
    name.setCustomValidity('');
    const msg = [
      `Hello Ravi Canvas Studio! My name is ${d.name.trim()}.`,
      `I'm interested in: ${d.type}.`,
      `Area: ${d.area}. Budget: ${d.budget}.`,
      d.phone.trim() && `Phone: ${d.phone.trim()}.`,
      d.message.trim(),
    ].filter(Boolean).join('\n');
    const url = wa(msg);
    $('#sent-link').href = url;
    $('#sent').classList.add('on');
    openWA(url);
  });
  $('#f-name').addEventListener('input', e => e.target.setCustomValidity(''));
}
