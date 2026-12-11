// A small canvas inside a menu that draws an animated character preview.
export function previewCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    canvas,
    draw(fn) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      fn(ctx, w, h);
    },
  };
}
