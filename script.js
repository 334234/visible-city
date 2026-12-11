const progress = document.querySelector('.reading-progress i');
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${max ? scrollY / max * 100 : 0}%`;
}, { passive: true });

/* Scrollytelling: each text step switches on its own annotation boxes over the sticky photo */
document.querySelectorAll('.scene').forEach((scene) => {
  const tags = scene.querySelectorAll('.tag');
  const steps = scene.querySelectorAll('.step');
  const frame = scene.querySelector('.frame');
  const dir = [...document.querySelectorAll('.scene')].indexOf(scene) % 2 ? -1 : 1;
  const poses = [[-1, 1.0], [1, 1.035], [0, 1.06]]; /* [slide %, zoom]: a slow, flat push-in, no rotation */
  const aim = (index) => {
    const [tx, sc] = poses[Math.min(index, poses.length - 1)];
    frame.style.setProperty('--tx', `${tx * dir}%`);
    frame.style.setProperty('--sc', sc);
  };
  const show = (index) => {
    aim(index);
    tags.forEach((tag) => tag.classList.toggle('on', tag.dataset.steps.split(',').includes(String(index))));
    steps.forEach((step) => step.classList.toggle('is-active', step.dataset.step === String(index)));
  };
  const stepObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => { if (isIntersecting) show(target.dataset.step); });
  }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
  steps.forEach((step) => stepObserver.observe(step));
  const sceneObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting }) => { if (!isIntersecting) tags.forEach((tag) => tag.classList.remove('on')); });
  }, { threshold: 0 });
  sceneObserver.observe(scene);
});

const cursor = document.querySelector('.cursor-dot');
addEventListener('pointermove', (event) => {
  cursor.style.left = `${event.clientX}px`;
  cursor.style.top = `${event.clientY}px`;
  cursor.style.transform = 'translate(-50%, -50%) scale(1)';
});

document.querySelectorAll('[data-note]').forEach((word) => {
  word.addEventListener('click', () => {
    if (word.dataset.dragged) { delete word.dataset.dragged; return; } /* a drag is not a click */
    document.querySelectorAll('.word-note').forEach((note) => note.remove());
    const note = document.createElement('aside');
    note.className = 'word-note';
    note.innerHTML = `<span>${word.dataset.note}</span><button aria-label="Close note">CLOSE ×</button>`;
    note.style.left = `${Math.min(innerWidth - 320, Math.max(18, innerWidth * .5 - 130))}px`;
    note.style.top = `${Math.min(innerHeight - 180, Math.max(60, innerHeight * .5 - 80))}px`;
    note.querySelector('button').addEventListener('click', () => note.remove());
    document.body.append(note);
  });
});

const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll(calmMotion ? '[data-draggable], .field-word' : '[data-draggable]').forEach((item) => {
  let startX = 0; let startY = 0; let offsetX = 0; let offsetY = 0;
  item.addEventListener('pointerdown', (event) => {
    startX = event.clientX; startY = event.clientY; item.setPointerCapture(event.pointerId);
    item._moved = 0; delete item.dataset.dragged;
  });
  item.addEventListener('pointermove', (event) => {
    if (!item.hasPointerCapture(event.pointerId)) return;
    item._moved += Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY);
    if (item._moved > 5) item.dataset.dragged = '1';
    offsetX += event.clientX - startX; offsetY += event.clientY - startY;
    startX = event.clientX; startY = event.clientY;
    item.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${offsetX / 30}deg)`;
  });
});

const handwriting = document.querySelector('.handwritten-layer');
const phrases = [
  'the city says: keep going', 'almost like home', 'I learned this corner slowly',
  'a small hunger', 'someone is always crossing', 'the street breathes underneath',
  'not lost, only looking', 'wait for the light', 'the same, but not the same'
];
const colors = ['#b9f1ff', '#ffb7ba', '#fff38a', '#bff3aa'];
function bloom() {
  const word = document.createElement('span');
  word.className = 'bloom';
  word.textContent = phrases[Math.floor(Math.random() * phrases.length)];
  word.style.left = `${8 + Math.random() * 58}%`;
  word.style.top = `${10 + Math.random() * 68}%`;
  word.style.color = colors[Math.floor(Math.random() * colors.length)];
  handwriting.append(word);
  word.addEventListener('animationend', () => word.remove());
}

