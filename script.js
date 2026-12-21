const canvas = document.getElementById('hex-canvas');
const ctx = canvas.getContext('2d');

let width = 0;
let height = 0;
let dpr = 1;

// Радиус круга подсветки под курсором — 50 пикселей
const SPOTLIGHT_RADIUS = 150;

const mouse = {
  x: -9999,
  y: -9999
};

// Геометрия фоновых золотых сот
const HEX_RADIUS = 28;
const HEX_WIDTH = Math.sqrt(3) * HEX_RADIUS;
const HEX_HEIGHT = 2 * HEX_RADIUS;
const VERT_DIST = HEX_HEIGHT * 0.75;

const slots = document.querySelectorAll('.hex-slot');

function resizeCanvas() {
  // Адаптация под Retina / HiDPI дисплеи
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  width = window.innerWidth;
  height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawHexagon(cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
}

function render() {
  // Полностью чёрный фон всего окна
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Проявление золотых сот в круге 50px с мягким градиентом к краю
  if (mouse.x > -SPOTLIGHT_RADIUS && mouse.y > -SPOTLIGHT_RADIUS) {
    ctx.save();

    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, SPOTLIGHT_RADIUS, 0, Math.PI * 2);
    ctx.clip();

    const startRow = Math.floor((mouse.y - SPOTLIGHT_RADIUS) / VERT_DIST) - 1;
    const endRow = Math.ceil((mouse.y + SPOTLIGHT_RADIUS) / VERT_DIST) + 1;
    const startCol = Math.floor((mouse.x - SPOTLIGHT_RADIUS) / HEX_WIDTH) - 1;
    const endCol = Math.ceil((mouse.x + SPOTLIGHT_RADIUS) / HEX_WIDTH) + 1;

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const offsetX = row % 2 !== 0 ? HEX_WIDTH / 2 : 0;
        const cx = col * HEX_WIDTH + offsetX;
        const cy = row * VERT_DIST;

        drawHexagon(cx, cy, HEX_RADIUS - 1);

        ctx.fillStyle = 'rgba(212, 175, 55, 0.16)';
        ctx.fill();

        ctx.lineWidth = 1.25;
        ctx.strokeStyle = '#ffd966';
        ctx.stroke();
      }
    }

    // Радиальный чёрный градиент от центра к границе круга 50px
    const edgeFade = ctx.createRadialGradient(
      mouse.x, mouse.y, SPOTLIGHT_RADIUS * 0.001,
      mouse.x, mouse.y, SPOTLIGHT_RADIUS
    );
    edgeFade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeFade.addColorStop(0.5, 'rgba(0, 0, 0, 0.8)');
      edgeFade.addColorStop(1, 'rgba(0, 0, 0, 1)');

    ctx.fillStyle = edgeFade;
    ctx.fillRect(
      mouse.x - SPOTLIGHT_RADIUS,
      mouse.y - SPOTLIGHT_RADIUS,
      SPOTLIGHT_RADIUS * 2,
      SPOTLIGHT_RADIUS * 2
    );

    ctx.restore();
  }

  requestAnimationFrame(render);
}

// Движение курсора
document.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

document.addEventListener('mouseleave', () => {
  mouse.x = -9999;
  mouse.y = -9999;
});

// Поддержка сенсорных экранов
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
  }
}, { passive: true });

document.addEventListener('touchend', () => {
  mouse.x = -9999;
  mouse.y = -9999;
});

// ---------- Переход в раздел при нажатии на нижнюю соту ----------

const OPEN_DURATION = 1000; // длительность перехода, мс (1 секунда)
const warpDim = document.querySelector('.warp__dim');
const warpGlow = document.querySelector('.warp__glow');
const burstCanvas = document.getElementById('burst-canvas');
const burstCtx = burstCanvas.getContext('2d');

let transitioning = false;
let particles = [];

function sizeBurstCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  burstCanvas.width = Math.floor(window.innerWidth * ratio);
  burstCanvas.height = Math.floor(window.innerHeight * ratio);
  burstCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawParticleHex(x, y, r, rot) {
  burstCtx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (Math.PI / 3) * i;
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) burstCtx.moveTo(px, py);
    else burstCtx.lineTo(px, py);
  }
  burstCtx.closePath();
}

