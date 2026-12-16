(() => {
  'use strict';
  const c = window.BIRTHDAY;
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const previewMode = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || new URLSearchParams(location.search).get('preview') === '1';
  if (previewMode) {
    // 只清理本網站的互動記錄，不影響同一來源上的其他資料。
    try { Object.keys(localStorage).filter(key => key.startsWith('little-orbit:')).forEach(key => localStorage.removeItem(key)); } catch { /* 儲存被停用時仍以全新狀態開始 */ }
  }
  const storageKey = 'little-orbit:' + c.name + ':' + c.date + ':' + (c.edition || 'preview');
  let state = { finished: false, stars: [], memories: [], wish: '', blown: false };
  try { const saved = !previewMode && JSON.parse(localStorage.getItem(storageKey)); if (saved && typeof saved === 'object') state = { ...state, ...saved }; } catch { /* 私密模式仍可完整體驗 */ }
  // 燭火是當次互動狀態，舊記錄不應讓重新開啟的生日蛋糕失去火焰。
  state.blown = false;
  state.stars = Array.isArray(state.stars) ? state.stars.filter(n => Number.isInteger(n) && n >= 0 && n < 10) : [];
  state.memories = Array.isArray(state.memories) ? state.memories.filter(n => Number.isInteger(n) && n >= 0 && n < c.memories.length) : [];
  const persist = () => { if (previewMode) return; try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* 儲存不可用時保留本次體驗 */ } };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let furthest = state.finished ? 4 : 0;
  document.title = `給 ${c.name} 的生日星際郵包`;
  all('[data-name]').forEach(el => el.textContent = c.name);
  all('[data-date]').forEach(el => el.textContent = c.date);
  $('.postmark').textContent = 'SPECIAL DELIVERY / ' + c.date;
  $('#salutation').textContent = c.salutation;
  $('#signature').textContent = '來自 ' + c.sender;
  $('#card-signature').textContent = '來自 ' + c.sender;
  $('#last-line').textContent = c.lastLine;
  $('#card-quote').textContent = c.cardQuote;
  $('#envelope-surprise').textContent = c.easterEggs?.envelope || '';
  $('#all-stars-surprise').textContent = c.easterEggs?.allStars || '';
  $('#signature-surprise').textContent = c.easterEggs?.signature || '';
  $('#signature').addEventListener('click', () => {
    const reveal = $('#signature-surprise').hidden;
    $('#signature-surprise').hidden = !reveal;
    $('#signature').setAttribute('aria-expanded', String(reveal));
    if (reveal) { sparkleAt($('#signature')); celebrate(); }
  });
  c.letter.forEach(text => { const p = document.createElement('p'); p.textContent = text; $('#letter-body').append(p); });
  $('#return-letter').hidden = !state.finished;
  $('#wish').value = typeof state.wish === 'string' ? state.wish : '';

  const labels = ['郵包', '回憶', '許願', '祝福', '來信'];
  labels.forEach((label, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', label); button.title = label;
    button.addEventListener('click', () => go(i)); $('#steps').append(button);
  });
  function updateSteps() {
    all('#steps button').forEach((button, i) => { button.classList.toggle('active', i === current); button.disabled = i > furthest; if (i === current) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current'); });
  }
  function go(index) {
    current = index; furthest = Math.max(furthest, index);
    all('.scene').forEach((el, i) => el.hidden = i !== index);
    updateSteps();
    if (index > 0 && !$('#music-panel').hidden) setPlayerMinimized(true);
    if (index === 4) { state.finished = true; persist(); $('#return-letter').hidden = false; }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const heading = $(`#scene-${index} h2`); if (heading) heading.focus({ preventScroll: true });
  }
  $('#open').addEventListener('click', () => go(1));
  $('#envelope').addEventListener('click', () => go(1));
  $('.brand').addEventListener('click', e => { e.preventDefault(); go(0); });
  $('#return-letter').addEventListener('click', () => go(3));
  all('[data-next]').forEach(el => el.addEventListener('click', () => go(Number(el.dataset.next))));
  function updateMemoryProgress() { $('#memory-progress').textContent = `已打開 ${state.memories.length} / ${c.memories.length} 顆回憶星星 · 不用全部點完也可以繼續`; }
  c.memories.forEach((memory, index) => {
    const button = document.createElement('button'); button.className = 'memory';
    const image = document.createElement('img'); image.src = memory.image; image.alt = memory.alt; image.width = 600; image.height = 400;
    if (memory.fit === 'contain') image.classList.add('memory-photo');
    image.addEventListener('error', () => { if (!image.dataset.fallback) { image.dataset.fallback = 'true'; image.src = './assets/memory-1.svg'; } });
    const label = document.createElement('span'); label.className = 'memory-label'; label.textContent = memory.label;
    const heading = document.createElement('span'); heading.className = 'memory-heading'; heading.append(document.createTextNode(memory.title));
    const star = document.createElement('b'); star.textContent = '✧'; star.setAttribute('aria-hidden', 'true'); heading.append(star);
    const copy = document.createElement('span'); copy.className = 'memory-copy'; copy.textContent = memory.text; copy.id = `memory-copy-${index}`;
    button.setAttribute('aria-controls', copy.id);
    const cover = document.createElement('span'); cover.className = 'memory-cover';
    const coverNumber = document.createElement('span'); coverNumber.className = 'memory-cover-number'; coverNumber.textContent = `CHAPTER ${String(index + 1).padStart(2, '0')}`;
    const coverStar = document.createElement('span'); coverStar.className = 'memory-cover-star'; coverStar.textContent = '✧';
    const coverTitle = document.createElement('span'); coverTitle.className = 'memory-cover-title'; coverTitle.textContent = memory.title;
    const coverHint = document.createElement('span'); coverHint.className = 'memory-cover-hint'; coverHint.textContent = '輕點翻開這一頁 ↗';
    cover.append(coverNumber, coverStar, coverTitle, coverHint);
    const page = document.createElement('span'); page.className = 'memory-page'; page.id = `memory-page-${index}`;
    page.append(image, label, heading, copy); button.setAttribute('aria-controls', page.id);
    function render(open) {
      button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-label', `${open ? '合上' : '翻開'}「${memory.title}」回憶頁`);
      cover.setAttribute('aria-hidden', String(open)); page.setAttribute('aria-hidden', String(!open)); star.textContent = open ? '✦' : '✧';
    }
    render(state.memories.includes(index));
    button.addEventListener('click', () => { const open = button.getAttribute('aria-expanded') !== 'true'; render(open); if (open) sparkleAt(button); if (open && !state.memories.includes(index)) { state.memories.push(index); persist(); } updateMemoryProgress(); });
    button.append(page, cover); $('#memories').append(button);
  });
  updateMemoryProgress();
  function renderCandle() { $('#scene-2').classList.toggle('blown', state.blown); $('#blow').hidden = state.blown; $('#after-wish').hidden = !state.blown; $('#wish-response').hidden = !state.blown; $('.cake-stage').setAttribute('aria-label', state.blown ? '生日蠟燭已熄滅，願望已許好' : '一塊有生日蠟燭的小蛋糕'); }
  renderCandle();
  $('#wish').addEventListener('input', e => { state.wish = e.target.value; persist(); });
  $('#blow').addEventListener('click', () => { state.blown = true; persist(); renderCandle(); celebrate(); $('#after-wish').focus({ preventScroll: true }); });
  const positions = [[10,61.8],[22,27.9],[37,45],[48,16.2],[60,40.3],[73,19.1],[90,47.4],[78,77.9],[54,75.6],[30,82.9]];
  positions.forEach(([x, y], index) => {
    const button = document.createElement('button'); button.className = 'star-button'; button.style.left = x + '%'; button.style.top = y + '%';
    button.append(document.createTextNode(index === 9 ? '✺' : '✦'));
    const number = document.createElement('span'); number.textContent = String(index + 1).padStart(2, '0'); button.append(number);
    button.setAttribute('aria-label', `第 ${index + 1} 顆星，查看祝福`); button.setAttribute('aria-pressed', String(state.stars.includes(index)));
    button.addEventListener('click', () => {
      const isNew = !state.stars.includes(index);
      if (isNew) { state.stars.push(index); persist(); }
      all('.star-button').forEach(el => el.classList.remove('selected')); button.classList.add('selected'); button.setAttribute('aria-pressed', 'true');
      sparkleAt(button);
      if (!reduced.matches) button.animate([{ transform: 'translate(-50%,-50%) scale(.8)' }, { transform: 'translate(-50%,-50%) scale(1.35)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 520, easing: 'ease-out' });
      $('#star-number').textContent = number.textContent; $('#star-message').textContent = c.wishes[index] || '願你新的一歲，平安快樂。';
      if (!reduced.matches) $('.star-message').animate([{ opacity: .3, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 400 });
      updateStarProgress(); if (isNew && state.stars.length === 10) celebrate();
    }); $('#constellation').append(button);
  });
  function updateStarProgress() { $('#star-progress').textContent = state.stars.length === 10 ? '10 / 10 顆星都亮了，這片星空屬於你。' : `已點亮 ${state.stars.length} / 10 顆星 · 點一顆，亮一顆`; $('#constellation').classList.toggle('all-lit', state.stars.length === 10); $('#all-stars-surprise').hidden = state.stars.length !== 10; }
  updateStarProgress(); updateSteps();
  $('#reveal').addEventListener('click', () => { $('#reveal').hidden = true; $('#last-line').hidden = false; celebrate(); });
  $('#replay').addEventListener('click', () => {
    // 重播只重置展示狀態，不刪除願望與已收藏的祝福。
    state.blown = false; persist(); renderCandle(); $('#reveal').hidden = false; $('#last-line').hidden = true; go(0);
  });
  $('#show-card').addEventListener('click', () => $('#card-dialog').showModal());
  $('#close-card').addEventListener('click', () => $('#card-dialog').close());
  $('#card-dialog').addEventListener('click', e => { if (e.target === $('#card-dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } });

  // 紀念卡直接由本機 Canvas 輸出，沒有網路圖片或個人願望。
  $('#save-card').addEventListener('click', () => {
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1440;
    const ctx = canvas.getContext('2d'); if (!ctx) { $('#card-dialog').showModal(); return; }
    ctx.fillStyle = '#fff4f1'; ctx.fillRect(0, 0, 1080, 1440);
    const gradient = ctx.createRadialGradient(540, 450, 0, 540, 450, 700); gradient.addColorStop(0, '#f7d1da'); gradient.addColorStop(1, '#fff7ef'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1440);
    ctx.strokeStyle = '#d5a2b4'; ctx.lineWidth = 2; ctx.strokeRect(60, 60, 960, 1320); ctx.textAlign = 'center'; ctx.fillStyle = '#ad526d'; ctx.font = '20px sans-serif'; ctx.fillText('A LITTLE BIRTHDAY KEEPSAKE', 540, 170);
    ctx.font = '160px Georgia'; ctx.fillText('✧', 540, 420); ctx.fillStyle = '#704a55';
    let size = 70; const title = `生日快樂，${c.name}`; do { ctx.font = `${size}px "Microsoft JhengHei", sans-serif`; size -= 2; } while (ctx.measureText(title).width > 850 && size > 24); ctx.fillText(title, 540, 585);
    ctx.fillStyle = '#8a6874'; ctx.font = '34px "Microsoft JhengHei", sans-serif';
    let y = 705;
    c.cardQuote.split('\n').forEach(paragraph => { let line = ''; for (const char of paragraph) { if (ctx.measureText(line + char).width > 800 && line) { ctx.fillText(line, 540, y); y += 60; line = char; } else line += char; } ctx.fillText(line, 540, y); y += 60; });
    ctx.fillStyle = '#ad526d'; ctx.font = '38px Georgia'; ctx.fillText('✦   ·   ✧   ·   ✦   ·   ✧   ·   ✦', 540, 1000); ctx.fillText('✧   ·   ✦   ·   ✧   ·   ✦   ·   ✧', 540, 1070);
    ctx.font = '28px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#704a55'; ctx.fillText('來自 ' + c.sender, 540, 1210, 840); ctx.font = '22px sans-serif'; ctx.fillStyle = '#98747b'; ctx.fillText(c.date, 540, 1270);
    canvas.toBlob(blob => {
      if (!blob) { $('#card-dialog').showModal(); return; }
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'birthday-keepsake.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      $('#save-status').textContent = '紀念卡已準備好。若瀏覽器沒有下載，點「看看紀念卡」後截圖即可。';
    }, 'image/png');
  });

  let audio = null, soundOn = false, hasPlayed = false;
  function setPlayerMinimized(minimized) {
    $('#music-panel').classList.toggle('minimized', minimized);
    $('#minimize-music').setAttribute('aria-expanded', String(!minimized));
    $('#minimize-music').setAttribute('aria-label', minimized ? '展開播放器' : '收起播放器');
    $('#minimize-music').textContent = minimized ? '▢' : '−';
  }
  function stopSound() {
    soundOn = false; hasPlayed = false;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
    $('#music-player').replaceChildren(); $('#music-panel').hidden = true;
    $('#sound').setAttribute('aria-pressed', 'false'); $('#sound span').textContent = '開啟生日歌';
    $('#sound').title = '開啟生日歌播放器'; $('#music-hint').hidden = true;
  }
  function renderPlayback() {
    const playing = audio && !audio.paused && !audio.ended;
    $('#play-music').hidden = !!playing;
    $('#toggle-music').textContent = playing ? 'Ⅱ' : '▶';
    $('#toggle-music').setAttribute('aria-label', playing ? '暫停生日歌' : '播放生日歌');
    $('#music-status').textContent = playing ? 'happy birthday. — 8bite · 正在播放' : '點播放鍵，讓生日歌陪你拆開心意。';
  }
  async function playMusic() {
    if (!soundOn || !audio) return;
    const track = audio; track.muted = false;
    try { await track.play(); }
    catch {
      if (audio !== track || !soundOn || track.error) return;
      renderPlayback(); $('#music-status').textContent = '瀏覽器需要你點一下播放，才會開啟聲音。';
    }
  }
  function startSound() {
    if (soundOn) return;
    const music = c.music || {};
    soundOn = true; hasPlayed = false;
    $('#sound').setAttribute('aria-pressed', 'true'); $('#sound span').textContent = '關閉生日歌';
    $('#sound').title = '關閉生日歌播放器';
    $('#music-panel').hidden = false; setPlayerMinimized(false);
    const track = document.createElement('video');
    audio = track; track.id = 'birthday-video'; track.controls = true; track.playsInline = true;
    track.loop = true; track.autoplay = true; track.preload = 'auto'; track.volume = .45; track.muted = false;
    track.src = music.videoSrc || './assets/birthday-happy-birthday.mp4';
    track.setAttribute('aria-label', music.title || '生日歌影片');
    $('#music-player').append(track);
    $('#music-link').href = music.sourceUrl || 'https://www.bilibili.com/video/BV1N4BiY1EjS/';
    renderPlayback();
    track.addEventListener('playing', () => { if (audio !== track || !soundOn) return; hasPlayed = true; renderPlayback(); });
    track.addEventListener('pause', () => { if (audio === track && soundOn) renderPlayback(); });
    track.addEventListener('error', () => { if (audio === track && soundOn) $('#music-status').textContent = '影片暫時無法讀取，可點下方連結觀看原影片。'; });
    playMusic();
  }
  $('#sound').addEventListener('click', () => soundOn ? stopSound() : startSound());
  $('#close-music').addEventListener('click', stopSound);
  $('#play-music').addEventListener('click', playMusic);
  $('#toggle-music').addEventListener('click', () => { if (!audio) return; audio.paused ? playMusic() : audio.pause(); });
  $('#minimize-music').addEventListener('click', () => setPlayerMinimized(!$('#music-panel').classList.contains('minimized')));
  function resumeOnGesture(event) {
    if (!soundOn || hasPlayed || !audio || event.target.closest('#sound,#close-music,.music-panel')) return;
    playMusic();
  }
  document.addEventListener('pointerdown', resumeOnGesture, { passive: true });
  document.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') resumeOnGesture(event); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && audio && soundOn) audio.pause(); });
  startSound();
  go(1);
  function sparkleAt(element) {
    if (reduced.matches) return;
    const rect = element.getBoundingClientRect();
    window.OrbitParticles?.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
  let celebrationFrame;
  function celebrate() {
    if (reduced.matches) return;
    const canvas = $('#confetti'), ctx = canvas.getContext('2d'); if (!ctx) return;
    cancelAnimationFrame(celebrationFrame); const w = innerWidth, h = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = w * dpr; canvas.height = h * dpr; ctx.scale(dpr, dpr);
    const colors = ['#cf87a0', '#edb6bd', '#e9b18d', '#c6a0c1'];
    const particles = Array.from({ length: 85 }, () => ({ x: w / 2, y: h * .52, vx: (Math.random() - .5) * 11, vy: -Math.random() * 10 - 3, size: Math.random() * 4 + 2, color: colors[Math.floor(Math.random() * colors.length)] }));
    const start = performance.now(); let previous = start;
    function frame(time) { const dt = Math.min((time - previous) / 16.67, 2); previous = time; ctx.clearRect(0, 0, w, h); ctx.globalAlpha = Math.max(0, 1 - (time - start) / 2700); for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .1 * dt; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size * .5); } if (time - start < 2700) celebrationFrame = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h); }
    celebrationFrame = requestAnimationFrame(frame);
  }
})();
