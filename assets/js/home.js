const levels = ['Легко', 'Средне', 'Сложно'];
const dialog = document.querySelector('dialog');
let language = '';
function renderList() {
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
    button.className = 'row';
    const done = solved.has(task.id);
    button.innerHTML = `<span class="status ${done ? 'done' : ''}" aria-label="${done ? 'Решено' : 'Не решено'}">${done ? '✓' : ''}</span><small>${number(task.index + 1)}</small><strong>${task.title}</strong><span class="lang">${task.lesson.language}</span><span class="level l${task.level}">${levels[task.level]}</span><span class="arrow">›</span>`;
    button.onclick = () => showTask(task);
    items.append(button);
  }
  if (!items.children.length) items.textContent = 'Подходящих задач нет.';
}

function showTask(task) {
  renderTask(byId('popup'), task, renderList);
  dialog.showModal();
  dialog.scrollTop=0;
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
byId('start').onclick = () => showTask(tasks[0]);
document.querySelector('.close').onclick = () => dialog.close();

renderList();
window.addEventListener('pageshow', renderList);
window.addEventListener('storage', renderList);
