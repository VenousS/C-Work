(function () {
  let backpack = ['меч', 'щит', 'карта'];
  const commandHistory = [];
  const formatStringList = (items) => '[' + items.map((item) => '"' + item + '"').join(', ') + ']';

  function logCommand(command) {
    commandHistory.push(command);
    if (commandHistory.length > 6) commandHistory.shift();
    getElement('blog').textContent = commandHistory.join('\n');
  }

  function createListCell(index, value) {
    const cell = document.createElement('div');
    const indexLabel = document.createElement('span');
    indexLabel.className = 'ix';
    indexLabel.textContent = index;
    const valueLabel = document.createElement('span');
    valueLabel.textContent = value;
    cell.append(indexLabel, valueLabel);
    return cell;
  }

  function renderBackpack(highlightedIndex) {
    const container = getElement('bag');
    container.innerHTML = '';
    backpack.forEach((item, index) => {
      const cell = createListCell(index, item);
      cell.className = 'item click' + (index === highlightedIndex ? ' flash' : '');

      cell.title = 'нажми, чтобы убрать';
      cell.onclick = () => {
        logCommand('bag.remove("' + item + '")');
        backpack.splice(backpack.indexOf(item), 1);
        getElement('bmsg').textContent = '';
        renderBackpack();
      };
      container.appendChild(cell);
    });
    if (!backpack.length) container.innerHTML = '<span class="mut">[] список пуст</span>';
    getElement('brepr').textContent =
      'bag = ' + formatStringList(backpack) + '\nlen(bag) = ' + backpack.length;
  }
  const readItemName = () => getElement('bi').value.trim() || 'предмет';

  function isBackpackFull() {
    if (backpack.length >= 10) {
      getElement('bmsg').textContent = 'В рюкзаке нет места: максимум 10 предметов.';
      return true;
    }
    getElement('bmsg').textContent = '';
    return false;
  }
  getElement('badd').onclick = () => {
    if (isBackpackFull()) return;
    const itemName = readItemName();
    logCommand('bag.append("' + itemName + '")');
    backpack.push(itemName);
    renderBackpack(backpack.length - 1);
  };
  getElement('bins').onclick = () => {
    if (isBackpackFull()) return;
    const itemName = readItemName();
    logCommand('bag.insert(0, "' + itemName + '")');
    backpack.unshift(itemName);
    renderBackpack(0);
  };
  getElement('bpop').onclick = () => {
    if (!backpack.length) {
      logCommand('bag.pop()   # ошибка');
      getElement('bmsg').textContent = 'IndexError: pop from empty list. Из пустого списка нечего доставать.';
      return;
    }
    getElement('bmsg').textContent = '';
    const removedItem = backpack.pop();
    logCommand('bag.pop()   # вернул "' + removedItem + '"');
    renderBackpack();
  };
  getElement('bclr').onclick = () => {
    getElement('bmsg').textContent = '';
    logCommand('bag.clear()');
    backpack = [];
    renderBackpack();
  };
  renderBackpack();

  const ANIMALS = ['кот', 'пёс', 'лиса', 'ёж', 'сова', 'заяц', 'волк', 'мышь', 'утка', 'лось'];
  let indexQuestion,
    questionAnswered = false,
    correctAnswers = 0,
    attempts = 0;

  function nextIndexQuestion() {
    questionAnswered = false;
    const animals = shuffledCopy(ANIMALS).slice(0, 5),
      requestedIndex = randomInt(-5, 4);
    indexQuestion = {
      animals,
      requestedIndex,
      correctIndex: (requestedIndex + 5) % 5,
    };
    getElement('icode').textContent =
      'animals = ' + formatStringList(animals) + '\nprint(animals[' + requestedIndex + '])';
    const container = getElement('ibox');
    container.innerHTML = '';
    animals.forEach((animal, index) => {
      const cell = createListCell(index, animal);
      cell.className = 'item click';
      cell.id = 'ib' + index;

      const negativeIndexLabel = document.createElement('span');
      negativeIndexLabel.className = 'ng';
      negativeIndexLabel.textContent = index - 5;
      cell.append(negativeIndexLabel);
      cell.onclick = () => checkIndex(index);
      container.appendChild(cell);
    });
    getElement('imsg').textContent = '';
    getElement('imsg').className = 'res';
  }

  function checkIndex(index) {
    if (questionAnswered) return;
    questionAnswered = true;
    attempts++;
    const feedback = getElement('imsg'),
      correctAnimal = indexQuestion.animals[indexQuestion.correctIndex];
    getElement('ib' + indexQuestion.correctIndex).classList.add('cur');
    if (index === indexQuestion.correctIndex) {
      correctAnswers++;
      feedback.className = 'res ok';
      feedback.textContent =
        'Верно. animals[' + indexQuestion.requestedIndex + '] это "' + correctAnimal + '".';
    } else {
      feedback.className = 'res bad';
      feedback.textContent =
        'Нет. animals[' +
        indexQuestion.requestedIndex +
        '] это "' +
        correctAnimal +
        '", он стоит под номером ' +
        indexQuestion.correctIndex +
        '.';
    }
    getElement('iscore').textContent = 'Верных ответов: ' + correctAnswers + ' из ' + attempts;
  }
  getElement('inext').onclick = nextIndexQuestion;
  nextIndexQuestion();

  const OPERATIONS = {
    sum: {
      variableName: 'total',
      code: (list) => 'total = 0\nfor x in ' + list + ':\n    total += x\nprint(total)',
      init: () => 0,
      step: (total, value) => total + value,
    },
    max: {
      variableName: 'best',
      code: (list) =>
        'best = ' + list + '[0]\nfor x in ' + list + ':\n    if x > best:\n        best = x\nprint(best)',
      init: (values) => values[0],
      step: (maximum, value) => (value > maximum ? value : maximum),
    },
    even: {
      variableName: 'count',
      code: (list) =>
        'count = 0\nfor x in ' + list + ':\n    if x % 2 == 0:\n        count += 1\nprint(count)',
      init: () => 0,
      step: (count, value) => (value % 2 === 0 ? count + 1 : count),
    },
  };
  const readNumbers = () =>
    getElement('lin')
      .value.split(',')
      .map((token) => token.trim())
      .filter((token) => token !== '')
      .map(Number)
      .filter(Number.isFinite)
      .slice(0, 8);

  function renderNumbers(values, currentIndex) {
    const container = getElement('lbox');
    container.innerHTML = '';
    values.forEach((value, index) => {
      const cell = createListCell(index, value);
      cell.className = 'item' + (index === currentIndex ? ' cur' : '');

      container.appendChild(cell);
    });
  }

  function updateListCode() {
    const values = readNumbers();
    renderNumbers(values);
    getElement('lcode').textContent =
      'numbers = [' + values.join(', ') + ']\n' + OPERATIONS[getElement('lop').value].code('numbers');
    getElement('lstate').textContent = '';
    getElement('lres').textContent = '';
  }
  getElement('lin').oninput = updateListCode;
  getElement('lop').onchange = updateListCode;
  updateListCode();
  let listRunning = false;
  getElement('lrun').onclick = async () => {
    const values = readNumbers();
    if (listRunning) return;
    if (!values.length) {
      getElement('lres').className = 'res bad';
      getElement('lres').textContent = 'Впиши хотя бы одно число.';
      return;
    }
    listRunning = true;
    getElement('lrun').disabled = true;
    const operation = OPERATIONS[getElement('lop').value];
    let accumulator = operation.init(values);
    getElement('lres').textContent = '';
    for (let index = 0; index < values.length; index++) {
      renderNumbers(values, index);
      accumulator = operation.step(accumulator, values[index]);
      getElement('lstate').textContent =
        'x = ' + values[index] + ',   ' + operation.variableName + ' = ' + accumulator;
      await sleep(650);
    }
    renderNumbers(values);
    getElement('lres').className = 'res ok';
    getElement('lres').textContent = 'print выведет: ' + accumulator;
    listRunning = false;
    getElement('lrun').disabled = false;
  };
})();
