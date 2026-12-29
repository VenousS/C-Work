(function () {
  const formatArray = (values) => '[' + values.join(', ') + ']';
  const SORT_EXAMPLES = {
    bubble: `void bubbleSort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                swap(a[j], a[j + 1]);
            }
        }
    }
}`,
    selection: `void selectionSort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int mn = i;
        for (int j = i + 1; j < n; j++) {
            if (a[j] < a[mn]) mn = j;
        }
        swap(a[i], a[mn]);
    }
}`,
    insertion: `void insertionSort(int a[], int n) {
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }
}`,
    quick: `void quickSort(int a[], int l, int r) {
    if (l >= r) return;
    int pivot = a[r];
    int i = l;
    for (int j = l; j < r; j++) {
        if (a[j] < pivot) {
            swap(a[i], a[j]);
            i++;
        }
    }
    swap(a[i], a[r]);
    quickSort(a, l, i - 1);
    quickSort(a, i + 1, r);
}`,
  };
  document
    .querySelectorAll('[data-code]')
    .forEach((block) => (block.textContent = SORT_EXAMPLES[block.dataset.code]));

  function* bubbleSortSteps(values) {
    for (let i = 0; i < values.length - 1; i++)
      for (let j = 0; j < values.length - 1 - i; j++) {
        yield ['c', j, j + 1];
        if (values[j] > values[j + 1]) {
          [values[j], values[j + 1]] = [values[j + 1], values[j]];
          yield ['m', j, j + 1];
        }
      }
  }

  function* selectionSortSteps(values) {
    for (let i = 0; i < values.length - 1; i++) {
      let minimumIndex = i;
      for (let j = i + 1; j < values.length; j++) {
        yield ['c', j, minimumIndex];
        if (values[j] < values[minimumIndex]) minimumIndex = j;
      }
      if (minimumIndex !== i) {
        [values[i], values[minimumIndex]] = [values[minimumIndex], values[i]];
        yield ['m', i, minimumIndex];
      }
    }
  }

  function* insertionSortSteps(values) {
    for (let i = 1; i < values.length; i++) {
      const key = values[i];
      let j = i - 1;
      while (j >= 0) {
        yield ['c', j, j + 1];
        if (values[j] > key) {
          values[j + 1] = values[j];
          yield ['m', j, j + 1];
          j--;
        } else break;
      }
      values[j + 1] = key;
      yield ['p', j + 1];
    }
  }

  function* quickSortSteps(values, left, right) {
    if (left >= right) return;
    const pivot = values[right];
    let partitionIndex = left;
    for (let j = left; j < right; j++) {
      yield ['c', j, right];
      if (values[j] < pivot) {
        if (partitionIndex !== j) {
          [values[partitionIndex], values[j]] = [values[j], values[partitionIndex]];
          yield ['m', partitionIndex, j];
        }
        partitionIndex++;
      }
    }
    if (partitionIndex !== right) {
      [values[partitionIndex], values[right]] = [values[right], values[partitionIndex]];
      yield ['m', partitionIndex, right];
    }
    yield* quickSortSteps(values, left, partitionIndex - 1);
    yield* quickSortSteps(values, partitionIndex + 1, right);
  }
  const ALGORITHM_NAMES = {
    bubble: 'Пузырьком',
    selection: 'Выбором',
    insertion: 'Вставками',
    quick: 'Быстрая',
  };
  const createSortSteps = (algorithm, values) =>
    algorithm === 'bubble'
      ? bubbleSortSteps(values)
      : algorithm === 'selection'
        ? selectionSortSteps(values)
        : algorithm === 'insertion'
          ? insertionSortSteps(values)
          : quickSortSteps(values, 0, values.length - 1);
  let selectedAlgorithm = 'bubble',
    initialValues = [],
    values = [],
    sortRunning = false;

  function renderBars(highlighted, highlightClass) {
    const size = values.length;
    getElement('vbars').innerHTML = values
      .map(
        (value, index) =>
          '<div class="bar ' +
          (highlighted && highlighted.includes(index) ? highlightClass : '') +
          '" style="height:' +
          (value / size) * 100 +
          '%">' +
          (size <= 16 ? value : '') +
          '</div>',
      )
      .join('');
  }

  function updateAlgorithmSelection() {
    document
      .querySelectorAll('#vtabs button')
      .forEach((button) => (button.className = button.dataset.a === selectedAlgorithm ? 'on' : 'sec'));
    getElement('vcode').textContent = SORT_EXAMPLES[selectedAlgorithm];
  }
  document.querySelectorAll('#vtabs button').forEach(
    (button) =>
      (button.onclick = () => {
        if (sortRunning) return;
        selectedAlgorithm = button.dataset.a;
        updateAlgorithmSelection();
      }),
  );

  function resetVisualizer() {
    const size = +getElement('vn').value;
    getElement('vnv').textContent = size;
    getElement('vsv').textContent = getElement('vs').value;
    initialValues = shuffledCopy(
      Array.from(
        {
          length: size,
        },
        (_, i) => i + 1,
      ),
    );
    values = initialValues.slice();
    renderBars();
    getElement('vc').textContent = 0;
    getElement('vm').textContent = 0;
    getElement('vstep').textContent = '';
  }
  getElement('vn').oninput = () => {
    if (!sortRunning) resetVisualizer();
  };
  getElement('vs').oninput = () => {
    getElement('vsv').textContent = getElement('vs').value;
  };
  getElement('vnew').onclick = () => {
    if (!sortRunning) resetVisualizer();
  };

  function setSortBusy(disabled) {
    sortRunning = disabled;
    setControlsDisabled(['vrun', 'vall', 'vnew', 'vn'], disabled);
  }

  async function runSort(algorithm, fast) {
    values = initialValues.slice();
    let comparisons = 0,
      moves = 0;
    renderBars();
    for (const step of createSortSteps(algorithm, values)) {
      if (step[0] === 'c') comparisons++;
      else if (step[0] === 'm') moves++;
      getElement('vc').textContent = comparisons;
      getElement('vm').textContent = moves;
      if (step[0] === 'c') {
        renderBars([step[1], step[2]], 'hi');
        getElement('vstep').textContent = 'Сравниваем ' + values[step[1]] + ' и ' + values[step[2]];
      } else if (step[0] === 'm') {
        renderBars([step[1], step[2]], 'mv');
        getElement('vstep').textContent = 'Переставляем элементы на местах ' + step[1] + ' и ' + step[2];
      } else {
        renderBars([step[1]], 'mv');
        getElement('vstep').textContent = 'Ставим элемент на своё место';
      }
      await sleep(fast ? 6 : +getElement('vs').value);
    }
    renderBars(
      values.map((_, i) => i),
      'fin',
    );
    getElement('vstep').textContent = 'Готово.';
    addHistoryRow('vhist', 8, ALGORITHM_NAMES[algorithm], values.length, comparisons, moves);
  }
  getElement('vrun').onclick = async () => {
    if (sortRunning) return;
    setSortBusy(true);
    await runSort(selectedAlgorithm, false);
    setSortBusy(false);
  };
  getElement('vall').onclick = async () => {
    if (sortRunning) return;
    setSortBusy(true);
    for (const algorithm of ['bubble', 'selection', 'insertion', 'quick']) await runSort(algorithm, true);
    getElement('vstep').textContent = 'Все четыре готовы. Сравни цифры в таблице.';
    setSortBusy(false);
  };
  updateAlgorithmSelection();
  resetVisualizer();

  let manualValues = [],
    selectedIndex = -1,
    moveCount = 0,
    manualSolved = false,
    minimumMoves = 0;

  function startManualSort() {
    const size = 7;
    manualValues = shuffledCopy(
      Array.from(
        {
          length: size,
        },
        (_, i) => i + 1,
      ),
    );
    selectedIndex = -1;
    moveCount = 0;
    manualSolved = false;
    const sortedCopy = manualValues.slice();
    minimumMoves = 0;
    for (let i = 0; i < size - 1; i++) {
      let minimumIndex = i;
      for (let j = i + 1; j < size; j++) if (sortedCopy[j] < sortedCopy[minimumIndex]) minimumIndex = j;
      if (minimumIndex !== i) {
        [sortedCopy[i], sortedCopy[minimumIndex]] = [sortedCopy[minimumIndex], sortedCopy[i]];
        minimumMoves++;
      }
    }
    getElement('mmsg').textContent = '';
    getElement('mmsg').className = 'res';
    renderManualBars();
  }

  function renderManualBars() {
    const container = getElement('mbars');
    container.innerHTML = '';
    manualValues.forEach((value, index) => {
      const bar = document.createElement('div');
      bar.className = 'bar' + (index === selectedIndex ? ' sel' : '');
      bar.style.height = (value / manualValues.length) * 100 + '%';
      bar.textContent = value;
      bar.onclick = () => selectBar(index);
      container.appendChild(bar);
    });
    getElement('mcount').textContent = moveCount;
  }

  function selectBar(index) {
    if (manualSolved) return;
    if (selectedIndex < 0) selectedIndex = index;
    else if (selectedIndex === index) selectedIndex = -1;
    else {
      [manualValues[selectedIndex], manualValues[index]] = [manualValues[index], manualValues[selectedIndex]];
      moveCount++;
      selectedIndex = -1;
      if (manualValues.every((value, position) => value === position + 1)) {
        manualSolved = true;
        const feedback = getElement('mmsg');
        feedback.className = 'res ok';
        feedback.textContent =
          'Готово за ' +
          moveCount +
          ' обменов. Сортировка выбором сделала бы ' +
          minimumMoves +
          '. ' +
          (moveCount < minimumMoves
            ? 'Ты справился лучше алгоритма.'
            : moveCount === minimumMoves
              ? 'Столько же, сколько алгоритм.'
              : 'Алгоритм справился бы быстрее. Попробуй ещё раз.');
      }
    }
    renderManualBars();
  }
  getElement('mnewb').onclick = startManualSort;
  startManualSort();

  function simulatePasses(algorithm, values, passCount) {
    const result = values.slice(),
      size = result.length;
    if (algorithm === 'bubble') {
      for (let pass = 0; pass < passCount; pass++)
        for (let j = 0; j < size - 1 - pass; j++)
          if (result[j] > result[j + 1]) [result[j], result[j + 1]] = [result[j + 1], result[j]];
    } else if (algorithm === 'selection') {
      for (let i = 0; i < passCount; i++) {
        let minimumIndex = i;
        for (let j = i + 1; j < size; j++) if (result[j] < result[minimumIndex]) minimumIndex = j;
        [result[i], result[minimumIndex]] = [result[minimumIndex], result[i]];
      }
    } else {
      for (let i = 1; i <= passCount; i++) {
        const key = result[i];
        let j = i - 1;
        while (j >= 0 && result[j] > key) {
          result[j + 1] = result[j];
          j--;
        }
        result[j + 1] = key;
      }
    }
    return result;
  }
  const PASS_EXPLANATIONS = {
    bubble: 'Пузырёк за проход сравнивает соседей и выносит самое большое число в конец.',
    selection:
      'Выбором на первое место ставится самое маленькое число, на второе самое маленькое из оставшихся, и так далее.',
    insertion:
      'Вставками на каждом шаге берётся следующий элемент и вставляется на своё место среди уже отсортированных слева. Правая часть пока не тронута.',
  };
  const PASS_NAMES = {
    bubble: 'пузырьком',
    selection: 'выбором',
    insertion: 'вставками',
  };
  let prediction,
    correctPredictions = 0,
    predictionAttempts = 0,
    predictionLocked = false;

  function nextPrediction() {
    predictionLocked = false;
    const algorithm = ['bubble', 'selection', 'insertion'][randomInt(0, 2)],
      passCount = randomInt(1, 2),
      values = shuffledCopy([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6);
    const expected = simulatePasses(algorithm, values, passCount),
      options = [formatArray(expected)];
    for (const alternative of ['bubble', 'selection', 'insertion'])
      if (alternative !== algorithm) {
        const option = formatArray(simulatePasses(alternative, values, passCount));
        if (!options.includes(option)) options.push(option);
      }
    let attempts = 0;
    while (options.length < 3 && attempts++ < 50) {
      const candidate = values.slice(),
        firstIndex = randomInt(0, 5),
        secondIndex = randomInt(0, 5);
      [candidate[firstIndex], candidate[secondIndex]] = [candidate[secondIndex], candidate[firstIndex]];
      const option = formatArray(candidate);
      if (!options.includes(option)) options.push(option);
    }
    if (options.length > 3) options.length = 3;
    prediction = {
      algorithm,
      right: formatArray(expected),
    };
    getElement('pq').textContent =
      'Массив: ' +
      formatArray(values) +
      '\nСортировка ' +
      PASS_NAMES[algorithm] +
      '\nВопрос: каким станет массив после ' +
      (passCount === 1 ? 'первого' : 'второго') +
      ' шага внешнего цикла?';
    const container = getElement('popts');
    container.innerHTML = '';
    shuffledCopy(options)
      .slice(0, 3)
      .forEach((option) => {
        const button = document.createElement('button');
        button.className = 'sec pz opt';
        button.textContent = option;
        button.onclick = () => checkPrediction(button, option);
        container.appendChild(button);
      });
    getElement('pmsg').textContent = '';
    getElement('pmsg').className = 'res';
  }

  function checkPrediction(button, answer) {
    if (predictionLocked) return;
    predictionLocked = true;
    predictionAttempts++;
    const feedback = getElement('pmsg');
    document.querySelectorAll('#popts button').forEach((option) => {
      if (option.textContent === prediction.right) option.classList.add('good');
    });
    if (answer === prediction.right) {
      correctPredictions++;
      feedback.className = 'res ok';
      feedback.textContent = 'Верно. ' + PASS_EXPLANATIONS[prediction.algorithm];
    } else {
      button.classList.add('wrong');
      feedback.className = 'res bad';
      feedback.textContent = 'Не так. Правильный ответ подсвечен. ' + PASS_EXPLANATIONS[prediction.algorithm];
    }
    getElement('pscore').textContent = 'Верных ответов: ' + correctPredictions + ' из ' + predictionAttempts;
  }
  getElement('pnext').onclick = nextPrediction;
  nextPrediction();

  const CODE_QUESTIONS = [
    {
      prompt: 'Нужно поменять местами a[i] и a[j]. Какой код правильный?',
      options: [
        'a[i] = a[j];\na[j] = a[i];',
        'int t = a[i];\na[i] = a[j];\na[j] = t;',
        'a[i] = a[j];\nint t = a[i];\na[j] = t;',
      ],
      correctIndex: 1,
      explanation:
        'Старое значение a[i] надо сохранить в t до того, как оно затрётся. В остальных вариантах оно теряется, и оба элемента становятся одинаковыми.',
    },
    {
      prompt: 'Пузырёк. Какое условие нужно, чтобы сортировать по возрастанию?',
      options: [
        'if (a[j] > a[j + 1]) swap(a[j], a[j + 1]);',
        'if (a[j] < a[j + 1]) swap(a[j], a[j + 1]);',
        'if (a[j] == a[j + 1]) swap(a[j], a[j + 1]);',
      ],
      correctIndex: 0,
      explanation:
        'Если левый больше правого, они стоят неправильно, и их надо поменять. Со знаком «меньше» получится сортировка по убыванию.',
    },
    {
      prompt: 'Сортировка выбором. Как искать место минимума?',
      options: ['if (a[j] < mn) mn = j;', 'if (a[j] > a[mn]) mn = j;', 'if (a[j] < a[mn]) mn = j;'],
      correctIndex: 2,
      explanation:
        'В mn лежит номер, поэтому сравнивать надо a[j] с a[mn]. В первом варианте значение сравнивается с номером, а во втором ищется максимум.',
    },
    {
      prompt: 'Сортировка вставками. Какое условие у while?',
      options: ['while (a[j] > key)', 'while (j > 0 && a[j] > key)', 'while (j >= 0 && a[j] > key)'],
      correctIndex: 2,
      explanation:
        'Нужно проверять и границу, и сравнение. Без j >= 0 мы выйдем за начало массива. С j > 0 нулевой элемент никогда не сдвинется.',
    },
  ];
  let questionIndex = -1,
    correctAnswers = 0,
    quizAttempts = 0,
    quizLocked = false;

  function nextCodeQuestion() {
    questionIndex = (questionIndex + 1) % CODE_QUESTIONS.length;
    quizLocked = false;
    const question = CODE_QUESTIONS[questionIndex];
    getElement('cq').textContent = question.prompt;
    const container = getElement('copts');
    container.innerHTML = '';
    shuffledCopy(
      question.options.map((text, index) => ({
        text,
        index,
      })),
    ).forEach((option) => {
      const button = document.createElement('button');
      button.className = 'sec pz';
      button.textContent = option.text;
      button.onclick = () => {
        if (quizLocked) return;
        quizLocked = true;
        quizAttempts++;
        const feedback = getElement('cmsg');
        if (option.index === question.correctIndex) {
          correctAnswers++;
          button.classList.add('good');
          feedback.className = 'res ok';
          feedback.textContent = 'Верно. ' + question.explanation;
        } else {
          button.classList.add('wrong');
          [...container.children].forEach((choice) => {
            if (choice.textContent === question.options[question.correctIndex]) choice.classList.add('good');
          });
          feedback.className = 'res bad';
          feedback.textContent = 'Не так. ' + question.explanation;
        }
        getElement('cscore').textContent = 'Верных ответов: ' + correctAnswers + ' из ' + quizAttempts;
      };
      container.appendChild(button);
    });
    getElement('cmsg').textContent = '';
    getElement('cmsg').className = 'res';
  }
  getElement('cnext').onclick = nextCodeQuestion;
  nextCodeQuestion();

  const randomArray = (size) =>
    Array.from(
      {
        length: size,
      },
      () => randomInt(1, 20),
    );
  const SORT_INPUTS = [
    () => randomArray(6),
    () => randomArray(9),
    () => [1, 2, 3, 4, 5],
    () => [5, 4, 3, 2, 1],
    () => [3, 1, 3, 1, 2],
    () => [7],
  ];

  function createSortTest(generateInput) {
    const input = generateInput();
    return {
      label: formatArray(input),
      args: () => {
        const values = input.slice();
        return [values, values.length];
      },
      check: (result, args) => {
        const expected = input.slice().sort((x, y) => x - y);
        return args[0].join() === expected.join()
          ? ''
          : 'для массива ' +
              formatArray(input) +
              ' получилось ' +
              formatArray(args[0]) +
              ', а должно быть ' +
              formatArray(expected);
      },
    };
  }

  function createSwapTest(firstIndex, secondIndex) {
    const input = randomArray(6);
    firstIndex = firstIndex === undefined ? randomInt(0, 5) : firstIndex;
    secondIndex = secondIndex === undefined ? randomInt(0, 5) : secondIndex;
    const expected = input.slice();
    [expected[firstIndex], expected[secondIndex]] = [expected[secondIndex], expected[firstIndex]];
    return {
      label: formatArray(input) + ', i=' + firstIndex + ', j=' + secondIndex,
      args: () => {
        const values = input.slice();
        return [values, firstIndex, secondIndex];
      },
      check: (result, args) =>
        args[0].join() === expected.join()
          ? ''
          : 'для ' +
            formatArray(input) +
            ' и i=' +
            firstIndex +
            ', j=' +
            secondIndex +
            ' получилось ' +
            formatArray(args[0]) +
            ', а должно быть ' +
            formatArray(expected),
    };
  }

  function createMinimumTest() {
    const input = randomArray(7),
      minimum = Math.min(...input);
    return {
      label: formatArray(input),
      args: () => [input.slice(), input.length],
      check: (result) =>
        typeof result === 'number' && input[result] === minimum
          ? ''
          : 'для ' +
            formatArray(input) +
            ' функция вернула ' +
            result +
            ', а минимум стоит на месте ' +
            input.indexOf(minimum),
    };
  }
  const SORT_TESTS = SORT_INPUTS.map((generateInput) => () => createSortTest(generateInput));
  const TASKS = [
    {
      description:
        '<b>Задача 1. Обмен.</b> Напиши функцию swapTwo, которая меняет местами элементы a[i] и a[j]. Ничего возвращать не нужно.',
      functionName: 'swapTwo',
      start: 'void swapTwo(int a[], int i, int j) {\n    // твой код\n}',
      hint: 'Сохрани a[i] во временную переменную t. Потом запиши в a[i] значение a[j]. Потом запиши в a[j] значение t.',
      tests: [
        () => createSwapTest(),
        () => createSwapTest(),
        () => createSwapTest(0, 5),
        () => createSwapTest(2, 2),
      ],
    },
    {
      description:
        '<b>Задача 2. Минимум.</b> Напиши функцию minIndex, которая возвращает номер самого маленького элемента массива. Это главный кусок сортировки выбором.',
      functionName: 'minIndex',
      start: 'int minIndex(int a[], int n) {\n    // твой код\n}',
      hint: 'Заведи переменную mn = 0. Пройди по массиву и если a[j] меньше a[mn], запомни mn = j. В конце верни mn.',
      tests: [createMinimumTest, createMinimumTest, createMinimumTest],
    },
    {
      description: '<b>Задача 3. Пузырёк.</b> Напиши bubbleSort, которая сортирует массив по возрастанию.',
      functionName: 'bubbleSort',
      start: 'void bubbleSort(int a[], int n) {\n    // твой код\n}',
      hint: 'Два цикла друг в друге. Во внутреннем сравнивай a[j] и a[j + 1] и меняй их, если левый больше. Внутренний цикл можно делать до n - 1 - i.',
      tests: SORT_TESTS,
    },
    {
      description: '<b>Задача 4. Вставки.</b> Напиши insertionSort, которая сортирует массив по возрастанию.',
      functionName: 'insertionSort',
      start: 'void insertionSort(int a[], int n) {\n    // твой код\n}',
      hint: 'Внешний цикл идёт с i = 1. Запомни key = a[i], возьми j = i - 1. Пока j >= 0 и a[j] > key, сдвигай a[j] на место j + 1 и уменьшай j. В конце запиши key в a[j + 1].',
      tests: SORT_TESTS,
    },
  ];

  let currentTask = 0;

  function loadTask(taskIndex) {
    if (getElement('cwrun').disabled) return;
    currentTask = taskIndex;
    const task = TASKS[taskIndex],
      tabs = getElement('cwtabs');
    tabs.innerHTML = '';
    TASKS.forEach((item, index) => {
      const button = document.createElement('button');
      button.className = index === taskIndex ? 'on' : 'sec';
      button.textContent = 'Задача ' + (index + 1);
      button.onclick = () => loadTask(index);
      tabs.appendChild(button);
    });
    getElement('cwdesc').innerHTML = task.description;
    getElement('cwsrc').value = task.start;
    getElement('cwhint').textContent = '';
    getElement('cwres').textContent = '';
    getElement('cwres').className = 'res';
  }
  getElement('cwrst').onclick = () => {
    getElement('cwsrc').value = TASKS[currentTask].start;
  };
  getElement('cwhintb').onclick = () => {
    getElement('cwhint').textContent = 'Подсказка: ' + TASKS[currentTask].hint;
  };

  getElement('cwrun').onclick = async () => {
    const button = getElement('cwrun');
    if (button.disabled) return;
    button.disabled = true;
    const task = TASKS[currentTask],
      feedback = getElement('cwres');
    feedback.className = 'res bad';
    feedback.textContent = '';
    try {
      const tests = task.tests.map((createTest) => createTest());
      const results = await runCppTests(
        getElement('cwsrc').value,
        task.functionName,
        tests.map((test) => ({ args: test.args() })),
      );
      let passedTests = 0;
      for (const [index, { result, args, error }] of results.entries()) {
        const test = tests[index];
        if (error) {
          feedback.textContent = 'Ошибка при запуске на ' + test.label + ': ' + error;
          return;
        }
        const errorMessage = test.check(result, args);
        if (errorMessage) {
          feedback.textContent = 'Тест не пройден: ' + errorMessage + '.';
          return;
        }
        passedTests++;
      }
      feedback.className = 'res ok';
      feedback.textContent =
        'Все тесты пройдены: ' +
        passedTests +
        ' из ' +
        passedTests +
        '.' +
        (currentTask < TASKS.length - 1
          ? ' Можно переходить к следующей задаче.'
          : ' Это была последняя задача.');
    } catch (error) {
      feedback.textContent = 'Ошибка в коде: ' + error.message;
    } finally {
      button.disabled = false;
    }
  };
  enableTabIndentation(getElement('cwsrc'));
  loadTask(0);
})();
