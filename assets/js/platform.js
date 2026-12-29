const siteRoot = new URL('../../', document.currentScript.src);
const byId = (id) => document.getElementById(id);
const number = (n) => String(n).padStart(2, '0');
const solved = new Set();

function updateProgress() {
  try {
    for (const id of JSON.parse(localStorage.getItem('cw.solutions.v1') || '[]'))
      if (tasks.some((t) => t.id === id)) solved.add(id);
  } catch {}
  byId('score').textContent = solved.size + ' / ' + tasks.length;
  byId('progress').max = tasks.length;
  byId('progress').value = solved.size;
}

function renderPractice(main, current) {
  const related = tasks.filter((task) => task.lesson === current);
  if (related.length) {
    const practice = document.createElement('section');
    practice.className = 'practice';
    const panel = document.createElement('div');
    panel.className = 'practice-panel';
    const tabs = document.createElement('div');
    function choose(task) {
      renderTask(panel, task);
      for (const button of tabs.children) button.classList.toggle('on', button.textContent === task.title);
    }
    for (const task of related) {
      const button = document.createElement('button');
      button.className = 'sec';
      button.textContent = task.title;
      button.onclick = () => choose(task);
      tabs.append(button);
    }
    practice.append(tabs, panel);
    main.lastElementChild.before(practice);
    choose(related[0]);
  }
}