/* Photos that remind me of China pop up only on the matching scene (all of these are my own photos from Beijing) */
const memories = [
  { scenes: ['traces'], src: 'beijing-steamer.jpg', caption: 'a steamer on a Beijing morning' },
  { scenes: ['traces'], src: 'beijing-steam.jpg', caption: 'steam rising over a Beijing park' },
  { scenes: ['traces'], src: 'beijing-stack.jpg', caption: 'a chimney I grew up looking at' },
  { scenes: ['desire'], src: 'beijing-tanghulu.jpg', caption: 'tanghulu in the winter sun' },
  { scenes: ['desire'], src: 'beijing-hutong.jpg', caption: 'a hutong with the White Pagoda at the end' },
  { scenes: ['desire'], src: 'beijing-pastry.jpg', caption: 'a box of tiny pastries, carried home carefully' },
  { scenes: ['desire'], src: 'beijing-beer.jpg', caption: 'a beer that foamed over, and nobody minded' },
  { scenes: ['echoes'], src: 'beijing-cbd.jpg', caption: 'CBD at dusk, the traffic still loud' },
  { scenes: ['echoes'], src: 'beijing-zine.jpg', caption: 'a zine with cats on the cover, 2024 collection' },
  { scenes: ['echoes'], src: 'beijing-mirror.jpg', caption: 'me, small, in a shop mirror' },
  { scenes: ['signals'], src: 'beijing-bike.jpg', caption: 'a shared bike with a basket full of errands' },
  { scenes: ['signals'], src: 'beijing-embassy.jpg', caption: 'a queue at an embassy gate, everyone waiting' },
  { scenes: ['traces'], src: 'beijing-plush.jpg', caption: 'what the couch holds when I am away' }
];
/* photos sit next to index.html; if they are not found, try an assets/ folder instead */
const memoryFallback = (img, item) => {
  img.addEventListener('error', () => {
    if (img.dataset.retried) return;
    img.dataset.retried = '1'; item.src = `assets/${item.src.split('/').pop()}`; img.src = item.src;
  }, { once: true });
};
memories.forEach((item) => { const img = new Image(); memoryFallback(img, item); img.src = item.src; });
const currentScene = () => {
  const host = [...document.querySelectorAll('[data-scene]')].find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= innerHeight / 2 && r.bottom >= innerHeight / 2;
  });
  return host ? host.dataset.scene : null;
};
let lastMemory = -1;
function popMemory() {
  if (document.querySelector('.memory')) return; /* one at a time */
  const scene = currentScene();
  const choices = memories.map((item, index) => index).filter((index) => memories[index].scenes.includes(scene));
  if (!choices.length) return; /* only pops where the memory belongs */
  const pool = choices.length > 1 ? choices.filter((index) => index !== lastMemory) : choices;
  const index = pool[Math.floor(Math.random() * pool.length)];
  lastMemory = index;
  const item = memories[index];
  const figure = document.createElement('figure');
  figure.className = 'memory';
  figure.dataset.scene = scene;
  figure.style.setProperty('--r', `${(Math.random() * 10 - 5).toFixed(1)}deg`);
  figure.style.left = `${4 + Math.random() * 60}%`;
  figure.style.top = `${14 + Math.random() * 48}%`;
  const img = document.createElement('img');
  memoryFallback(img, item); img.src = item.src; img.alt = item.caption;
  const caption = document.createElement('figcaption');
  caption.textContent = item.credit ? `${item.caption} / ${item.credit}` : item.caption;
  figure.append(img, caption);
  handwriting.append(figure);
  figure.addEventListener('animationend', () => figure.remove());
}

