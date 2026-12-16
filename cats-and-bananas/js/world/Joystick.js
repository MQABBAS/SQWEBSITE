// 🕹️ An on-screen thumb stick. Drag anywhere in its circle; it reports a direction 0..1.
export function makeJoystick(node, onMove) {
  const knob = node.querySelector('.joy-knob');
  let id = null, cx = 0, cy = 0, R = 1;
  const set = (dx, dy) => {
    const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const m = Math.hypot(dx, dy) / R;
    onMove(m < 0.15 ? 0 : dx / R, m < 0.15 ? 0 : dy / R);
  };
  node.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const r = node.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width * 0.38;
    id = e.pointerId; node.setPointerCapture?.(e.pointerId);
    node.classList.add('on');
    set(e.clientX - cx, e.clientY - cy);
  });
  node.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
  const end = e => { if (e.pointerId !== id) return; id = null; node.classList.remove('on'); knob.style.transform = ''; onMove(0, 0); };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', end);
  node.addEventListener('contextmenu', e => e.preventDefault());
  return { release: () => { if (id !== null) end({ pointerId: id }); } };
}
