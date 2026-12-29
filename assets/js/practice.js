function starterCode(task, language) {
  if (language === 'Python')
    return 'def solve(' + task.params.join(', ') + '):\n    # Напиши решение\n    pass';
  const params = task.array
    ? 'int ' + task.params[0] + '[], int n'
    : task.params.map((name) => 'int ' + name).join(', ');
  return 'int solve(' + params + ') {\n    // Напиши решение\n    return 0;\n}';
}

function prepareTests(task, language) {
  return task.cases.map((values) => {
    const args = values.slice(0, -1);
    if (task.array && language === 'C++') args.push(args[0].length);
    return { args, expected: values.at(-1) };
  });
}

function formatCall(args) {
  return (
    'solve(' +
    args.map((value) => (Array.isArray(value) ? '[' + value.join(', ') + ']' : value)).join(', ') +
    ')'
  );
}

function renderTask(panel, task, onSolved) {
  panel.innerHTML = `
    <div class="workspace">
      <section class="problem">
        <div class="eyebrow">Практика &nbsp; / &nbsp; Задача ${number(task.index + 1)}</div>
        <h2 id="task-title">${task.title}</h2>
        <p>${task.prompt}</p>
        <p class="limits">${task.limits}</p>
        <h3>Примеры</h3>
        <pre class="examples"></pre>
        <details><summary>Подсказка</summary><p>${task.hint}</p></details>
        <a>Повторить тему →</a>
      </section>
      <section class="solution">
        <div class="toolbar">
          <select aria-label="Язык решения"><option>Python</option><option>C++</option></select>
          <button type="button" class="reset">Сбросить код</button>
        </div>
        <p class="instructions"></p>
        <div class="source">
          <div class="gutter" aria-hidden="true"></div>
          <textarea aria-label="Код решения" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="16384" wrap="off"></textarea>
        </div>
        <div class="actions">
          <button class="run" type="button">▷ &nbsp;Примеры</button>
          <button class="primary" type="button">Проверить решение</button>
        </div>
        <div class="verdict" role="status" aria-live="polite"></div>
        <details class="support"><summary>Что поддерживает редактор</summary><p></p></details>
      </section>
    </div>`;
  const find = (selector) => panel.querySelector(selector);
  find('a').href = onSolved ? new URL(task.lesson.url, siteRoot) : '#lesson-title';
  const editor = find('textarea');
  const language = find('select');
  const status = find('.verdict');
  const gutter = find('.gutter');
  const draftKey = () => 'cw.draft.' + task.id + '.' + language.value;
  const preference = 'cw.language.' + task.id;
  language.value = task.lesson.language;
  try {
    const saved = localStorage.getItem(preference);
    if (['Python', 'C++'].includes(saved)) language.value = saved;
  } catch {}

  function showMessage(text, state = '') {
    status.textContent = text;
    status.className = 'verdict ' + state;
    if (text && state && editor.readOnly) status.scrollIntoView({ block: 'nearest' });
  }
  function updateLines() {
    gutter.textContent = editor.value
      .split('\n')
      .map((_, i) => i + 1)
      .join('\n');
    gutter.scrollTop = editor.scrollTop;
  }
  function saveDraft() {
    updateLines();
    showMessage('');
    try {
      localStorage.setItem(draftKey(), editor.value);
      localStorage.setItem(preference, language.value);
    } catch {}
  }
  function loadLanguage() {
    const cpp = language.value === 'C++';
    const examples = prepareTests(task, language.value).slice(0, 2);
    find('.examples').textContent = examples
      .map((test) => formatCall(test.args) + ' → ' + test.expected)
      .join('\n');
    find('.instructions').textContent =
      'Верни целое число из solve через return.' + (cpp && task.array ? ' Параметр n — длина массива.' : '');
    find('.support p').textContent =
      'Проверка вызывает функцию solve. ' +
      (cpp
        ? 'Доступны int, массивы, if, for, while, min, max, abs и swap. Без main, заголовков и контейнеров STL.'
        : 'Python 3.12 в браузере. Можно использовать классы, вспомогательные функции и доступные модули стандартной библиотеки.') +
      ' Ввод с клавиатуры и вывод на экран не используются. Лимит проверки — 3 секунды. Ctrl + Enter запускает все тесты.';
    editor.value = starterCode(task, language.value);
    try {
      editor.value = localStorage.getItem(draftKey()) ?? editor.value;
    } catch {}
    editor.scrollTop = 0;
    updateLines();
    showMessage(solved.has(task.id) ? 'Задача уже решена.' : '', 'l0');
  }
  language.onchange = () => {
    loadLanguage();
    try {
      localStorage.setItem(preference, language.value);
    } catch {}
  };
  editor.oninput = saveDraft;
  editor.onscroll = () => (gutter.scrollTop = editor.scrollTop);
  enableTabIndentation(editor);
  editor.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || editor.readOnly) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      check(false);
      return;
    }
    const line = editor.value.slice(0, editor.selectionStart).split('\n').at(-1);
    const indent = line.match(/^ */)[0] + (/[:{]\s*$/.test(line) ? '    ' : '');
    event.preventDefault();
    editor.setRangeText('\n' + indent, editor.selectionStart, editor.selectionEnd, 'end');
    saveDraft();
  });
  find('.reset').onclick = () => {
    if (
      editor.value !== starterCode(task, language.value) &&
      !confirm('Заменить текущий код начальной заготовкой?')
    )
      return;
    editor.value = starterCode(task, language.value);
    saveDraft();
    editor.focus();
  };
  async function check(examplesOnly) {
    if (editor.readOnly) return;
    const tests = prepareTests(task, language.value).slice(0, examplesOnly ? 2 : task.cases.length);
    const controls = panel.querySelectorAll('button,select');
    editor.readOnly = true;
    controls.forEach((control) => (control.disabled = true));
    showMessage('Проверяем…');
    try {
      const results = language.value==='Python'?await checkPythonTask(editor.value,tests):await runSolution(
        language.value,
        editor.value,
        'solve',
        tests.map(({ args }) => ({ args })),
      );
      if (!editor.isConnected) return;
      for (const [index, test] of tests.entries()) {
        const { result, error } = results[index];
        if (error || result !== test.expected) {
          const actual = result === undefined ? 'нет значения. Проверь return.' : String(result);
          const reason = error ? 'Ошибка: ' + error : 'Получено: ' + actual;
          showMessage(
            'Тест ' +
              (index + 1) +
              ' из ' +
              tests.length +
              ' не пройден\n' +
              formatCall(test.args) +
              '\nОжидалось: ' +
              test.expected +
              '\n' +
              reason,
            'l2',
          );
          return;
        }
      }
      if (examplesOnly) {
        showMessage('Оба примера пройдены. Проверь решение на всех тестах.', 'l0');
        return;
      }
      showMessage('Решение принято! Пройдено тестов: ' + tests.length + ' из ' + tests.length + '.', 'l0');
      updateProgress();
      solved.add(task.id);
      try {
        localStorage.setItem('cw.solutions.v1', JSON.stringify([...solved]));
      } catch {}
      updateProgress();
      onSolved?.();
    } catch (error) {
      showMessage('Ошибка: ' + error.message, 'l2');
    } finally {
      editor.readOnly = false;
      controls.forEach((control) => (control.disabled = false));
    }
  }
  find('.run').onclick = () => check(true);
  find('.primary').onclick = () => check(false);
  loadLanguage();
}