let lastBloom = 0;
let lastMemoryTime = 0;
addEventListener('scroll', () => {
  const now = Date.now();
  const shown = document.querySelector('.memory');
  if (shown && shown.dataset.scene !== currentScene()) shown.remove(); /* leave with the scene */
  if (now - lastBloom > 2100) { bloom(); lastBloom = now; }
  if (now - lastMemoryTime > 4800) { popMemory(); if (document.querySelector('.memory')) lastMemoryTime = now; }
}, { passive: true });
document.querySelectorAll('.tag, .field-word').forEach((word) => word.addEventListener('click', bloom));

/* ---------- visitor notes: leave a few words in script, anywhere on a photo ---------- */
const NOTE_KEY = 'nyc-visitor-notes-v1';
const NOTE_TINT = { blue: '#b9f1ff', red: '#ffb7ba', yellow: '#fff38a', green: '#bff3aa' };
/* Shared notes: fill in your Supabase project (see SETUP-SHARED-NOTES.txt). Leave both empty to keep notes only in each visitor's own browser. */
const NOTES_BACKEND = { url: '', key: '' };
const SHARED = Boolean(NOTES_BACKEND.url && NOTES_BACKEND.key);
const sbHeaders = { apikey: NOTES_BACKEND.key, Authorization: `Bearer ${NOTES_BACKEND.key}`, 'Content-Type': 'application/json' };
async function fetchShared() {
  const res = await fetch(`${NOTES_BACKEND.url}/rest/v1/notes?select=id,text,color,scene,x,y,r&order=created_at.desc&limit=60`, { headers: sbHeaders });
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).reverse();
}
function pushShared(note) {
  return fetch(`${NOTES_BACKEND.url}/rest/v1/notes`, { method: 'POST', headers: { ...sbHeaders, Prefer: 'return=minimal' }, body: JSON.stringify(note) }).catch(() => {});
}
/* Hosted version: notes live in memory for the current visit (the preview environment has no browser storage). */
function loadNotes() { return []; }
function saveNotes() { /* in memory only */ }
let notes = SHARED ? [] : loadNotes();
const drawn = new Set();

const fab = document.querySelector('.note-fab');
const panel = document.querySelector('.note-panel');
const toast = document.querySelector('.note-toast');
const wall = document.querySelector('.wall');
const sceneLabel = (id) => (document.querySelector(`[data-scene="${id}"]`) || {}).dataset?.label || '';

function renderNote(note, animate = true) {
  const key = note.id || `${note.scene}${note.x}${note.y}${note.text}`;
  if (drawn.has(key)) return; drawn.add(key);
  const host = document.querySelector(`[data-scene="${note.scene}"] .frame`);
  if (!host) return;
  const el = document.createElement('span');
  el.className = 'visitor-note';
  el.textContent = note.text;
  el.style.left = `${note.x}%`; el.style.top = `${note.y}%`;
  el.style.color = NOTE_TINT[note.color] || NOTE_TINT.blue;
  el.style.setProperty('--r', `${note.r}deg`);
  if (!animate) el.style.animation = 'none';
  host.append(el);
}
const WALL_COLOR = { blue: '#17aee6', red: '#ee4d50', yellow: '#f3d149', green: '#66a84e' };
function renderWall() {
  const list = wall.querySelector('.wall-notes');
  list.replaceChildren(...notes.slice().reverse().map((note, i) => {
    const item = document.createElement('p'); item.className = 'wall-note';
    item.style.setProperty('--c', WALL_COLOR[note.color] || WALL_COLOR.blue);
    item.style.setProperty('--r', `${((i * 37) % 9 - 4) * .8}deg`);
    const text = document.createElement('span'); text.className = 't'; text.textContent = note.text;
    const label = document.createElement('small'); label.textContent = sceneLabel(note.scene);
    item.append(text, label);
    let ox = 0, oy = 0, sx = 0, sy = 0;
    item.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; item.setPointerCapture(e.pointerId); item.style.zIndex = 5; item.style.animation = 'none'; });
    item.addEventListener('pointermove', (e) => {
      if (!item.hasPointerCapture(e.pointerId)) return;
      ox += e.clientX - sx; oy += e.clientY - sy; sx = e.clientX; sy = e.clientY;
      item.style.transform = `translate(${ox}px, ${oy}px) rotate(${(ox / 40).toFixed(1)}deg)`;
    });
    return item;
  }));
  wall.classList.toggle('has-notes', notes.length > 0);
}
function say(message) {
  toast.textContent = message; toast.hidden = false;
  clearTimeout(say.timer); say.timer = setTimeout(() => { toast.hidden = true; }, 3200);
}
notes.forEach((note) => renderNote(note, false));
renderWall();
if (SHARED) {
  wall.querySelector('.wall-clear').hidden = true;
  const refresh = () => fetchShared().then((list) => {
    const fresh = list.filter((n) => !notes.some((o) => o.id === n.id));
    if (!fresh.length) return;
    notes = list; fresh.forEach((n) => renderNote(n, drawn.size > 0)); renderWall();
  }).catch(() => {});
  refresh(); setInterval(refresh, 20000);
}

