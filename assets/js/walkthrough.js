(function () {
  const box = byId('walk');
  const guide = JSON.parse(box.querySelector('template').content.textContent);
  const { steps } = guide;
  box.insertAdjacentHTML(
    'beforeend',
    `
<div class="trace">
  <div class="listing" aria-label="Строки программы"></div>
  <div class="memory"></div>
</div>
<div class="step-controls">
<button class="backward sec" aria-label="Предыдущий шаг">←</button>
<input type="range" min="1" value="1" max="${steps.length}" aria-label="Шаг программы">
<small></small>
<button class="forward">Далее →</button>
</div>
<p class="explanation" aria-live="polite"></p>
<details class="sandbox"><summary>Изменить код и запустить</summary><textarea maxlength="16384" aria-label="Код из разбора" spellcheck="false"></textarea><label>Ввод<input type="text" placeholder="Для input()"></label></details>
`,
  );
  const find = (selector) => box.querySelector(selector);
  const listing = find('.listing');
  const slider = find('input[type=range]');
  const back = find('.backward');
  const forward = find('.forward');
  const memory = find('.memory');
  let position = 0;
  for (const [i, source] of guide.code.split('\n').entries()) {
    const line = document.createElement('div');
    const index = document.createElement('span');
    index.textContent = i + 1;
    line.append(index, source);
    listing.append(line);
  }
  function render(index) {
    position = index;
    const frame = steps[index];
    slider.value = index + 1;
    back.disabled = index === 0;
    forward.textContent = index === steps.length - 1 ? 'Сначала ↺' : 'Далее →';
    find('small').textContent = index + 1 + ' / ' + steps.length;
    find('.explanation').textContent = frame.comment;
    [...listing.children].forEach((row, i) => row.classList.toggle('executed', i + 1 === frame.line));
    const line = listing.children[frame.line - 1];
    listing.scrollTop = line.offsetTop - listing.clientHeight / 2;
    memory.replaceChildren();
    for (const pair of frame.state.split(';')) {
      const separator = pair.indexOf(':');
      const item = document.createElement('div');
      const label = document.createElement('small');
      const value = document.createElement('strong');
      label.textContent = pair.slice(0, separator);
      value.textContent = pair.slice(separator + 1);
      item.append(label, value);
      memory.append(item);
    }
  }
  back.onclick = () => render(Math.max(0, position - 1));
  forward.onclick = () => render((position + 1) % steps.length);
  slider.oninput = () => render(Number(slider.value) - 1);
  render(0);
  const edit = find('.sandbox');
  edit.id = 'walk-editor';
  edit.querySelector('textarea').value = guide.code;
  setupLab(edit, false);
  const quiz = byId('quiz');
  const question = document.createElement('h2');
  question.textContent = guide.question;
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'status');
  quiz.append(question);
  const choices = shuffledCopy(guide.answers);
  for (const answer of choices) {
    const button = document.createElement('button');
    button.className = 'sec';
    button.textContent = answer;
    button.onclick = () => {
      const right = answer === guide.answers[0];
      button.classList.add(right ? 'correct' : 'incorrect');
      feedback.className = right ? 'l0' : 'l2';
      feedback.textContent = right
        ? 'Верно. ' + guide.explain
        : 'Пока нет. Посмотри, как изменяются значения в разборе, и выбери другой ответ.';
      if (right) quiz.querySelectorAll('button').forEach((choice) => (choice.disabled = true));
    };
    quiz.append(button);
  }
  quiz.append(feedback);
})();
