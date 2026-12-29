const tasks = [
  [
    'Сигналы на перевале',
    'loops',
    0,
    'Маяк мигает на третьей минуте, а затем каждые три минуты. Сколько сигналов увидит путник за 20 минут?',
    'for minute in range(3, 21, 3):\n    print("Сигнал")',
    6,
    'Перечисли кратные трём от 3 до 20.',
  ],
  [
    'Пропавший рюкзак',
    'lists',
    0,
    'У рюкзаков есть номера. Какой номер у второго рюкзака с конца?',
    'bags = [17, 22, 8, 41, 5]\nprint(bags[-2])',
    41,
    'Последний элемент имеет индекс −1.',
  ],
  [
    'Найти клад за 7 шагов',
    'bigo',
    1,
    'Клад в одном из 100 домов. Каждый промах указывает направление. Сколько домов останется в большем из двух участков после проверки дома 50?',
    '1 … 49   [50]   51 … 100',
    50,
    'Проверенный дом исключается.',
  ],
  [
    'Цена волшебного зелья',
    'functions',
    0,
    'Сколько монет стоит двойное улучшение зелья?',
    'def upgrade(price):\n    return price * 2 + 1\n\nprint(upgrade(upgrade(4)))',
    19,
    'Сначала вычисли внутренний вызов.',
  ],
  [
    'Один проход пузырька',
    'sorting',
    1,
    'Соседние башни меняются местами, если левая выше. Сколько обменов будет за один проход слева направо?',
    '[5, 2, 4, 1, 6]',
    3,
    'Следи за башней высоты 5.',
  ],
  [
    'Лифт на орбите',
    'loops',
    1,
    'Лифт удваивает высоту каждую минуту. Через сколько минут он впервые достигнет высоты не менее 100 км?',
    'height = 3\nwhile height < 100:\n    height *= 2',
    6,
    'После пяти минут высота равна 96 км.',
  ],
  [
    'Замок с секретом',
    'bigo',
    2,
    'Угадай число от 1 до 1024. После попытки замок сообщает «больше», «меньше» или «верно». Сколько попыток нужно в худшем случае при оптимальном поиске? Последнее число тоже надо назвать.',
    '1 ≤ x ≤ 1024',
    11,
    'За k попыток можно гарантированно найти одно из 2ᵏ − 1 чисел.',
  ],
  [
    'Очередь роботов',
    'sorting',
    2,
    'Роботы выстраиваются по возрастанию номеров. За ход можно поменять местами только соседей. Сколько ходов нужно как минимум?',
    '[4, 1, 3, 2]',
    4,
    'Посчитай пары, в которых левый номер больше правого.',
  ],
].map(([title, slug, level, prompt, code, answer, hint], index) => ({
  title,
  lesson: lessons.find((item) => item.url.endsWith('/' + slug + '.html')),
  level,
  prompt,
  code,
  answer,
  hint,
  index,
}));
const byId = (id) => document.getElementById(id);
const levels = ['Легко', 'Средне', 'Сложно'];
const dialog = document.querySelector('dialog');
let selected = tasks[0],
  language = '',
  mode;
const solved = new Set();
try {
  for (const title of JSON.parse(localStorage.getItem('cw.practice') || '[]'))
    if (tasks.some((t) => t.title === title)) solved.add(title);
} catch {}
const number = (n) => String(n).padStart(2, '0');
for (const lang of new Set(lessons.map((item) => item.language))) {
  const group = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = lang;
  group.append(heading);
  lessons
    .filter((item) => item.language === lang)
    .forEach(({ url, title }, i) => {
      const link = document.createElement('a');
      link.href = '../' + url;
      const index = document.createElement('span');
      index.textContent = number(i + 1);
      link.append(index, title);
      group.append(link);
    });
  byId('courses').append(group);
}
function renderList() {
  byId('score').textContent = solved.size + ' / ' + tasks.length;
  byId('progress').max = tasks.length;
  byId('progress').value = solved.size;
  const items = byId('items');
  items.replaceChildren();
  const filter = byId('search').value.toLowerCase().trim();
  const difficulty = byId('difficulty').value;
  for (const task of tasks) {
    if (
      (language && language !== task.lesson.language) ||
      (difficulty && difficulty !== levels[task.level]) ||
      !task.title.toLowerCase().includes(filter)
    )
      continue;
    const button = document.createElement('button');
    button.className = 'row' + (mode === 'c' && task === selected ? ' selected' : '');
    const done = solved.has(task.title);
    button.innerHTML = `<span class="status ${done ? 'done' : ''}" aria-label="${done ? 'Решено' : 'Не решено'}">${done ? '✓' : ''}</span><small>${number(task.index + 1)}</small><strong>${task.title}</strong><span class="lang">${task.lesson.language}</span><span class="level l${task.level}">${levels[task.level]}</span><span class="arrow">›</span>`;
    button.onclick = () => openTask(task);
    items.append(button);
  }
  if (!items.children.length) items.textContent = 'Подходящих задач нет.';
}
function openTask(task) {
  selected = task;
  renderList();
  const panel = mode === 'a' ? byId('popup') : byId('exercise');
  panel.innerHTML = `<div class="eyebrow">Практика &nbsp; / &nbsp; ${task.lesson.language} &nbsp; / &nbsp; ${number(task.index + 1)}</div><h2>${task.title}</h2><p>${task.prompt}</p><pre></pre><form><label>Твой ответ<input type="number" required placeholder="Число"></label><button class="primary">Проверить</button></form><p role="status"></p><details><summary>Подсказка</summary><p>${task.hint}</p></details><a href="../${task.lesson.url}">Повторить тему →</a>`;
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
      renderList();
    }
  };
  if (mode === 'a') dialog.showModal();
  else if (mode === 'c' && matchMedia('(max-width: 1050px)').matches) panel.scrollIntoView();
}
function changeMode() {
  dialog.close();
  mode = ['b', 'c'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'a';
  document.body.className = mode;
  document
    .querySelectorAll('nav a')
    .forEach((link) => link.classList.toggle('active', link.hash === '#' + mode));
  document.querySelector('aside details').open = innerWidth > 760;
  if (mode === 'a') renderList();
  else openTask(tasks[0]);
  window.scrollTo(0, 0);
}
document.querySelectorAll('[data-lang]').forEach(
  (button) =>
    (button.onclick = () => {
      language = button.dataset.lang;
      document
        .querySelectorAll('[data-lang]')
        .forEach((item) => item.classList.toggle('active', item === button));
      renderList();
    }),
);
byId('search').oninput = renderList;
byId('difficulty').onchange = renderList;
byId('start').onclick = () => openTask(tasks[0]);
document.querySelector('.close').onclick = () => dialog.close();
window.addEventListener('hashchange', changeMode);
changeMode();