function spawnParticle(rect, progress, U) {
  // Вылетают с поверхности соты в разные стороны
  const ox = (Math.random() - 0.5) * rect.width * 0.7;
  const oy = (Math.random() - 0.5) * rect.height * 0.5;
  const angle = Math.atan2(oy, ox) + rand(-0.5, 0.5);
  const speed = rand(120, 420) * (0.5 + progress) * Math.max(U, 0.6);
  particles.push({
    x: rect.left + rect.width / 2 + ox,
    y: rect.top + rect.height / 2 + oy,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: rand(5, 15), // размер маленькой соты: от 5 до 15 px
    rot: rand(0, Math.PI),
    vr: rand(-3, 3),
    life: rand(1, 2),
    age: 0
  });
}

function openSection(card, href) {
  if (transitioning || !href) return;
  transitioning = true;
  dismissSwarm();

  const duration = OPEN_DURATION;

  card.classList.add('is-expanded', 'is-opening');
  document.body.classList.add('is-opening');

  // Итоговая геометрия раскрытой соты (она растёт от основания слота)
  const U = getU();
  const slotRect = card.parentElement.getBoundingClientRect();
  const finalW = 450 * U;
  const finalH = finalW / 0.8660254;
  const cx = slotRect.left + slotRect.width / 2;
  const cy = slotRect.bottom - finalH / 2;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dx = vw / 2 - cx;
  const dy = vh / 2 - cy;
  // Во сколько раз нужно увеличить соту, чтобы она закрыла весь экран
  const S = Math.max(vw / finalW, (2 * vh) / finalH) * 1.2;

  // Сота плавно увеличивается и «приближается» к пользователю
  card.animate(
    [
      { transform: 'translateX(-50%) translate(0px, 0px) scale(1)' },
      { transform: `translateX(-50%) translate(${dx}px, ${dy}px) scale(${S})` }
    ],
    { duration, easing: 'cubic-bezier(0.55, 0.05, 0.85, 0.45)', fill: 'forwards' }
  );

  // Фон затемняется
  warpDim.animate(
    [{ opacity: 0 }, { opacity: 0.85, offset: 0.6 }, { opacity: 1 }],
    { duration, easing: 'ease-in', fill: 'forwards' }
  );

  // Свечение от соты
  const R = Math.max(vw, vh) * 0.9;
  Object.assign(warpGlow.style, {
    left: `${cx}px`,
    top: `${cy}px`,
    width: `${R * 2}px`,
    height: `${R * 2}px`,
    margin: `${-R}px 0 0 ${-R}px`
  });
  warpGlow.animate(
    [
      { opacity: 0, transform: 'translate(0px, 0px) scale(0.25)' },
      { opacity: 1, transform: `translate(${dx * 0.5}px, ${dy * 0.5}px) scale(0.8)`, offset: 0.5 },
      { opacity: 1, transform: `translate(${dx}px, ${dy}px) scale(1.3)` }
    ],
    { duration, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'forwards' }
  );

  // Вылетающие маленькие соты
  sizeBurstCanvas();
  particles = [];
  const t0 = performance.now();
  let last = t0;
  let spawnAcc = 0;

  function frame(now) {
    const elapsed = now - t0;
    const progress = clamp(elapsed / duration, 0, 1);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    const rect = card.getBoundingClientRect();

    if (progress < 0.97) {
      spawnAcc += (30 + 110 * progress) * dt;
      while (spawnAcc >= 1 && particles.length < 420) {
        spawnAcc -= 1;
        spawnParticle(rect, progress, U);
      }
    }

    burstCtx.clearRect(0, 0, vw, vh);
    particles = particles.filter((p) => p.age < p.life);
    particles.forEach((p) => {
      p.age += dt;
      p.vx *= 1 + dt * 0.9;
      p.vy *= 1 + dt * 0.9;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      const t = p.age / p.life;
      const alpha = Math.min(1, p.age / 0.12) * (1 - clamp((t - 0.55) / 0.45, 0, 1));
      p.alpha = alpha;
      drawParticleHex(p.x, p.y, p.size / 2, p.rot);
      burstCtx.fillStyle = `rgba(212, 175, 55, ${(0.35 * alpha).toFixed(3)})`;
      burstCtx.fill();
      burstCtx.lineWidth = 1;
      burstCtx.strokeStyle = `rgba(255, 215, 110, ${alpha.toFixed(3)})`;
      burstCtx.stroke();
    });

    if (elapsed >= duration) {
      // Передаём летящие соты на страницу раздела: там они продолжат лететь и растворятся
      try {
        sessionStorage.setItem(
          'hiveBurst',
          JSON.stringify({
            t: Date.now(),
            particles: particles.map((q) => ({
              x: q.x, y: q.y, vx: q.vx, vy: q.vy, size: q.size, rot: q.rot, vr: q.vr, alpha: q.alpha || 0
            }))
          })
        );
      } catch (err) {}
      window.location.href = href;
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Раскрытие центральных сот при наведении, переход при нажатии
slots.forEach((slot) => {
  const card = slot.querySelector('.hex-card');

  card.addEventListener('mouseenter', () => {
    if (transitioning) return;
    card.classList.add('is-expanded');
  });

  card.addEventListener('mouseleave', () => {
    if (transitioning) return;
    card.classList.remove('is-expanded');
  });

  card.addEventListener('focus', () => {
    if (transitioning) return;
    card.classList.add('is-expanded');
  });

  card.addEventListener('blur', () => {
    if (transitioning) return;
    card.classList.remove('is-expanded');
  });

  card.addEventListener('click', (e) => {
    e.preventDefault();
    openSection(card, card.dataset.href);
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openSection(card, card.dataset.href);
    }
  });
});

// Возврат кнопкой «Назад»: страница восстанавливается из кэша в состоянии перехода, поэтому перезагружаем её
window.addEventListener('pageshow', (e) => {
  if (e.persisted) window.location.reload();
});

window.addEventListener('resize', resizeCanvas);

resizeCanvas();
render();


/* =====================================================================
   ПЧЁЛЫ: появляются и жужжат при наведении на соту с логотипом
   ===================================================================== */

// Максимум пчёл одновременно
const MAX_BEES = 7;

// Если в index.html нет слоя #bees, создаём его сами
let beesLayer = document.getElementById('bees');
if (!beesLayer) {
  beesLayer = document.createElement('div');
  beesLayer.id = 'bees';
  beesLayer.setAttribute('aria-hidden', 'true');
  (document.querySelector('.viewport') || document.body).appendChild(beesLayer);
}
const headerEl = document.querySelector('.hex-header');
const headerHit = document.querySelector('.hex-header__border');

// Общие градиенты для всех пчёл (создаются один раз)
function ensureBeeDefs() {
  if (document.getElementById('bee-defs')) return;
  const wrap = document.createElement('div');
  wrap.id = 'bee-defs';
  wrap.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  wrap.innerHTML = `
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id="beeAbd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffd860"/>
          <stop offset="0.45" stop-color="#eaa416"/>
          <stop offset="1" stop-color="#8a5600"/>
        </linearGradient>
        <radialGradient id="beeThorax" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stop-color="#d9a64a"/>
          <stop offset="0.6" stop-color="#8d6521"/>
          <stop offset="1" stop-color="#3b2808"/>
        </radialGradient>
        <radialGradient id="beeEye" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#6a4a2a"/>
          <stop offset="0.5" stop-color="#2a1a0c"/>
          <stop offset="1" stop-color="#0c0804"/>
        </radialGradient>
        <clipPath id="beeAbdClip"><path d="M4 32 C8 25 20 21 34 22 L46 24 L46 40 L34 42 C20 43 8 39 4 32 Z"/></clipPath>
      </defs>
    </svg>`;
  document.body.appendChild(wrap);
}
ensureBeeDefs();

// Пчела смотрит вправо, вид сбоку: брюшко с полосами, мохнатая грудка, голова с глазом, ножки и крылья
const BEE_SVG = `
<svg viewBox="0 0 80 56" aria-hidden="true">
  <g stroke="#1c1408" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M49 39 L44 48 L46 53"/>
    <path d="M53 40 L52 49 L55 53"/>
    <path d="M57 38 L61 46 L65 49"/>
  </g>
  <path class="bee__ghost" d="M50 24 C47 10 38 3 26 6 C29 15 38 22 50 25 Z" transform="rotate(-10 50 24)"/>
  <path class="bee__ghost" d="M50 24 C47 10 38 3 26 6 C29 15 38 22 50 25 Z" transform="rotate(16 50 24)"/>
  <g class="bee__wing bee__wing--b">
    <path d="M50 25 C46 15 38 13 31 15 C34 21 41 25 50 26 Z" fill="rgba(230,242,255,0.5)" stroke="rgba(190,215,250,0.8)" stroke-width="0.6"/>
  </g>
  <g class="bee__wing">
    <path d="M50 24 C47 10 38 3 26 6 C29 15 38 22 50 25 Z" fill="rgba(235,245,255,0.55)" stroke="rgba(190,215,250,0.85)" stroke-width="0.6"/>
    <path d="M50 24 L29 8 M48 22 L36 6" stroke="rgba(140,170,215,0.5)" stroke-width="0.5" fill="none"/>
  </g>
  <path d="M4 32 C8 25 20 21 34 22 L46 24 L46 40 L34 42 C20 43 8 39 4 32 Z" fill="url(#beeAbd)"/>
  <g clip-path="url(#beeAbdClip)" fill="#1e1406">
    <path d="M13 18 Q16 32 13 46 L19 46 Q22 32 19 18 Z"/>
    <path d="M24 18 Q27 32 24 46 L31 46 Q34 32 31 18 Z"/>
    <path d="M36 18 Q39 32 36 46 L42 46 Q45 32 42 18 Z"/>
  </g>
  <path d="M4 32 C8 25 20 21 34 22 L46 24 L46 40 L34 42 C20 43 8 39 4 32 Z" fill="none" stroke="rgba(30,20,6,0.7)" stroke-width="0.8"/>
  <path d="M4.5 32 L0.5 32.4 L4.8 33.6 Z" fill="#1e1406"/>
  <ellipse cx="52" cy="31" rx="10.5" ry="10" fill="url(#beeThorax)"/>
  <ellipse cx="65" cy="32" rx="7" ry="7.5" fill="#1a1208"/>
  <ellipse cx="67" cy="30.5" rx="4.4" ry="5.4" fill="url(#beeEye)"/>
  <circle cx="68.4" cy="28.4" r="1.2" fill="rgba(255,255,255,0.85)"/>
  <path d="M69 25 Q72 18 77 16 M66 25 Q67 17 72 12" stroke="#1a1208" stroke-width="1" fill="none" stroke-linecap="round"/>
</svg>`;

const bees = [];
let targetBees = 0;
let spawnTimer = 0;
let beeRaf = 0;
let beeLastTime = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Тот же масштаб, что и --u в CSS
function getU() {
  return Math.min(window.innerHeight / 960, window.innerWidth / 620);
}

/* ---------- Звук жужжания (Web Audio, без файлов) ---------- */

let audioCtx = null;
let masterGain = null;
let userGestured = false;

function ensureAudio() {
  // Пока пользователь ничего не нажал, браузер не даст запустить звук
  if (!userGestured) return null;

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;

  if (!audioCtx) {
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.9;
    const comp = audioCtx.createDynamicsCompressor();
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Браузеры включают звук только после первого действия пользователя на странице
['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
  window.addEventListener(
    evt,
    () => {
      userGestured = true;
      ensureAudio();
    },
    { passive: true }
  );
});

function createBeeVoice() {
  const ctx = ensureAudio();
  if (!ctx) return null;

  const base = rand(175, 245);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc1.frequency.value = base;

  const osc2 = ctx.createOscillator();
  osc2.type = 'sawtooth';
  osc2.frequency.value = base * 1.012;

  // Лёгкое «подрагивание» высоты
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = rand(5, 9);
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 9;
  lfo.connect(lfoGain);
  lfoGain.connect(osc1.frequency);
  lfoGain.connect(osc2.frequency);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1000;
  filter.Q.value = 2;

  const gain = ctx.createGain();
  gain.gain.value = 0;

  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  if (pan) {
    gain.connect(pan);
    pan.connect(masterGain);
  } else {
    gain.connect(masterGain);
  }

  osc1.start();
  osc2.start();
  lfo.start();

  return { ctx, base, osc1, osc2, lfo, filter, gain, pan };
}

function updateBeeVoice(voice, x, speedNorm, level) {
  if (!voice) return;
  const t = voice.ctx.currentTime;
  const f = voice.base * (1 + speedNorm * 0.18);
  voice.gain.gain.setTargetAtTime(level * 0.045, t, 0.05);
  voice.osc1.frequency.setTargetAtTime(f, t, 0.08);
  voice.osc2.frequency.setTargetAtTime(f * 1.012, t, 0.08);
  if (voice.pan) {
    const p = clamp((x / window.innerWidth) * 2 - 1, -1, 1) * 0.8;
    voice.pan.pan.setTargetAtTime(p, t, 0.05);
  }
}

function destroyBeeVoice(voice) {
  if (!voice) return;
  const t = voice.ctx.currentTime;
  voice.gain.gain.setTargetAtTime(0, t, 0.03);
  voice.osc1.stop(t + 0.2);
  voice.osc2.stop(t + 0.2);
  voice.lfo.stop(t + 0.2);
  setTimeout(() => {
    voice.gain.disconnect();
    if (voice.pan) voice.pan.disconnect();
  }, 400);
}

/* ---------- Пчёлы ---------- */

const BEE_MAX_SPEED = 340;

function pickSwarmTarget(bee, rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const a = rand(0, Math.PI * 2);
  const r = 0.25 + 0.75 * Math.sqrt(Math.random());
  bee.tx = cx + Math.cos(a) * r * rect.width * 0.8;
  bee.ty = cy + Math.sin(a) * r * rect.height * 0.7;
  bee.retarget = rand(1.2, 2.4);
  bee.stateT = 0;
}

function pickLeaveTarget(bee, rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const a = Math.atan2(bee.y - cy, bee.x - cx) + rand(-0.6, 0.6);
  const far = Math.hypot(window.innerWidth, window.innerHeight);
  bee.tx = cx + Math.cos(a) * far;
  bee.ty = cy + Math.sin(a) * far;
}

function createBee() {
  const rect = headerEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'bee';
  el.innerHTML = BEE_SVG;
  beesLayer.appendChild(el);

  const bee = {
    el,
    x: rect.left + rect.width / 2 + rand(-10, 10),
    y: rect.top + rect.height / 2 + rand(-10, 10),
    vx: rand(-80, 80),
    vy: rand(-80, -20),
    tx: 0,
    ty: 0,
    retarget: 0,
    mode: 'swarm',     // swarm — кружит у соты, leave — улетает
    state: 'dart',     // dart — рывок к точке, hover — зависание на месте
    stateT: 0,
    hoverT: 0,
    age: 0,
    leaveT: 0,
    dir: 1,            // куда смотрит: 1 — вправо, -1 — влево
    flip: 1,           // сглаженный разворот
    pose: 0,           // 0 — летит, 1 — висит носом вверх
    pitch: 0,
    phase: rand(0, Math.PI * 2),
    weaveOff: rand(0, Math.PI * 2),
    speedK: rand(0.85, 1.15),
    voice: createBeeVoice()
  };
  pickSwarmTarget(bee, rect);
  bees.push(bee);
}

function removeBee(bee) {
  destroyBeeVoice(bee.voice);
  bee.el.remove();
  const i = bees.indexOf(bee);
  if (i !== -1) bees.splice(i, 1);
}

function beeLoop(now) {
  const dt = Math.min((now - beeLastTime) / 1000, 0.05);
  beeLastTime = now;

  const U = getU();
  const rect = headerEl.getBoundingClientRect();
  const margin = 100;

  bees.slice().forEach((b) => {
    const leaving = b.mode === 'leave';
    b.age += dt;
    b.stateT += dt;
    b.phase += dt * 10;

    const dx = b.tx - b.x;
    const dy = b.ty - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (leaving) {
      // Улетает по плавной дуге
      b.leaveT += dt;
      const k = Math.min(1, dt * 2.2);
      const sp = BEE_MAX_SPEED * 1.5 * U * b.speedK;
      const weave = Math.sin(b.phase * 0.5 + b.weaveOff) * 500 * U * dt;
      b.vx += (nx * sp - b.vx) * k - ny * weave;
      b.vy += (ny * sp - b.vy) * k + nx * weave;
    } else if (b.state === 'hover') {
      // Зависла на месте: скорость гаснет, лёгкое дрожание
      b.hoverT -= dt;
      const damp = Math.min(1, dt * 5);
      b.vx += -b.vx * damp + rand(-1, 1) * 260 * U * dt;
      b.vy += -b.vy * damp + rand(-1, 1) * 260 * U * dt;
      if (b.hoverT <= 0) {
        b.state = 'dart';
        pickSwarmTarget(b, rect);
      }
    } else {
      // Рывок к точке: разгон, замедление у цели и лёгкое вилянье из стороны в сторону
      b.retarget -= dt;
      const ramp = clamp(b.stateT / 0.3, 0.2, 1);
      const slow = clamp(dist / (120 * U), 0.2, 1);
      const sp = BEE_MAX_SPEED * U * b.speedK * ramp * slow;
      const k = Math.min(1, dt * 2.8);
      const weave = Math.sin(b.phase * 0.45 + b.weaveOff) * 520 * U * dt;
      b.vx += (nx * sp - b.vx) * k - ny * weave;
      b.vy += (ny * sp - b.vy) * k + nx * weave;
      if (dist < 24 * U || b.retarget <= 0) {
        b.state = 'hover';
        b.hoverT = rand(0.25, 0.8);
        b.stateT = 0;
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Поворот: пчела смотрит по ходу движения, при развороте плавно «сплющивается»
    if (Math.abs(b.vx) > 30 * U) b.dir = b.vx > 0 ? 1 : -1;
    b.flip += (b.dir - b.flip) * Math.min(1, dt * 14);

    // Наклон: в полёте по траектории, в зависании носом вверх
    const hovering = !leaving && b.state === 'hover';
    b.pose += ((hovering ? 1 : 0) - b.pose) * Math.min(1, dt * 6);
    const pitchTarget = clamp(
      Math.atan2(b.vy, Math.max(Math.abs(b.vx), 40 * U)) * 57.2958,
      -40,
      40
    );
    b.pitch += (pitchTarget - b.pitch) * Math.min(1, dt * 9);
    const rot = (b.pitch * (1 - b.pose) - 28 * b.pose) * b.dir;

    // Появление и исчезновение
    const fadeIn = clamp(b.age / 0.4, 0, 1);
    let alpha = fadeIn;
    if (leaving) alpha *= clamp(1 - (b.leaveT - 2) / 0.5, 0, 1);
    const scale = 0.4 + 0.6 * fadeIn;

    // Лёгкое покачивание вверх-вниз от взмахов крыльев
    const bob = Math.sin(b.phase * 0.6) * 3 * U + Math.sin(b.phase * 2.9) * 0.7 * U;

    b.el.style.transform =
      `translate3d(${b.x.toFixed(1)}px, ${(b.y + bob).toFixed(1)}px, 0) ` +
      `rotate(${rot.toFixed(1)}deg) scale(${(b.flip * scale).toFixed(3)}, ${scale.toFixed(3)})`;
    b.el.style.opacity = alpha.toFixed(3);

    // Звук: громкость следует за видимостью, панорама за положением
    if (!b.voice) b.voice = createBeeVoice();
    const level = fadeIn * (leaving ? clamp(1 - b.leaveT / 1.8, 0, 1) : 1);
    const speedNorm = clamp(Math.hypot(b.vx, b.vy) / (BEE_MAX_SPEED * U), 0, 1.5);
    updateBeeVoice(b.voice, b.x, speedNorm, level);

    const offscreen =
      b.x < -margin || b.x > window.innerWidth + margin ||
      b.y < -margin || b.y > window.innerHeight + margin;
    if (leaving && (b.leaveT > 2.5 || offscreen)) removeBee(b);
  });

  beeRaf = bees.length ? requestAnimationFrame(beeLoop) : 0;
}

function startBeeLoop() {
  if (!beeRaf) {
    beeLastTime = performance.now();
    beeRaf = requestAnimationFrame(beeLoop);
  }
}

function startSwarm() {
  ensureAudio();
  clearTimeout(spawnTimer);

  // Улетавшие пчёлы возвращаются к соте
  const rect = headerEl.getBoundingClientRect();
  bees.forEach((b) => {
    if (b.mode === 'leave') {
      b.mode = 'swarm';
      b.state = 'dart';
      b.leaveT = 0;
      pickSwarmTarget(b, rect);
    }
  });

  // От 4 до 7 пчёл, вылетают по одной
  targetBees = Math.floor(rand(4, MAX_BEES + 1));
  const spawnNext = () => {
    if (bees.length >= targetBees) return;
    createBee();
    spawnTimer = setTimeout(spawnNext, rand(120, 260));
  };
  spawnNext();
  startBeeLoop();
}

function dismissSwarm() {
  clearTimeout(spawnTimer);
  const rect = headerEl.getBoundingClientRect();
  bees.forEach((b) => {
    if (b.mode === 'swarm') {
      b.mode = 'leave';
      b.leaveT = 0;
      pickLeaveTarget(b, rect);
    }
  });
}

headerHit.addEventListener('mouseenter', startSwarm);
headerHit.addEventListener('mouseleave', dismissSwarm);
