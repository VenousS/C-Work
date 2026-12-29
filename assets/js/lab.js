function setupLab(section, graded) {
  const editor = section.querySelector('textarea');
  const initial = editor.value;
  const key = 'cw.lab.' + currentLesson.url + '.' + section.id;
  const tests = graded ? JSON.parse(section.querySelector('template').content.textContent) : [];
  try {
    editor.value = localStorage.getItem(key) ?? initial;
  } catch {}
  editor.rows = Math.min(24, Math.max(6, initial.split('\n').length + 2));
  editor.style.height = 'auto';
  editor.wrap = 'off';
  const actions = document.createElement('div');
  const result = document.createElement('pre');
  result.className = 'output';
  result.setAttribute('role', 'status');
  result.hidden = true;
  actions.innerHTML =
    '<button class="primary">' +
    (graded ? 'Проверить код' : '▷ Запустить') +
    '</button><button class="sec">Сбросить</button>';
  const [start, reset] = actions.children;
  if (graded) section.append(actions, result);
  else section.querySelector('label').after(actions, result);
  enableTabIndentation(editor);
  function save() {
    try {
      localStorage.setItem(key, editor.value);
    } catch {}
    result.hidden = true;
  }
  editor.oninput = save;
  reset.onclick = () => {
    if (editor.value !== initial && !confirm('Вернуть исходный код?')) return;
    editor.value = initial;
    save();
  };
  editor.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || editor.readOnly) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      start.click();
      return;
    }
    const line = editor.value.slice(0, editor.selectionStart).split('\n').at(-1);
    const indent = line.match(/^ */)[0] + (line.trimEnd().endsWith(':') ? '    ' : '');
    if (indent) {
      e.preventDefault();
      editor.setRangeText('\n' + indent, editor.selectionStart, editor.selectionEnd, 'end');
      save();
    }
  });
  start.onclick = async () => {
    editor.readOnly = start.disabled = reset.disabled = true;
    result.hidden = false;
    result.className = 'output';
    result.textContent = pythonReady ? 'Выполняем…' : 'Загрузка Python · 9 МБ…';
    try {
      if (!graded) {
        const input = section.querySelector('input').value;
        result.textContent =
          (await runPython(editor.value, input + '\n')) || 'Программа завершилась без вывода.';
        return;
      }
      const outcomes = await checkPython(editor.value, tests, section.dataset.setup === 'after');
      const failure = outcomes.findIndex((entry) => !entry.ok);
      if (failure === -1 && outcomes.length === tests.length) {
        result.textContent = 'Готово! Пройдено тестов: ' + tests.length + ' из ' + tests.length + '.';
        result.classList.add('l0');
        saveMark(section.id === 'debug' ? 'debug' : 'code');
      } else {
        const [setup, expression, expected] = tests[failure];
        result.textContent =
          'Тест ' +
          (failure + 1) +
          ' · ' +
          [setup, expression === 'OUTPUT' ? 'Вывод' : expression].filter(Boolean).join(' → ') +
          '\nОжидалось: ' +
          expected +
          '\nПолучено: ' +
          outcomes[failure].actual;
        result.classList.add('l2');
      }
    } catch (error) {
      result.classList.add('l2');
      result.textContent = error.message;
    } finally {
      editor.readOnly = start.disabled = reset.disabled = false;
    }
  };
}
setupLab(byId('experiment'), false);
setupLab(byId('debug'), true);
setupLab(byId('assignment'), true);
setupMission(byId('mission'), currentLesson.number);