function openPanel(open) {
  panel.hidden = !open; fab.setAttribute('aria-expanded', String(open));
  if (open) panel.querySelector('textarea').focus();
}
fab.addEventListener('click', () => openPanel(panel.hidden));
panel.querySelector('[data-close]').addEventListener('click', () => openPanel(false));
wall.querySelector('.wall-open').addEventListener('click', () => openPanel(true));
wall.querySelectorAll('.prompt').forEach((chip) => chip.addEventListener('click', () => {
  openPanel(true);
  const box = panel.querySelector('textarea');
  box.value = chip.dataset.start;
  const radio = panel.querySelector(`input[name="c"][value="${chip.dataset.c}"]`); if (radio) radio.checked = true;
  box.focus(); box.setSelectionRange(box.value.length, box.value.length);
}));
wall.querySelector('.wall-clear').addEventListener('click', () => {
  if (!notes.length || !confirm('Remove all the notes saved in this browser?')) return;
  notes = []; saveNotes(notes);
  document.querySelectorAll('.visitor-note').forEach((el) => el.remove());
  renderWall();
});

let pending = null;
function stopPlacing() { pending = null; document.body.classList.remove('placing'); document.removeEventListener('click', place, true); }
function place(event) {
  if (event.target.closest('.note-fab, .note-panel, header')) return;
  event.preventDefault(); event.stopPropagation();
  const host = [...document.querySelectorAll('[data-scene]')].find((el) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
  });
  if (!host) { say('Click on a photo to put your words there.'); return; }
  const frameBox = host.querySelector('.frame');
  const r = (frameBox || host).getBoundingClientRect();
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const note = {
    text: pending.text, color: pending.color, scene: host.dataset.scene,
    x: +clamp((event.clientX - r.left) / r.width * 100, 12, 88).toFixed(1),
    y: +clamp((event.clientY - r.top) / r.height * 100, 8, 92).toFixed(1),
    r: +(Math.random() * 8 - 4).toFixed(1)
  };
  note.id = note.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
  notes.push(note);
  if (SHARED) pushShared(note); else saveNotes(notes.slice(-60));
  renderNote(note); renderWall(); bloom(); stopPlacing();
  say(SHARED ? 'Left here. Everyone who visits can see it.' : 'Left here. It stays on this photo.');
}
panel.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = panel.querySelector('textarea').value.replace(/\s+/g, ' ').trim().slice(0, 90);
  if (!text) return;
  pending = { text, color: panel.querySelector('input[name="c"]:checked').value };
  panel.querySelector('textarea').value = '';
  openPanel(false); document.body.classList.add('placing');
  say('Now click on a photo to place your words. (Esc to cancel)');
  setTimeout(() => document.addEventListener('click', place, true), 0);
});
addEventListener('keydown', (event) => { if (event.key === 'Escape') { openPanel(false); if (pending) { stopPlacing(); say('Cancelled.'); } } });


