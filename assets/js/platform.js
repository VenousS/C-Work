const siteRoot = new URL('../../', document.currentScript.src);
const byId = (id) => document.getElementById(id);
const number = (n) => String(n).padStart(2, '0');
const solved = new Set();

function updateProgress() {
  try {
    for (const title of JSON.parse(localStorage.getItem('cw.practice') || '[]'))
      if (tasks.some((t) => t.title === title)) solved.add(title);
  } catch {}
  byId('score').textContent = solved.size + ' / ' + tasks.length;
  byId('progress').max = tasks.length;
  byId('progress').value = solved.size;
}

function renderTask(panel, task, onSolved) {
  panel.innerHTML = `
    <div class="eyebrow">Практика &nbsp; / &nbsp; ${task.lesson.language} &nbsp; / &nbsp; ${number(task.index + 1)}</div>
    <h2 id="task-title">${task.title}</h2>
    <p>${task.prompt}</p>
    <pre></pre>
    <form>
      <label>Твой ответ<input type="number" required placeholder="Число"></label>
      <button class="primary">Проверить</button>
    </form>
    <p role="status"></p>
    <details><summary>Подсказка</summary><p>${task.hint}</p></details>
    <a>Повторить тему →</a>`;
  panel.querySelector('a').href = onSolved ? new URL(task.lesson.url, siteRoot) : '#lesson-title';
  panel.querySelector('pre').textContent = task.code;
  panel.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    const right = panel.querySelector('input').valueAsNumber === task.answer;
    const message = panel.querySelector('[role=status]');
    message.textContent = right ? 'Верно! Задача решена.' : 'Пока не получилось. Попробуй ещё раз.';
    message.className = right ? 'l0' : 'l2';
    if (right) {
      solved.add(task.title);
      try {
        localStorage.setItem('cw.practice', JSON.stringify([...solved]));
      } catch {}
      updateProgress();
      onSolved?.();
    }
  };
}

function setupPlatform() {
  const main = document.querySelector('main');
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<header>
      <a class="brand" href="index.html"
        ><svg width="33" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4">
          <path d="M12 5 2 16l10 11M20 5l10 11-10 11M19 3l-6 26" /></svg
        >C-Work</a
      >
      <nav aria-label="Навигация">
        <a href="index.html">Кабинет</a>
        <a href="python/index.html">Python</a>
        <a href="cpp/index.html">C++</a>
        <a href="index.html#tasks">Задачи</a>
      </nav>
    </header>
      <aside>
        <details open>
          <summary>Программа курса</summary>
          <div id="courses"></div>
        </details>
        <div class="progress">
          <div>Решено задач <strong id="score"></strong></div>
          <progress id="progress"></progress><small>На этом устройстве</small>
        </div>
      </aside>
      `,
  );
  const layout = document.createElement('div');
  layout.className = 'layout';
  document.querySelector('header').after(layout);
  layout.append(document.querySelector('aside'), main);
  for (const link of document.querySelectorAll('header a'))
    link.href = new URL(link.getAttribute('href'), siteRoot);
  function updateNav() {
    const page = main.classList.contains('reader')
      ? new URL('index.html', location.href).href
      : location.href.replace(/\/$/, '/index.html');
    for (const link of document.querySelectorAll('nav a'))
      link.classList.toggle('active', link.href === page);
  }
  updateNav();
  window.addEventListener('hashchange', updateNav);
  const mobile = matchMedia('(max-width:760px)');
  const menu = document.querySelector('aside details');
  menu.open = !mobile.matches;
  mobile.addEventListener('change', () => (menu.open = !mobile.matches));
  const current = lessons.find((item) => new URL(item.url, siteRoot).pathname === location.pathname);
  renderCourses(main, current);
  updateProgress();
  window.addEventListener('pageshow', updateProgress);
  window.addEventListener('storage', updateProgress);
  if (current) renderPractice(main, current);
}

function renderCourses(main, current) {
  for (const lang of new Set(lessons.map((item) => item.language))) {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    const entries = lessons.filter((item) => item.language === lang);
    heading.textContent = lang;
    const count = document.createElement('small');
    count.textContent = entries.length;
    heading.append(count);
    group.append(heading);
    entries.forEach((lesson, i) => {
      const link = document.createElement('a');
      link.href = new URL(lesson.url, siteRoot);
      const index = document.createElement('span');
      index.textContent = number(i + 1);
      link.append(index, lesson.title);
      if (lesson === current) {
        link.setAttribute('aria-current', 'page');
        const label = document.createElement('a');
        label.className = 'eyebrow';
        label.href = 'index.html';
        label.textContent = lang + '  /  Урок ' + number(i + 1);
        main.querySelector('h1').id = 'lesson-title';
        main.prepend(label);
      }
      group.append(link);
    });
    byId('courses').append(group);
  }
}

function renderPractice(main, current) {
  const related = tasks.filter((task) => task.lesson === current);
  if (related.length) {
    const practice = document.createElement('section');
    practice.className = 'practice';
    const panel = document.createElement('div');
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

setupPlatform();