const currentLesson = lessons.find((item) => new URL(item.url, siteRoot).pathname === location.pathname);
const main = document.querySelector('main');
const languages = [...new Set(lessons.map((item) => item.language))].reverse();
const languageLessons = (name) => lessons.filter((item) => item.language === name);
const progressKey = 'cw.course.v1';
let progress = {};
function loadMarks() {
  try {
    progress = JSON.parse(localStorage.getItem(progressKey) || '{}') || {};
  } catch {}
}
function completed(item) {
  const marks = progress[item.url] || {};
  return item.language === 'Python' ? marks.game && marks.code && marks.debug : marks.read;
}
function saveMark(key) {
  loadMarks();
  const url = currentLesson.url;
  progress[url] = { ...progress[url], [key]: true };
  try {
    localStorage.setItem(progressKey, JSON.stringify(progress));
  } catch {}
  refreshMarks();
}
function lessonLink(item) {
  const link = document.createElement('a');
  link.href = new URL(item.url, siteRoot);
  link.dataset.lesson = item.url;
  if (item === currentLesson) link.setAttribute('aria-current', 'page');
  const icon = document.createElement('span');
  icon.textContent = number(item.number);
  link.append(icon, item.title);
  return link;
}
function refreshMarks() {
  for (const link of document.querySelectorAll('[data-lesson]')) {
    const item = lessons.find((entry) => entry.url === link.dataset.lesson);
    link.classList.toggle('finished', !!completed(item));
    link.classList.toggle('started', !!progress[item.url] && !completed(item));
    link.firstElementChild.textContent = completed(item) ? '✓' : number(item.number);
  }
  for (const meter of document.querySelectorAll('[data-course]')) {
    const entries = languageLessons(meter.dataset.course);
    const count = entries.filter(completed).length;
    meter.querySelector('progress').max = entries.length;
    meter.querySelector('progress').value = count;
    meter.querySelector('strong').textContent = count + ' / ' + entries.length;
  }
  if (currentLesson) {
    const marks = progress[currentLesson.url] || {};
    const state = byId('completion');
    state.textContent = completed(currentLesson)
      ? '✓ Урок пройден'
      : currentLesson.language === 'Python'
        ? [
            marks.game ? '✓ Игра' : '○ Игра',
            marks.debug ? '✓ Отладка' : '○ Отладка',
            marks.code ? '✓ Задача' : '○ Задача',
          ].join('   ·   ')
        : 'Отметить урок пройденным';
  }
}
function courseMeter(container, language) {
  container.dataset.course = language;
  container.innerHTML = '<div>Пройдено уроков <strong></strong></div><progress></progress>';
  container.classList.add('progress');
}
function createTrack() {
  const track = document.createElement('section');
  track.id = 'track';
  track.innerHTML = `<div class="track-head"><b>${currentLesson.language} · Трек курса</b><button aria-label="Свернуть трек">×</button></div><div class="meter"></div>`;
  courseMeter(track.querySelector('.meter'), currentLesson.language);
  const course = languageLessons(currentLesson.language);
  for (const block of new Set(course.map((item) => item.block))) {
    const group = document.createElement('details');
    group.open = block === currentLesson.block;
    const title = document.createElement('summary');
    title.textContent = block;
    group.append(title, ...course.filter((item) => item.block === block).map(lessonLink));
    track.append(group);
  }
  const toggle = document.createElement('button');
  toggle.className = 'track-toggle';
  toggle.textContent = 'Трек курса ☰';
  toggle.setAttribute('aria-controls', 'track');
  document.body.append(track, toggle);
  function show(open) {
    document.body.classList.toggle('tracking', open);
    track.inert = !open;
    toggle.setAttribute('aria-expanded', open);
    if (open) {
      const link = track.querySelector('[aria-current]');
      track.scrollTop = Math.max(0, link.offsetTop - track.clientHeight * 0.58);
    }
  }
  toggle.onclick = () => show(true);
  track.querySelector('button').onclick = () => show(false);
  const desktop = matchMedia('(min-width:1200px)');
  desktop.addEventListener('change', () => show(desktop.matches));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') show(false);
  });
  show(desktop.matches);
  const label = document.createElement('a');
  label.className = 'eyebrow';
  label.href = 'index.html';
  label.textContent = currentLesson.language + ' / Урок ' + number(currentLesson.number);
  main.querySelector('h1').id = 'lesson-title';
  main.prepend(label);
  const state = document.createElement(currentLesson.language === 'Python' ? 'p' : 'button');
  state.id = 'completion';
  if (currentLesson.language !== 'Python') state.onclick = () => saveMark('read');
  main.lastElementChild.prepend(state);
  renderPractice(main, currentLesson);
}
function renderOverview() {
  main.innerHTML = '<div class="eyebrow">Программа обучения</div><h1>Уроки</h1><div class="paths"></div>';
  for (const language of languages) {
    const entries = languageLessons(language);
    const next = entries.find((item) => !completed(item)) || entries[0];
    const card = document.createElement('section');
    card.className = 'path ' + (language === 'Python' ? 'py' : 'cc');
    card.innerHTML = `<h2>${language}</h2><p>${language === 'Python' ? 'От первой программы до собственных классов' : 'Поиск, сложность и сортировка массивов'}</p><div class="meter"></div><a class="primary" href="${next.url}">${entries.every(completed) ? 'Повторить' : entries.some((item) => progress[item.url]) ? 'Продолжить' : 'Начать'} →</a><a href="${language === 'Python' ? 'python' : 'cpp'}/index.html">Все уроки</a>`;
    courseMeter(card.querySelector('.meter'), language);
    main.querySelector('.paths').append(card);
    const section = document.createElement('section');
    section.className = 'course-list';
    section.innerHTML = '<h2>' + language + '</h2>';
    for (const [i, block] of [...new Set(entries.map((item) => item.block))].entries()) {
      const group = document.createElement('details');
      const items = entries.filter((item) => item.block === block);
      group.open = items.includes(next);
      group.innerHTML = `<summary>${number(i + 1)} &nbsp; ${block}<small>${items.filter(completed).length} / ${items.length}</small></summary>`;
      group.append(...items.map(lessonLink));
      section.append(group);
    }
    main.append(section);
  }
}
function setupPlatform() {
  const home = !!byId('items');
  document.body.insertAdjacentHTML(
    'afterbegin',
    `
<header><a class="brand" href="${siteRoot}index.html"><svg width="33" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4"><path d="M12 5 2 16l10 11M20 5l10 11-10 11M19 3l-6 26"/></svg>C-Work</a>
<nav aria-label="Навигация"><a class="${home ? 'active' : ''}" href="${siteRoot}index.html">Дом</a><a class="${home ? '' : 'active'}" href="${siteRoot}lessons.html">Уроки</a></nav></header>
<aside aria-label="Курсы">
<a href="${siteRoot}python/index.html" aria-label="Python"><svg viewBox="0 0 36 36"><path fill="#77add5" d="M9 10V6Q9 2 18 2T27 6V16H13Q7 16 7 24H4Q1 24 1 17T6 10H19V9H9Z"/><circle cx="13" cy="6" r="1.5" fill="#222"/><path fill="#edc574" d="M27 26V30Q27 34 18 34T9 30V20H23Q29 20 29 12H32Q35 12 35 19T30 26H17V27H27Z"/><circle cx="23" cy="30" r="1.5" fill="#222"/></svg><b>Python</b><small>${languageLessons('Python').length}</small></a>
<a href="${siteRoot}cpp/index.html" aria-label="C++"><svg viewBox="0 0 36 36"><path fill="#779dc6" d="M18 1 34 10V26L18 35 2 26V10Z"/><text x="5" y="23" fill="#111922" font-size="15" font-weight="bold">C++</text></svg><b>C++</b><small>${languageLessons('C++').length}</small></a>
<div class="progress"><div>Решено задач <strong id="score"></strong></div><progress id="progress"></progress><small>На этом устройстве</small></div></aside>`,
  );
  loadMarks();
  if (currentLesson) createTrack();
  if (main.classList.contains('overview')) renderOverview();
  if (main.classList.contains('catalog')) {
    const entries = languageLessons(main.querySelector('h1').textContent);
    const meter = document.createElement('div');
    courseMeter(meter, entries[0].language);
    main.querySelector('.mut').replaceWith(meter);
    for (const [i, tile] of main.querySelectorAll('.tile').entries()) {
      tile.dataset.lesson = entries[i].url;
      tile.firstElementChild.textContent = number(i + 1);
      if (entries[i - 1]?.block !== entries[i].block) {
        const heading = document.createElement('h2');
        heading.textContent = entries[i].block;
        tile.before(heading);
      }
    }
  }
  updateProgress();
  refreshMarks();
  for (const name of ['pageshow', 'storage'])
    window.addEventListener(name, () => {
      loadMarks();
      updateProgress();
      if (main.classList.contains('overview')) renderOverview();
      refreshMarks();
    });
}
setupPlatform();
function setupSnow() {
  const button = document.createElement('button');
  button.className = 'snow-switch';
  button.type = 'button';
  button.innerHTML =
    '<svg width="24" height="24" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round">' +
    Array.from(
      { length: 6 },
      (_, i) => '<path transform="rotate(' + 60 * i + ')" d="M0 0V-10M-3 -8L0 -5L3 -8"/>',
    ).join('') +
    '</svg>';
  document.querySelector('header').append(button);
  const layer = document.createElement('canvas');
  layer.className = 'snowfall';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  const ctx = layer.getContext('2d');
  let enabled = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const saved = localStorage.getItem('cw.snow');
    if (saved !== null) enabled = saved === 'on';
  } catch {}
  let flakes = [],
    frame,
    previous = 0;
  function resize() {
    layer.width = innerWidth;
    layer.height = innerHeight;
    flakes = Array.from({ length: Math.min(130, Math.ceil((innerWidth * innerHeight) / 12000)) }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: 0.7 + Math.random() * 2,
      phase: Math.random() * 6,
      vx: 0,
      vy: 0,
    }));
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - previous < 32) return;
    const dt = Math.min(0.06, (now - previous) / 1000);
    previous = now;
    ctx.clearRect(0, 0, layer.width, layer.height);
    ctx.fillStyle = ctx.strokeStyle = '#e2f5ff';
    for (const f of flakes) {
      f.x += dt * (Math.sin(now * 0.001 + f.phase) * 14 + 6 + f.vx);
      f.y += dt * (12 + 14 * f.r + f.vy);
      f.vx *= 0.91;
      f.vy *= 0.91;
      if (f.y > innerHeight + 6) {
        f.y = -6;
        f.x = Math.random() * innerWidth;
      }
      if (f.x > innerWidth + 6) f.x = -5;
      if (f.x < -6) f.x = innerWidth + 5;
      ctx.globalAlpha = f.r * 0.23;
      ctx.beginPath();
      if (f.r > 2.42) {
        for (let i = 0; i < 3; i++) {
          const angle = (i * Math.PI) / 3 + now * 0.0006 + f.phase,
            dx = 5 * Math.cos(angle),
            dy = 5 * Math.sin(angle);
          ctx.moveTo(f.x - dx, f.y - dy);
          ctx.lineTo(f.x + dx, f.y + dy);
        }
        ctx.stroke();
      } else {
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  function gust(event) {
    if (!enabled) return;
    const radius = event.type === 'pointerdown' ? 210 : 105;
    for (const f of flakes) {
      const dx = f.x - event.clientX,
        dy = f.y - event.clientY,
        d = Math.hypot(dx, dy) || 1;
      if (d >= radius) continue;
      const impulse = (2 * (radius - d)) / d;
      f.vx = dx * impulse;
      f.vy = dy * impulse;
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    layer.hidden = !enabled;
    button.title = enabled ? 'Выключить снег' : 'Включить снег';
    button.setAttribute('aria-label', 'Снег');
    button.setAttribute('aria-pressed', String(enabled));
    if (enabled && !document.hidden) frame = requestAnimationFrame(animate);
  }
  button.onclick = () => {
    enabled = !enabled;
    try {
      localStorage.setItem('cw.snow', enabled ? 'on' : 'off');
    } catch {}
    sync();
  };
  window.addEventListener('pointermove', gust, { passive: true });
  window.addEventListener('pointerdown', gust, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  resize();
  sync();
}
setupSnow();