/* ---------- hover: the photo near the cursor fades and slips like a memory ---------- */
(function recall() {
  if (!matchMedia('(hover:hover)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = null, timer = null;
  const bands = () => {
    const n = 2 + Math.floor(Math.random() * 2); let pts = [];
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 90, b = a + 1.5 + Math.random() * 5;
      pts.push(`0 ${a.toFixed(1)}%,100% ${a.toFixed(1)}%,100% ${b.toFixed(1)}%,0 ${b.toFixed(1)}%`);
    }
    return `polygon(${pts.join(',')})`;
  };
  function tick() {
    if (!active) return;
    const echo = active.querySelector('b');
    echo.style.clipPath = bands();
    active.style.setProperty('--ex', `${(Math.random() * 90 - 45).toFixed(0)}px`);
    active.style.setProperty('--ey', `${(Math.random() * 10 - 5).toFixed(0)}px`);
  }
  document.querySelectorAll('.frame').forEach((frame) => {
    const photo = frame.querySelector(':scope > img');
    if (!photo) return;
    const layer = document.createElement('div');
    layer.className = 'recall'; layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<i></i><b></b>';
    photo.after(layer);
    const paint = () => { const u = `url("${photo.currentSrc || photo.src}")`; layer.querySelectorAll('i,b').forEach((el) => { el.style.backgroundImage = u; }); };
    if (photo.complete) paint(); else photo.addEventListener('load', paint);
    frame.addEventListener('pointermove', (e) => {
      const r = frame.getBoundingClientRect();
      layer.style.setProperty('--mx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      layer.style.setProperty('--my', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
      layer.style.setProperty('--rr', `${Math.round(r.width * .16 + 80)}px`);
    });
    frame.addEventListener('pointerenter', () => {
      paint(); layer.classList.add('on'); active = layer;
      if (!still && !timer) timer = setInterval(tick, 125);
    });
    frame.addEventListener('pointerleave', () => {
      layer.classList.remove('on');
      if (active === layer) active = null;
      if (!active && timer) { clearInterval(timer); timer = null; }
    });
  });
})();


/* ---------- word field: the words float like things in water ---------- */
(function floatingWords() {
  const field = document.querySelector('.word-field');
  const words = [...document.querySelectorAll('.field-word')];
  if (!field || !words.length || calmMotion) return;
  let bodies = [], ready = false, running = false, last = 0;
  const pointer = { x: -999, y: -999 };

  function setup() {
    const fr = field.getBoundingClientRect();
    bodies = words.map((el) => {
      el.style.position = ''; el.style.translate = ''; el.style.rotate = '';
      return { el, r: el.getBoundingClientRect() };
    }).map(({ el, r }) => ({
      el, w: r.width, h: r.height, hx: r.left - fr.left, hy: r.top - fr.top,
      x: r.left - fr.left, y: r.top - fr.top, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, drag: false, spin: 0, rot: 0
    }));
    bodies.forEach((b) => { b.el.style.position = 'absolute'; b.el.style.left = '0'; b.el.style.top = '0'; b.el.style.margin = '0'; });
    ready = true;
  }
  function step(now) {
    if (!running) return;
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    const W = field.clientWidth, H = field.clientHeight;
    bodies.forEach((b) => {
      if (!b.drag) {
        b.vx += (b.hx - b.x) * .35 * dt; b.vy += (b.hy - b.y) * .35 * dt;           /* drift back home */
        b.vx += (Math.random() - .5) * 40 * dt; b.vy += (Math.random() - .5) * 40 * dt; /* current in the water */
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2, dx = cx - pointer.x, dy = cy - pointer.y;
        const dist = Math.hypot(dx, dy), reach = 220;
        if (dist < reach && dist > 1) { const f = (1 - dist / reach) * 2400 * dt; b.vx += dx / dist * f; b.vy += dy / dist * f; }
        const damp = Math.pow(.35, dt); b.vx *= damp; b.vy *= damp;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      b.spin += ((b.vx / 90) - b.rot) * 3 * dt; b.rot += b.spin * dt * 6; b.rot *= 1 - dt;
      if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * .6; } if (b.x + b.w > W) { b.x = W - b.w; b.vx = -Math.abs(b.vx) * .6; }
      if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) * .6; } if (b.y + b.h > H) { b.y = H - b.h; b.vy = -Math.abs(b.vy) * .6; }
    });
    for (let i = 0; i < bodies.length; i++) for (let k = i + 1; k < bodies.length; k++) {
      const a = bodies[i], c = bodies[k], sh = .16;                                /* shrink boxes so letters can overlap slightly */
      const ox = Math.min(a.x + a.w * (1 - sh), c.x + c.w * (1 - sh)) - Math.max(a.x + a.w * sh, c.x + c.w * sh);
      const oy = Math.min(a.y + a.h * (1 - sh), c.y + c.h * (1 - sh)) - Math.max(a.y + a.h * sh, c.y + c.h * sh);
      if (ox > 0 && oy > 0) {
        if (ox < oy) { const s = a.x < c.x ? -1 : 1; if (!a.drag) a.x += s * ox / 2; if (!c.drag) c.x -= s * ox / 2; const t = a.vx; a.vx = c.vx * .8 - s * 20; c.vx = t * .8 + s * 20; }
        else { const s = a.y < c.y ? -1 : 1; if (!a.drag) a.y += s * oy / 2; if (!c.drag) c.y -= s * oy / 2; const t = a.vy; a.vy = c.vy * .8 - s * 20; c.vy = t * .8 + s * 20; }
      }
    }
    bodies.forEach((b) => { b.el.style.translate = `${b.x.toFixed(1)}px ${b.y.toFixed(1)}px`; b.el.style.rotate = `${Math.max(-12, Math.min(12, b.rot * 8)).toFixed(1)}deg`; });
    requestAnimationFrame(step);
  }
  new IntersectionObserver((entries) => {
    const on = entries[0].isIntersecting;
    if (on && !ready) setup();
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(step); }
    if (!on) running = false;
  }, { threshold: 0 }).observe(field);
  field.addEventListener('pointermove', (e) => { const r = field.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; });
  field.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });
  addEventListener('resize', () => { if (ready) { ready = false; setup(); } });

  bodies = bodies; /* populated in setup() */
  words.forEach((el) => {
    let hist = [];
    el.addEventListener('pointerdown', (e) => {
      const b = bodies.find((o) => o.el === el); if (!b) return;
      el.setPointerCapture(e.pointerId); b.drag = true; b.moved = 0; hist = []; b.px = e.clientX; b.py = e.clientY; delete el.dataset.dragged; el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', (e) => {
      const b = bodies.find((o) => o.el === el); if (!b || !b.drag) return;
      const dx = e.clientX - b.px, dy = e.clientY - b.py; b.px = e.clientX; b.py = e.clientY;
      b.moved += Math.abs(dx) + Math.abs(dy); if (b.moved > 5) el.dataset.dragged = '1';
      b.x += dx; b.y += dy; hist.push({ t: performance.now(), dx, dy }); hist = hist.filter((h) => performance.now() - h.t < 90);
    });
    const release = () => {
      const b = bodies.find((o) => o.el === el); if (!b || !b.drag) return;
      b.drag = false; el.style.cursor = '';
      const span = Math.max(.03, hist.length ? (performance.now() - hist[0].t) / 1000 : .03);
      b.vx = hist.reduce((s, h) => s + h.dx, 0) / span; b.vy = hist.reduce((s, h) => s + h.dy, 0) / span; /* throw it */
    };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
  });
})();


/* ---------- street view links: the photo blurs and you "walk in" before the map opens ---------- */
document.querySelectorAll('.map-link').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (calmMotion) return;
    event.preventDefault();
    if (link.dataset.walking) return;
    link.dataset.walking = '1';
    const label = link.textContent; link.textContent = 'WALKING IN…';
    const scene = link.closest('.scene');
    const stage = scene && scene.querySelector('.stage');
    const frame = stage && stage.querySelector('.frame');
    if (frame) frame.classList.add('walking-in');
    const veil = document.createElement('div'); veil.className = 'walk-veil'; if (stage) stage.append(veil);
    setTimeout(() => {
      const win = window.open(link.href, '_blank');
      if (!win) location.href = link.href;
      setTimeout(() => { if (frame) frame.classList.remove('walking-in'); veil.remove(); link.textContent = label; delete link.dataset.walking; }, 600);
    }, 1100);
  });
});
