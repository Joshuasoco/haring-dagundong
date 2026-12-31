export function morph(reduce, done) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  document.body.append(canvas);
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const w = canvas.width,
    h = canvas.height;
  function raster(message) {
    g.clearRect(0, 0, w, h);
    g.textAlign = "center";
    g.fillStyle = "white";
    if (message) {
      g.font = "400 " + Math.min(w * 0.075, h * 0.075) + "px Cinzel";
      g.fillText("The moon is free", w / 2, h * 0.45);
    } else {
      for (const el of document.querySelectorAll("h1 > *")) {
        const bounds = el.getBoundingClientRect(),
          css = getComputedStyle(el);
        g.font = "400 " + css.fontSize + " Cinzel";
        g.letterSpacing = css.letterSpacing;
        g.fillText(
          el.textContent.toUpperCase(),
          w / 2,
          bounds.bottom - parseFloat(css.fontSize) * 0.15,
        );
      }
      g.letterSpacing = "0px";
    }
    const d = g.getImageData(0, 0, w, h).data,
      pts = [];
    for (let i = 3; i < d.length; i += 4)
      if (d[i] > 75) pts.push([(i >> 2) % w, Math.floor((i >> 2) / w)]);
    return pts;
  }
  const from = raster(true),
    to = raster(false);
  raster(true);
  const start = performance.now();
  function animate(ms) {
    const t = Math.min(1, (ms - start - 1700) / 1500);
    if (t >= 1) {
      canvas.remove();
      done();
      return;
    }
    if (t > 0 && !reduce && from.length && to.length) {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#ffdf96";
      const v = t * t * (3 - 2 * t);
      for (let i = 0; i < 18000; i++) {
        const [x, y] = from[(i * 173) % from.length],
          [u, l] = to[(i * 227) % to.length];
        g.fillRect(
          x + (u - x) * v,
          y + (l - y) * v + Math.sin(i * 30) * Math.sin(t * 3.14) * 35,
          1.7,
          1.7,
        );
      }
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
