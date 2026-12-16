/* 本機 Canvas 粒子：暖色星塵、花瓣、游標拖尾與點擊煙花。 */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 640px)');
  const background = document.createElement('canvas');
  const foreground = document.createElement('canvas');
  background.id = 'particle-sky'; foreground.id = 'particle-touch';
  for (const canvas of [background, foreground]) {
    canvas.className = 'particle-canvas'; canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
  }
  const back = background.getContext('2d'), front = foreground.getContext('2d');
  if (!back || !front) return;
  const colors = ['#d889a5', '#e3a445', '#cba0c0', '#e5ae9a'];
  const glows = colors.map(color => {
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    const ctx = sprite.getContext('2d');
    const halo = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    halo.addColorStop(0, color + 'a0'); halo.addColorStop(.2, color + '60'); halo.addColorStop(1, color + '00');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, 64, 64); return sprite;
  });
  let width = 0, height = 0, dust = [], sparks = [], frameId = 0, previous = 0, lastPointer = 0;
  const pointer = { x: -1000, y: -1000 };
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, compact.matches ? 1.25 : 1.5);
    for (const [canvas, ctx] of [[background, back], [foreground, front]]) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const count = compact.matches ? 28 : Math.min(72, Math.max(42, Math.round(width * height / 18000)));
    dust = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width, y: Math.random() * height,
      radius: i % 8 === 0 ? 5 + Math.random() * 3 : 1.5 + Math.random() * 2,
      vx: (Math.random() - .5) * 8, vy: -7 - Math.random() * 12,
      phase: Math.random() * Math.PI * 2, spin: (Math.random() - .5) * .5,
      color: i % colors.length, kind: i % 8 === 0 ? 'petal' : i % 3 === 0 ? 'star' : 'dot'
    }));
  }
  function shape(ctx, kind, size) {
    ctx.beginPath();
    if (kind === 'petal') {
      ctx.moveTo(0, -size); ctx.bezierCurveTo(size * 1.3, -size * .5, size * .8, size, 0, size); ctx.bezierCurveTo(-size, size * .3, -size * .5, -size * .8, 0, -size);
    } else if (kind === 'heart') {
      ctx.moveTo(0, size); ctx.bezierCurveTo(-size * 2, -size * .3, -size, -size * 1.5, 0, -size * .4); ctx.bezierCurveTo(size, -size * 1.5, size * 2, -size * .3, 0, size);
    } else if (kind === 'star') {
      ctx.moveTo(0, -size); ctx.lineTo(size * .25, -size * .25); ctx.lineTo(size, 0); ctx.lineTo(size * .25, size * .25); ctx.lineTo(0, size); ctx.lineTo(-size * .25, size * .25); ctx.lineTo(-size, 0); ctx.lineTo(-size * .25, -size * .25); ctx.closePath();
    } else ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  }
  function draw(time) {
    frameId = requestAnimationFrame(draw);
    if (time - previous < (compact.matches ? 33 : 24)) return;
    const dt = Math.min((time - previous) / 1000 || .025, .06); previous = time;
    back.clearRect(0, 0, width, height); front.clearRect(0, 0, width, height);
    for (const p of dust) {
      p.x += (p.vx + Math.sin(time / 2600 + p.phase) * 8) * dt; p.y += p.vy * dt;
      if (p.y < -25) { p.y = height + 20; p.x = Math.random() * width; }
      if (p.x < -25) p.x = width + 20; if (p.x > width + 25) p.x = -20;
      const alpha = .2 + (Math.sin(time / 1700 + p.phase) + 1) * .15;
      back.globalAlpha = alpha;
      if (p.kind !== 'petal') back.drawImage(glows[p.color], p.x - p.radius * 5, p.y - p.radius * 5, p.radius * 10, p.radius * 10);
      back.save(); back.translate(p.x, p.y); back.rotate(p.phase + time / 1000 * p.spin); back.fillStyle = colors[p.color]; shape(back, p.kind, p.radius); back.restore();
      const distance = Math.hypot(p.x - pointer.x, p.y - pointer.y);
      if (!compact.matches && distance < 115) {
        back.globalAlpha = (1 - distance / 115) * .17; back.strokeStyle = colors[p.color]; back.lineWidth = .7;
        back.beginPath(); back.moveTo(p.x, p.y); back.lineTo(pointer.x, pointer.y); back.stroke();
      }
    }
    sparks = sparks.filter(p => p.life > 0);
    for (const p of sparks) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
      const alpha = Math.max(0, p.life / p.duration);
      front.globalAlpha = alpha * .85;
      front.drawImage(glows[p.color], p.x - p.size * 4, p.y - p.size * 4, p.size * 8, p.size * 8);
      front.save(); front.translate(p.x, p.y); front.rotate(p.rotation + (1 - alpha) * 2); front.fillStyle = colors[p.color]; shape(front, p.kind, p.size * (.4 + alpha * .6)); front.restore();
    }
    back.globalAlpha = front.globalAlpha = 1;
  }
  function addSpark(x, y, burst, i) {
    const duration = burst ? 1.1 + Math.random() * .6 : .65;
    const angle = Math.PI * 2 * i / 18 + Math.random() * .3;
    const speed = 35 + Math.random() * 90;
    sparks.push({ x, y, vx: burst ? Math.cos(angle) * speed : (Math.random() - .5) * 15, vy: burst ? Math.sin(angle) * speed - 25 : -20 - Math.random() * 15,
      gravity: burst ? 45 : 5, size: burst ? 3 + Math.random() * 4 : 2 + Math.random() * 2,
      color: i % colors.length, kind: burst && i % 5 === 0 ? 'heart' : i % 2 === 0 ? 'star' : 'dot', rotation: Math.random() * 2, life: duration, duration });
    if (sparks.length > (compact.matches ? 65 : 110)) sparks.shift();
  }
  function burst(x, y) {
    if (reduced.matches || document.hidden || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const count = compact.matches ? 12 : 18;
    for (let i = 0; i < count; i++) addSpark(x, y, true, i);
  }
  window.OrbitParticles = { burst };
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || document.hidden) return;
    pointer.x = event.clientX; pointer.y = event.clientY;
    const now = performance.now(); if (now - lastPointer < 45) return; lastPointer = now;
    addSpark(pointer.x, pointer.y, false, Math.floor(now / 45));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1000; });
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.memory,.star-button,input,.music-panel')) return;
    burst(event.clientX, event.clientY);
  }, { passive: true });
  function sync() {
    cancelAnimationFrame(frameId); frameId = 0; previous = 0;
    if (reduced.matches || document.hidden) {
      back.clearRect(0, 0, width, height); front.clearRect(0, 0, width, height); sparks = []; return;
    }
    frameId = requestAnimationFrame(draw);
  }
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 120); }, { passive: true });
  reduced.addEventListener('change', sync); document.addEventListener('visibilitychange', sync);
  resize(); sync();
})();
