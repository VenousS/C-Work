(function () {
  const formatTimes = (n) =>
    n + ' ' + (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'раза' : 'раз');

  const lane = getElement('pyLane');
  for (let i = 0; i < 30; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.id = 'pl' + i;
    cell.textContent = i;
    lane.appendChild(cell);
  }

  function readRangeSettings() {
    return { start: +getElement('rs').value, stop: +getElement('re').value, step: +getElement('rp').value };
  }

  function formatRangeCode(start, stop, step) {
    return 'for i in range(' + start + ', ' + stop + ', ' + step + '):\n    print(i)';
  }

  function updateRangeCode() {
    const { start, stop, step } = readRangeSettings();
    getElement('rsv').textContent = start;
    getElement('rev').textContent = stop;
    getElement('rpv').textContent = step;
    getElement('rcode').textContent = formatRangeCode(start, stop, step);
  }
  ['rs', 're', 'rp'].forEach((id) => (getElement(id).oninput = updateRangeCode));
  updateRangeCode();
  let rangeRunning = false;
  getElement('rrun').onclick = async () => {
    if (rangeRunning) return;
    rangeRunning = true;
    getElement('rrun').disabled = true;
    const { start, stop, step } = readRangeSettings(),
      output = [];
    for (let i = 0; i < 30; i++) {
      const cell = getElement('pl' + i);
      cell.className = 'cell';
      cell.textContent = i;
    }
    getElement('rout').textContent = '';
    getElement('rnote').textContent = '';
    for (let i = start; i < stop; i += step) {
      const cell = getElement('pl' + i);
      cell.className = 'cell cur';
      cell.textContent = '🐸';
      await sleep(260);
      cell.className = 'cell vis';
      cell.textContent = i;
      output.push(i);
      getElement('rout').textContent = output.join(' ');
    }
    getElement('rnote').textContent = output.length
      ? 'Цикл сделал ' +
        formatTimes(output.length) +
        '. Число ' +
        stop +
        ' не попало в список, потому что stop не берётся.'
      : 'Цикл не сделал ни одного шага: start уже не меньше stop.';
    rangeRunning = false;
    getElement('rrun').disabled = false;
  };

  let question,
    correctStreak = 0;

  function nextQuestion() {
    const start = randomInt(0, 5),
      step = randomInt(1, 4),
      stop = start + randomInt(3, 18),
      sequence = [];
    for (let i = start; i < stop; i += step) sequence.push(i);
    question = {
      sequence,
    };
    getElement('qcode').textContent = formatRangeCode(start, stop, step);
    getElement('qans').value = '';
    getElement('qmsg').textContent = '';
    getElement('qmsg').className = 'res';
  }
  getElement('qchk').onclick = () => {
    const answer = getElement('qans').value.trim();
    if (answer === '') return;
    const lastValue = question.sequence[question.sequence.length - 1],
      feedback = getElement('qmsg');
    if (+answer === lastValue) {
      correctStreak++;
      feedback.className = 'res ok';
      feedback.textContent = 'Верно. Последнее число: ' + lastValue + '.';
    } else {
      correctStreak = 0;
      feedback.className = 'res bad';
      feedback.textContent =
        'Не так. Цикл напечатает: ' + question.sequence.join(' ') + '. Последнее число: ' + lastValue + '.';
    }
    getElement('qscore').textContent = 'Верных ответов подряд: ' + correctStreak;
  };
  getElement('qnext').onclick = nextQuestion;
  nextQuestion();

  function readSavingsSettings() {
    return {
      goal: +getElement('wg').value,
      dailyAmount: +getElement('wd').value,
      skipDeposit: getElement('wf').checked,
    };
  }

  function updateWhileCode() {
    const { goal, dailyAmount, skipDeposit } = readSavingsSettings();
    getElement('wgv').textContent = goal;
    getElement('wdv').textContent = dailyAmount;
    getElement('wcode').textContent =
      'money = 0\ndays = 0\nwhile money < ' +
      goal +
      ':\n' +
      (skipDeposit ? '' : '    money += ' + dailyAmount + '\n') +
      '    days += 1\nprint(days)';
  }
  ['wg', 'wd', 'wf'].forEach((id) => (getElement(id).oninput = updateWhileCode));
  updateWhileCode();
  let whileRunning = false;
  getElement('wrun').onclick = async () => {
    if (whileRunning) return;
    whileRunning = true;
    getElement('wrun').disabled = true;
    const { goal, dailyAmount, skipDeposit } = readSavingsSettings();
    let money = 0,
      days = 0,
      log = '';
    const progress = getElement('pyFill');
    progress.style.width = '0%';
    getElement('wlog').textContent = '';
    getElement('wnote').textContent = '';
    const delay = Math.min(350, 3000 / Math.ceil(goal / dailyAmount));
    const updateProgress = () => {
      log += 'день ' + days + ': в копилке ' + money + '\n';
      getElement('wlog').textContent = log;
      progress.style.width = Math.min(100, (money / goal) * 100) + '%';
    };
    if (!skipDeposit) {
      while (money < goal) {
        money += dailyAmount;
        days++;
        updateProgress();
        await sleep(delay);
      }
      getElement('wnote').textContent =
        'Цель достигнута за ' + days + ' дней. print(days) выведет ' + days + '.';
    } else {
      for (let k = 0; k < 8; k++) {
        days++;
        updateProgress();
        await sleep(300);
      }
      getElement('wnote').textContent =
        'Деньги не растут, условие money < ' +
        goal +
        ' всегда верно. Такой цикл никогда не закончится. Мы остановили показ сами.';
    }
    whileRunning = false;
    getElement('wrun').disabled = false;
  };

  const LINE_PUZZLES = [
    {
      lines: ['n = 1', 'while n <= 3:', '    print(n)', '    n += 1'],
      output: '1 2 3',
    },
    {
      lines: ['total = 0', 'for i in range(1, 5):', '    total += i', 'print(total)'],
      output: '10',
    },
    {
      lines: ['word = "ура"', 'for i in range(3):', '    print(word)'],
      output: 'ура ура ура',
    },
    {
      lines: ['x = 10', 'while x > 0:', '    x -= 4', 'print(x)'],
      output: '-2',
    },
  ];
  setupLinePuzzle('pz', LINE_PUZZLES, 'Верно. Программа напечатает: ');
})();
