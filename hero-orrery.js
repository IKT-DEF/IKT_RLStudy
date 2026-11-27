/* IKT · 天体仪动画（参考莱茵生命先驱者计划的天文台场景）
   星空 → 橙色轨道展开 → 黄铜球体沿轨道运行，石质环廊横跨画面 →
   一条走线以 PCB 的 45° 折角描出 I-K-T，描完后信号沿走线流动。
   尊重“减少动画”与页面上的暂停按钮。 */
(() => {
  const art = document.querySelector('.hero-art');
  const cv = document.getElementById('orrery');
  if (!art || !cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hudTrace = document.getElementById('hud-trace');
  const hudCoord = document.getElementById('hud-coord');

  const ORANGE = '224,113,46', IVORY = '241,234,216', GOLD = '226,194,124';
  const STROKES = [
    [[0, 0], [0, 1]],
    [[0.42, 0], [0.42, 1]],
    [[1.02, 0], [0.42, 0.6]],
    [[0.62, 0.4], [1.02, 0.8], [1.02, 1]],
    [[1.28, 0], [2.0, 0]],
    [[1.64, 0], [1.64, 1]]
  ];
  const T_ORBIT = 0.3, T_SPHERE = 0.7, T_TRACE = 1.8, TRACE_DUR = 2.6;

  let W = 0, H = 0, DPR = 1, stars = [], bg = null, geo = null;
  let elapsed = reduce ? 99 : 0, last = performance.now(), raf = 0, onScreen = true;
  let mx = 0, my = 0, px = 0, py = 0, pulses = [], nextPulse = 0, hudTick = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t), 3);

  function layout() {
    const r = art.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';

    stars = Array.from({ length: Math.round(W * H / 1300) }, () => ({
      x: Math.random() * W, y: Math.random() * H * 0.9, z: rnd(0.15, 1),
      r: Math.random() < 0.05 ? rnd(1, 1.5) : rnd(0.3, 0.85),
      ph: rnd(0, 6.28), sp: rnd(0.5, 2), warm: Math.random() < 0.15
    }));

    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const b = bg.getContext('2d'); b.scale(DPR, DPR);
    const g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#060709'); g.addColorStop(0.7, '#0d0e12'); g.addColorStop(1, '#16161a');
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    const rg = b.createRadialGradient(W * 0.7, H * 0.38, 0, W * 0.7, H * 0.38, Math.max(W, H) * 0.6);
    rg.addColorStop(0, 'rgba(226,194,124,0.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = rg; b.fillRect(0, 0, W, H);

    const h = Math.min(W * 0.34 / 2.0, H * 0.2);
    const ox = W * 0.26 - h, oy = H * 0.42 - h / 2;
    let acc = 0; const segs = [], nodes = new Map();
    STROKES.forEach(pts => {
      const P = pts.map(([x, y]) => [ox + x * h, oy + y * h]);
      let len = 0; const parts = [];
      for (let i = 1; i < P.length; i++) {
        const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        parts.push({ a: P[i - 1], b: P[i], l, start: len }); len += l;
      }
      segs.push({ P, parts, len, start: acc });
      P.forEach((p, i) => {
        const k = p.map(v => v.toFixed(1)).join(',');
        const at = acc + parts.slice(0, i).reduce((s, q) => s + q.l, 0);
        if (!nodes.has(k) || nodes.get(k).at > at) nodes.set(k, { p, at });
      });
      acc += len;
    });
    const R = Math.min(W, H) * 0.105;
    geo = { h, segs, nodes: [...nodes.values()], total: acc, cx: W * 0.73, cy: H * 0.33, R };
    draw();
  }

  function pointOn(seg, d) {
    d = clamp(d, 0, seg.len);
    for (const q of seg.parts) if (d <= q.start + q.l) {
      const t = (d - q.start) / q.l;
      return [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t];
    }
    return seg.P[seg.P.length - 1];
  }
  function strokePartial(seg, d) {
    ctx.beginPath(); ctx.moveTo(...seg.P[0]);
    for (const q of seg.parts) {
      if (d >= q.start + q.l) ctx.lineTo(...q.b);
      else { ctx.lineTo(...pointOn(seg, d)); break; }
    }
    ctx.stroke();
  }

  // 黄铜球：高光、明暗交界、刻纹、边缘反光
  function brass(x, y, r, t, spin = 0) {
    if (r <= 0.5) return;
    const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x, y, r);
    g.addColorStop(0, '#fff4d4'); g.addColorStop(0.22, '#e6c783');
    g.addColorStop(0.58, '#a9813f'); g.addColorStop(0.9, '#4d3819'); g.addColorStop(1, '#2a1e0d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    if (r > 14) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip();
      ctx.strokeStyle = 'rgba(58,38,14,0.38)'; ctx.lineWidth = Math.max(0.6, r * 0.012);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.45, r * 0.9, r * 0.16, 0, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 0.9, r * 0.16, 0, 0, 6.283); ctx.stroke();
      const m = Math.cos(t * 0.35 + spin);
      ctx.beginPath(); ctx.ellipse(x, y, Math.abs(m) * r, r, 0, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, Math.abs(Math.sin(t * 0.35 + spin)) * r, r, 0, 0, 6.283); ctx.stroke();
      // 正面网格舱口（呼应原画球体上的格栅）
      ctx.strokeStyle = 'rgba(58,38,14,0.28)';
      const gx = x - r * 0.18, gy = y - r * 0.2, gs = r * 0.34;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(gx - gs + i * gs / 2, gy - gs * 0.8); ctx.lineTo(gx - gs + i * gs / 2, gy + gs * 0.8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx - gs, gy - gs * 0.8 + i * gs * 0.4); ctx.lineTo(gx + gs, gy - gs * 0.8 + i * gs * 0.4); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,232,180,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r - 0.5, -0.9, 0.5); ctx.stroke();
  }

  const ORBITS = [
    { k: 1.75, tilt: -0.12, sp: 0.42, r: 0.3, ph: 0.4 },
    { k: 2.7, tilt: -0.08, sp: -0.24, r: 0.2, ph: 2.6 },
    { k: 3.7, tilt: -0.05, sp: 0.15, r: 0.26, ph: 4.4 }
  ];
  function orbitPath(o, from, to) {
    const { cx, cy, R } = geo;
    ctx.save(); ctx.translate(cx + px * 4, cy + py * 3); ctx.rotate(o.tilt);
    ctx.beginPath(); ctx.ellipse(0, 0, R * o.k, R * o.k * 0.26, 0, from, to); ctx.stroke();
    ctx.restore();
  }
  function satPos(o, t) {
    const { cx, cy, R } = geo, a = t * o.sp + o.ph;
    const ex = Math.cos(a) * R * o.k, ey = Math.sin(a) * R * o.k * 0.26;
    const c = Math.cos(o.tilt), s = Math.sin(o.tilt);
    return { x: cx + px * 4 + ex * c - ey * s, y: cy + py * 3 + ex * s + ey * c, front: Math.sin(a) > 0, depth: Math.sin(a) };
  }

  function drawSky(t, k) {
    const { cx, cy, R } = geo;
    // 画面平面上的大圆轨（原画天空中的橙色圆弧）
    ctx.save(); ctx.translate(cx + px * 3, cy + py * 2);
    [[R * 2.2, 0.08, 0.7, 4.2], [R * 3.25, -0.05, 2.4, 5.6]].forEach(([rr, sp, a0, len], i) => {
      const q = ease(k * 1.1 - i * 0.2); if (q <= 0) return;
      const rot = t * sp;
      ctx.strokeStyle = `rgba(${ORANGE},0.45)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, rr, a0 + rot, a0 + rot + len * q); ctx.stroke();
      for (let j = 0; j < 3; j++) {
        const an = a0 + rot + len * q * (0.2 + j * 0.33);
        const x = Math.cos(an) * rr, y = Math.sin(an) * rr;
        ctx.fillStyle = '#0a0b0e'; ctx.beginPath(); ctx.arc(x, y, j === 1 ? 5 : 3.2, 0, 6.283); ctx.fill();
        ctx.strokeStyle = `rgba(${ORANGE},${0.9 * q})`; ctx.lineWidth = 1.4; ctx.stroke();
        if (j === 1) { ctx.fillStyle = `rgba(${ORANGE},${q})`; ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.283); ctx.fill(); }
      }
    });
    ctx.restore();
  }

  // 石质环廊：横跨画面的椭圆带，分前后两半绘制以遮挡
  function ring(half, k) {
    if (k <= 0) return;
    const x = W * 0.5 + px * 8, y = H * 0.6 + py * 6;
    const rx = W * 0.64, ry = H * 0.09, th = Math.max(6, H * 0.022);
    const [a0, a1] = half === 'back' ? [Math.PI, Math.PI * 2] : [0, Math.PI];
    ctx.save(); ctx.globalAlpha = ease(k);
    const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, '#efe7d2'); g.addColorStop(0.45, '#d6cdb6'); g.addColorStop(1, '#7d7564');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, a1);
    ctx.ellipse(x, y + th, rx, ry, 0, a1, a0, true); ctx.closePath(); ctx.fill();
    if (half === 'back') { ctx.fillStyle = 'rgba(20,18,14,0.35)'; ctx.fill(); }
    ctx.strokeStyle = half === 'back' ? 'rgba(241,234,216,0.35)' : 'rgba(255,248,230,0.8)';
    ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, a1); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,26,20,0.6)';
    ctx.beginPath(); ctx.ellipse(x, y + th, rx, ry, 0, a0, a1); ctx.stroke();
    ctx.restore();
  }

  function drawOrrery(t, kO, kS) {
    const { cx, cy, R } = geo;
    const sats = ORBITS.map((o, i) => ({ o, i, ...satPos(o, t) }));
    // 轨道后半
    ctx.lineWidth = 1;
    ORBITS.forEach((o, i) => {
      const q = ease(kO * 1.2 - i * 0.15); if (q <= 0) return;
      ctx.strokeStyle = `rgba(${ORANGE},0.28)`;
      orbitPath(o, Math.PI, Math.PI + Math.PI * q);
    });
    const drawSat = s => {
      const sc = ease(kS * 1.3 - s.i * 0.12); if (sc <= 0) return;
      ctx.strokeStyle = 'rgba(226,194,124,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + px * 4, cy + py * 3 + R * 1.15); ctx.lineTo(s.x, s.y + R * 1.0); ctx.lineTo(s.x, s.y); ctx.stroke();
      brass(s.x, s.y, R * s.o.r * (1 + s.depth * 0.08) * sc, t, s.i);
    };
    sats.filter(s => !s.front).forEach(drawSat);
    // 主球与托盘
    const sc = ease(kS);
    ctx.fillStyle = 'rgba(160,150,128,0.5)';
    ctx.beginPath(); ctx.ellipse(cx + px * 4, cy + py * 3 + R * 1.15, R * 0.75 * sc, R * 0.12 * sc, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = `rgba(${ORANGE},0.7)`; ctx.stroke();
    ctx.strokeStyle = 'rgba(226,194,124,0.5)';
    ctx.beginPath(); ctx.moveTo(cx + px * 4, cy + py * 3 + R * 1.15); ctx.lineTo(cx + px * 4, H * 0.6 + py * 6); ctx.stroke();
    brass(cx + px * 4, cy + py * 3, R * sc, t, 0);
    // 轨道前半
    ORBITS.forEach((o, i) => {
      const q = ease(kO * 1.2 - i * 0.15); if (q <= 0) return;
      ctx.strokeStyle = `rgba(${ORANGE},0.75)`; ctx.lineWidth = 1;
      orbitPath(o, 0, Math.PI * q);
    });
    sats.filter(s => s.front).forEach(drawSat);
  }

  function drawTrace(t, k) {
    const { h, segs, nodes, total } = geo;
    const d = total * k;
    ctx.save(); ctx.translate(px * -5, py * -4);
    const lw = Math.max(1.6, h * 0.034);
    [[lw * 3.6, `rgba(${GOLD},0.06)`, 'round'], [lw * 2, `rgba(${GOLD},0.14)`, 'round'], [lw, `rgba(${IVORY},0.97)`, 'square']].forEach(([w, c, cap]) => {
      ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = cap; ctx.lineJoin = cap === 'round' ? 'round' : 'miter';
      segs.forEach(s => { const local = d - s.start; if (local > 0) strokePartial(s, local); });
    });
    nodes.forEach(n => {
      const a = ease((d - n.at) / (h * 0.25)); if (a <= 0) return;
      const [x, y] = n.p, pr = Math.max(3.5, h * 0.055);
      ctx.fillStyle = '#0a0b0e'; ctx.beginPath(); ctx.arc(x, y, pr * a, 0, 6.283); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(${ORANGE},${a})`;
      ctx.beginPath(); ctx.arc(x, y, pr * a, 0, 6.283); ctx.stroke();
      ctx.fillStyle = `rgba(${ORANGE},${a})`; ctx.beginPath(); ctx.arc(x, y, pr * 0.38, 0, 6.283); ctx.fill();
    });
    if (k > 0 && k < 1) {
      const s = segs.find(s => d >= s.start && d <= s.start + s.len) || segs[segs.length - 1];
      const [x, y] = pointOn(s, d - s.start);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, y, 0, x, y, h * 0.2);
      g.addColorStop(0, 'rgba(255,245,220,0.95)'); g.addColorStop(0.25, `rgba(${ORANGE},0.45)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, h * 0.2, 0, 6.283); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (k >= 1) {
      ctx.globalCompositeOperation = 'lighter';
      pulses.forEach(p => {
        const s = segs[p.seg], head = p.u * s.len;
        for (let j = 0; j < 14; j++) {
          const dd = head - j * h * 0.02; if (dd < 0) break;
          const [x, y] = pointOn(s, dd);
          ctx.fillStyle = j ? `rgba(${ORANGE},${(1 - j / 14) * 0.85})` : 'rgba(255,240,210,1)';
          ctx.beginPath(); ctx.arc(x, y, j ? lw * 0.9 : lw * 1.5, 0, 6.283); ctx.fill();
        }
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  function draw() {
    if (!geo) return;
    const t = elapsed;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);
    const fade = ease(t / 0.8);
    stars.forEach(s => {
      const a = (0.3 + 0.6 * s.z) * (0.65 + 0.35 * Math.sin(t * s.sp + s.ph)) * fade;
      ctx.fillStyle = s.warm ? `rgba(${GOLD},${a})` : `rgba(${IVORY},${a})`;
      const x = (s.x + px * s.z * 12 + W) % W, y = (s.y + py * s.z * 8 + H) % H;
      ctx.fillRect(x, y, s.r * 1.4, s.r * 1.4);
    });
    const kO = clamp((t - T_ORBIT) / 1.4), kS = clamp((t - T_SPHERE) / 1.0);
    drawSky(t, kO);
    ring('back', kO);
    drawOrrery(t, kO, kS);
    const k = ease((t - T_TRACE) / TRACE_DUR);
    drawTrace(t, k);
    ring('front', kO);
    if (hudTrace) {
      const pct = Math.round(k * 100);
      hudTrace.textContent = pct >= 100 ? 'LOCKED' : String(pct).padStart(2, '0') + '%';
    }
  }

  function step(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const paused = art.classList.contains('motion-paused');
    px += (mx - px) * 0.05; py += (my - py) * 0.05;
    if (!paused) {
      elapsed += dt;
      if (elapsed > T_TRACE + TRACE_DUR) {
        if (elapsed > nextPulse) {
          pulses.push({ seg: Math.floor(Math.random() * STROKES.length), u: 0, v: rnd(0.7, 1.1) });
          nextPulse = elapsed + rnd(0.5, 1.2);
        }
        pulses.forEach(p => p.u += dt * p.v);
        pulses = pulses.filter(p => p.u < 1.15);
      }
      if (hudCoord && (hudTick += dt) > 0.25) {
        hudTick = 0;
        const ra = 34 + px * 3, dec = 30 + py * 4;
        hudCoord.textContent = `RA 05h${String(Math.floor(ra)).padStart(2, '0')}m${String(Math.floor((ra % 1) * 60)).padStart(2, '0')}s · DEC +22°${String(Math.floor(dec)).padStart(2, '0')}′`;
      }
    }
    draw();
    if (onScreen && !document.hidden && !(paused && Math.abs(mx - px) < 0.002 && Math.abs(my - py) < 0.002)) loop();
  }
  const loop = () => { if (!raf) raf = requestAnimationFrame(step); };

  art.addEventListener('pointermove', e => {
    if (reduce) return;
    const r = art.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    last = performance.now(); loop();
  });
  art.addEventListener('pointerleave', () => { mx = 0; my = 0; loop(); });
  new MutationObserver(() => { last = performance.now(); loop(); }).observe(art, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { last = performance.now(); loop(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; last = performance.now(); if (onScreen) loop(); }).observe(art);
  if ('ResizeObserver' in window) new ResizeObserver(() => { layout(); loop(); }).observe(art);
  else addEventListener('resize', () => { layout(); loop(); });

  layout();
  if (!reduce) loop();
})();
