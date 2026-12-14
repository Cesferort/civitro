// Arte por piezas (src/renderer/art). Cada SVG ocupa el lienzo entero de 512x768 en la pose de reposo;
// se rasteriza a la escala de pantalla y se dibuja girándolo por su articulación.
const Art = (() => {
  const imgs = {};
  let ready = false, cacheKey = '', bitmaps = {};

  function load(parts) {
    ready = false; bitmaps = {}; cacheKey = '';
    for (const k of Object.keys(imgs)) delete imgs[k];
    const names = Object.keys(parts || {});
    if (!names.length) return Promise.resolve(false);
    return Promise.all(names.map((n) => new Promise((res) => {
      const i = new Image();
      i.onload = () => { imgs[n] = i; res(); };
      i.onerror = () => { console.warn('No se pudo cargar', n); res(); };
      i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(parts[n]);
    }))).then(() => { ready = Object.keys(imgs).length > 0; return ready; });
  }

  // Rasteriza a la escala actual; se rehace si cambian tamaño o dpr.
  function bitmap(name, scale) {
    const key = scale.toFixed(3);
    if (key !== cacheKey) { bitmaps = {}; cacheKey = key; }
    if (bitmaps[name]) return bitmaps[name];
    const img = imgs[name];
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = Math.ceil(512 * scale); c.height = Math.ceil(768 * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    bitmaps[name] = c;
    return c;
  }

  return {
    load,
    get ready() { return ready; },
    has: (n) => !!imgs[n],
    // Dibuja la pieza en coordenadas del dibujo. Con pivote: gira `angle` alrededor de él y lo lleva a `to`.
    draw(ctx, name, scale, pivot, to, angle = 0) {
      const b = bitmap(name, scale);
      if (!b) return;
      if (!pivot) { ctx.drawImage(b, 0, 0, 512, 768); return; }
      ctx.save();
      ctx.translate(to ? to[0] : pivot[0], to ? to[1] : pivot[1]);
      if (angle) ctx.rotate(-angle);
      ctx.translate(-pivot[0], -pivot[1]);
      ctx.drawImage(b, 0, 0, 512, 768);
      ctx.restore();
    },
  };
})();
