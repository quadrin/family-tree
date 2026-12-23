/* The night behind the star atlas: one flat colour and small stars that twinkle a little. With reduced motion it is still. */
{
  const cv = $("#night"), cx = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rnd = (() => { let s = 7; return () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 3266489917 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296); })();
  let W = 0, H = 0, sky = [], v = {k:1, x:0, y:0}, home = null; let before = 0;
  function size(){
    const q = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * q; cv.height = H * q; cx.setTransform(q, 0, 0, q, 0, 0);
    sky = []; const c = Math.min(230, W * H / 6500); for (let i = 0; i < c; i++) sky.push({x:rnd() * W, y:rnd() * H, r:.5 + rnd() ** 3 * 1, p:rnd() * 6.28, s:.4 + rnd() * 1.1, d:.012});
    draw(before);
  }
  const wrap = (x, m) => ((x % m) + m) % m;
  function draw(t){
    cx.globalAlpha = 1; cx.fillStyle = "#0c1730"; cx.fillRect(0, 0, W, H); cx.fillStyle = "#cfd8ee"; const T = t / 1000, dx = home ? v.x - home.x : 0, dy = home ? v.y - home.y : 0;
    for (const s of sky) { cx.globalAlpha = calm.matches ? .4 : .38 + .26 * Math.sin(T * s.s + s.p); cx.beginPath(); cx.arc(wrap(s.x + dx * s.d, W), wrap(s.y + dy * s.d, H), s.r, 0, 6.3); cx.fill(); }
  }
  function tick(t){
    requestAnimationFrame(tick); if (calm.matches || t - before < 32 || document.body.dataset.view !== "tree" || document.body.dataset.chart !== "sky") return; before = t;
    draw(t);
  }
  FT.night = {
    move:n => { v = {k:n.k, x:n.x, y:n.y}; home ??= {...v}; if (calm.matches) draw(0); },
  };
  addEventListener("resize", size); calm.addEventListener("change", () => draw(0)); size(); requestAnimationFrame(tick);
}
