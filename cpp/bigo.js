(function () {
  let houseCount = 16,
    targetIndex = 0,
    searchRunning = false,
    cells = [];
  const SEARCH_EXAMPLES = {
    o1: `// O(1): сразу идём к нужному домику
int найти(int номер) {
    return номер;   // 1 шаг, сколько бы домиков ни было
}`,
    on: `// O(n): проверяем домики по очереди
int найти(vector<int>& v, int x) {
    for (int i = 0; i < v.size(); i++) {
        if (v[i] == x) return i;
    }
    return -1;
}`,
    ol: `// O(log n): бинарный поиск (домики по порядку!)
int найти(vector<int>& v, int x) {
    int l = 0, r = v.size() - 1;
    while (l <= r) {
        int mid = (l + r) / 2;
        if (v[mid] == x) return mid;
        if (v[mid] < x) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}`,
  };

  function buildSearchRow() {
    houseCount = +getElement('n').value;
    getElement('nv').textContent = houseCount;
    targetIndex = Math.floor(Math.random() * houseCount);
    const row = getElement('row1');
    row.innerHTML = '';
    cells = [];
    for (let i = 0; i < houseCount; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.textContent = i + 1;
      row.appendChild(cell);
      cells.push(cell);
    }
    getElement('steps').textContent = 0;
  }

  function resetSearchRow() {
    cells.forEach((cell, i) => {
      cell.className = 'cell';
      cell.textContent = i + 1;
    });
  }

  function setSearchBusy(disabled) {
    searchRunning = disabled;
    setControlsDisabled(['b1', 'b2', 'b3', 'bn', 'n'], disabled);
  }

  function recordSearch(algorithm, steps) {
    addHistoryRow('hist', 6, algorithm, houseCount, steps);
  }

  function showExplorer(index) {
    cells[index].classList.add('cur');
    cells[index].textContent = '🧒';
  }

  function hideExplorer(index) {
    cells[index].classList.remove('cur');
    cells[index].textContent = index + 1;
  }

  function showTreasure(index) {
    cells[index].className = 'cell win';
    cells[index].textContent = '💰';
  }

  async function runSearch(algorithm) {
    if (searchRunning) return;
    setSearchBusy(true);
    resetSearchRow();
    const treasureIndex = targetIndex;
    let steps = 0;
    const updateSteps = () => (getElement('steps').textContent = steps);
    updateSteps();
    getElement('code').textContent = SEARCH_EXAMPLES[algorithm];
    if (algorithm === 'o1') {
      steps = 1;
      updateSteps();
      showExplorer(treasureIndex);
      await sleep(500);
      showTreasure(treasureIndex);
      getElement('expl').textContent = 'Герой знает номер домика и сразу там. Всегда 1 шаг!';
      recordSearch('O(1)', 1);
    } else if (algorithm === 'on') {
      for (let i = 0; i < houseCount; i++) {
        showExplorer(i);
        steps++;
        updateSteps();
        await sleep(Math.max(40, (500 / houseCount) * 4));
        if (i === treasureIndex) {
          showTreasure(i);
          break;
        }
        hideExplorer(i);
        cells[i].classList.add('vis');
      }
      getElement('expl').textContent =
        `Герой проверял всё подряд: ${steps} шагов из ${houseCount}. Чем больше домиков, тем дольше.`;
      recordSearch('O(n)', steps);
    } else {
      let left = 0,
        right = houseCount - 1;
      while (left <= right) {
        const middle = (left + right) >> 1;
        showExplorer(middle);
        steps++;
        updateSteps();
        await sleep(700);
        if (middle === treasureIndex) {
          showTreasure(middle);
          break;
        }
        hideExplorer(middle);
        if (middle < treasureIndex) {
          for (let i = left; i <= middle; i++) cells[i].classList.add('dead');
          left = middle + 1;
        } else {
          for (let i = middle; i <= right; i++) cells[i].classList.add('dead');
          right = middle - 1;
        }
      }
      getElement('expl').textContent =
        `Каждый шаг отбрасывал половину домиков. Всего ${steps} шагов из ${houseCount}!`;
      recordSearch('O(log n)', steps);
    }
    setSearchBusy(false);
  }
  getElement('n').oninput = () => {
    if (!searchRunning) buildSearchRow();
  };
  getElement('bn').onclick = () => {
    buildSearchRow();
    getElement('expl').textContent = 'Клад спрятан заново ';
  };
  getElement('b1').onclick = () => runSearch('o1');
  getElement('b2').onclick = () => runSearch('on');
  getElement('b3').onclick = () => runSearch('ol');
  const GAME_SIZE = 32;
  let secretHouse = 0,
    attempts = 0,
    lowerBound = 1,
    upperBound = GAME_SIZE,
    gameOver = false;

  function startGuessingGame() {
    secretHouse = randomInt(1, GAME_SIZE);
    attempts = 0;
    lowerBound = 1;
    upperBound = GAME_SIZE;
    gameOver = false;
    getElement('att').textContent = 0;
    getElement('gmsg').textContent = 'Где клад? ';
    const board = getElement('game');
    board.innerHTML = '';
    for (let i = 1; i <= GAME_SIZE; i++) {
      const button = document.createElement('button');
      button.className = 'sec gbtn';
      button.textContent = i;
      button.id = 'g' + i;
      button.onclick = () => guessHouse(i);
      board.appendChild(button);
    }
  }

  function guessHouse(houseNumber) {
    if (gameOver) return;
    attempts++;
    getElement('att').textContent = attempts;
    const button = getElement('g' + houseNumber);
    if (houseNumber === secretHouse) {
      gameOver = true;
      button.style.background = 'var(--ok)';
      button.textContent = '💰';
      getElement('gmsg').textContent =
        attempts <= 5
          ? ` Нашёл за ${attempts}! Как настоящий бинарный поиск!`
          : `Нашёл за ${attempts}. Алгоритм справился бы за 5. Попробуй ещё!`;
      return;
    }
    button.disabled = true;
    if (houseNumber < secretHouse) {
      for (let k = lowerBound; k <= houseNumber; k++) getElement('g' + k).disabled = true;
      lowerBound = Math.max(lowerBound, houseNumber + 1);
      getElement('gmsg').textContent = `${houseNumber}: клад дальше, число больше `;
    } else {
      for (let k = houseNumber; k <= upperBound; k++) getElement('g' + k).disabled = true;
      upperBound = Math.min(upperBound, houseNumber - 1);
      getElement('gmsg').textContent = `${houseNumber}: клад ближе, число меньше `;
    }
  }
  getElement('gnew').onclick = startGuessingGame;

  function updateGrowthTable() {
    const inputSize = +getElement('m').value;
    getElement('mv').textContent = inputSize;
    getElement('t2').textContent = Math.ceil(Math.log2(inputSize));
    getElement('t3').textContent = inputSize.toLocaleString('ru');
    getElement('t4').textContent = (inputSize * inputSize).toLocaleString('ru');
    getElement('t5').textContent = Math.round(inputSize * Math.log2(Math.max(inputSize, 1))).toLocaleString(
      'ru',
    );
  }
  getElement('m').oninput = updateGrowthTable;
  buildSearchRow();
  startGuessingGame();
  updateGrowthTable();
  let initialValues = [],
    sortValues = [],
    sortRunning = false;
  const SORT_EXAMPLES = {
    b: `// Пузырьковая: большие "всплывают" вправо
void bubble(vector<int>& a) {
    for (int i = 0; i < a.size(); i++)
        for (int j = 0; j + 1 < a.size() - i; j++)
            if (a[j] > a[j+1]) swap(a[j], a[j+1]);
}   // два цикла друг в друге -> O(n²)`,
    m: `// Слиянием: делим пополам, сортируем, сливаем
void mergeSort(vector<int>& a, int l, int r) {
    if (l >= r) return;
    int m = (l + r) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m + 1, r);
    inplace_merge(a.begin()+l, a.begin()+m+1, a.begin()+r+1);
}   // log n уровней деления, на каждом n работы -> O(n log n)`,
  };

  function renderBars(highlighted, finished) {
    getElement('bars').innerHTML = sortValues
      .map(
        (value, index) =>
          `<div class="bar ${finished ? 'fin' : highlighted.includes(index) ? 'hi' : ''}" style="height:${(value / sortValues.length) * 100}%"></div>`,
      )
      .join('');
  }

  function shuffleBars() {
    const size = +getElement('sn').value;
    getElement('sv').textContent = size;
    initialValues = Array.from(
      {
        length: size,
      },
      (_, i) => i + 1,
    );
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [initialValues[i], initialValues[j]] = [initialValues[j], initialValues[i]];
    }
    sortValues = initialValues.slice();
    getElement('scmp').textContent = 0;
    renderBars([]);
  }

  function* bubbleSortSteps(values) {
    for (let i = 0; i < values.length; i++)
      for (let j = 0; j + 1 < values.length - i; j++) {
        yield [j, j + 1];
        if (values[j] > values[j + 1]) [values[j], values[j + 1]] = [values[j + 1], values[j]];
      }
  }

  function* mergeSortSteps(values, left, right) {
    if (left >= right) return;
    const middle = (left + right) >> 1;
    yield* mergeSortSteps(values, left, middle);
    yield* mergeSortSteps(values, middle + 1, right);
    const merged = [];
    let leftIndex = left,
      rightIndex = middle + 1;
    while (leftIndex <= middle && rightIndex <= right) {
      yield [leftIndex, rightIndex];
      merged.push(values[leftIndex] <= values[rightIndex] ? values[leftIndex++] : values[rightIndex++]);
    }
    while (leftIndex <= middle) merged.push(values[leftIndex++]);
    while (rightIndex <= right) merged.push(values[rightIndex++]);
    for (let k = 0; k < merged.length; k++) {
      values[left + k] = merged[k];
      yield [left + k];
    }
  }

  async function runSort(algorithm) {
    if (sortRunning) return;
    sortRunning = true;
    setControlsDisabled(['sb1', 'sb2', 'sbm', 'sn'], true);
    sortValues = initialValues.slice();
    let comparisons = 0;
    getElement('scode').textContent = SORT_EXAMPLES[algorithm];
    for (const highlighted of algorithm === 'b'
      ? bubbleSortSteps(sortValues)
      : mergeSortSteps(sortValues, 0, sortValues.length - 1)) {
      if (highlighted.length === 2) comparisons++;
      getElement('scmp').textContent = comparisons;
      renderBars(highlighted);
      await sleep(algorithm === 'b' ? 25 : 45);
    }
    renderBars([], true);
    const size = sortValues.length,
      algorithmName = algorithm === 'b' ? 'Пузырёк O(n²)' : 'Слияние O(n log n)';
    getElement('sexpl').innerHTML =
      algorithm === 'b'
        ? `Пузырёк сравнивал соседей <b>${comparisons}</b> раз. Столбиков вдвое больше, значит сравнений примерно вчетверо больше: это O(n²).`
        : `Слиянием хватило <b>${comparisons}</b> сравнений. Делим пополам (log n раз), и на каждом уровне проходим по n элементам: O(n log n).`;
    addHistoryRow('shist', 6, algorithmName, size, comparisons);
    setControlsDisabled(['sb1', 'sb2', 'sbm', 'sn'], false);
    sortRunning = false;
  }
  getElement('sb1').onclick = () => runSort('b');
  getElement('sb2').onclick = () => runSort('m');
  getElement('sbm').onclick = () => {
    if (!sortRunning) shuffleBars();
  };
  getElement('sn').oninput = () => {
    if (!sortRunning) shuffleBars();
  };
  shuffleBars();
  (function () {
    const LEVELS = [
      {
        size: 10,
        stepLimit: 10,
        title: 'Уровень 1. Иди по очереди',
        task: 'Домиков <b>n = 10</b>. Проверь их один за другим и верни номер дома с кладом. Лимит: 10 шагов.',
        hint: 'Внутри цикла вызови check(i). Если ответ 0, сделай return i.',
        start: `int find(int n) {
    for (int i = 1; i <= n; i++) {
        // твой код: спроси check(i)
        // если клад тут, верни i

    }
    return -1;
}`,
      },
      {
        size: 100,
        stepLimit: 7,
        title: 'Уровень 2. Домиков уже 100!',
        task: 'Теперь <b>n = 100</b>, а лимит всего <b>7 шагов</b>. По очереди не получится. Ходи умнее: спрашивай средний домик и отбрасывай половину.',
        hint: 'l и r — границы поиска. Возьми mid = (l + r) / 2 и спроси check(mid). Ответ 1: клад правее, значит l = mid + 1. Ответ -1: левее, значит r = mid - 1.',
        start: `int find(int n) {
    int l = 1, r = n;
    while (l <= r) {
        int mid = (l + r) / 2;
        // твой код: спроси check(mid)
        // 0 -> верни mid
        // 1 -> сдвинь l
        // -1 -> сдвинь r

    }
    return -1;
}`,
      },
      {
        size: 1000,
        stepLimit: 10,
        title: 'Уровень 3. Тысяча домиков!',
        task: '<b>n = 1000</b>, лимит <b>10 шагов</b>. Твой алгоритм из уровня 2 должен справиться. Напиши его сам, без шпаргалки!',
        hint: 'Та же идея: делим пополам. 1000 → 500 → 250 → ... за 10 шагов остаётся один домик.',
        start: `int find(int n) {
    // напиши бинарный поиск сам

    return -1;
}`,
      },
    ];
    let currentLevel = 0,
      checkingSolution = false;

    function loadLevel(levelIndex) {
      currentLevel = levelIndex;
      const level = LEVELS[levelIndex];
      getElement('tabs').innerHTML = LEVELS.map(
        (_, index) =>
          `<button class="sec ${index === levelIndex ? 'on' : ''}" data-level="${index}">Уровень ${index + 1}</button>`,
      ).join('');
      getElement('title').textContent = level.title;
      getElement('task').innerHTML = level.task;
      getElement('src').value = level.start;
      getElement('hbox').textContent = '';
      getElement('out').textContent = '';
      getElement('log').innerHTML = '';
      buildTestRow(level.size);
    }

    function buildTestRow(size) {
      const row = getElement('row');
      row.innerHTML = '';
      if (size > 100) {
        row.innerHTML =
          '<span class="mut">Домиков слишком много, чтобы нарисовать. Следи за журналом шагов </span>';
        return;
      }
      for (let i = 1; i <= size; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.id = 'c' + i;
        cell.textContent = i;
        row.appendChild(cell);
      }
    }

    async function animateSearch(log, size, found) {
      buildTestRow(size);
      getElement('log').innerHTML = '';
      for (let step = 0; step < log.length; step++) {
        const [house, direction] = log[step],
          cell = getElement('c' + house);
        getElement('log').innerHTML +=
          `Шаг ${step + 1}: check(${house}) → ${direction === 0 ? 'нашёл! ' : direction === 1 ? 'правее ' : 'левее '}<br>`;
        getElement('log').scrollTop = 1e5;
        if (cell) {
          cell.className = 'cell cur';
          cell.textContent = '🧒';
          await sleep(size > 10 ? 450 : 300);
          if (direction === 0 && found) {
            cell.className = 'cell win';
            cell.textContent = '💰';
          } else {
            cell.className = 'cell vis';
            cell.textContent = house;
          }
        } else await sleep(150);
      }
    }

    async function checkSolution() {
      if (checkingSolution) return;
      checkingSolution = true;
      getElement('run').disabled = true;
      const level = LEVELS[currentLevel],
        size = level.size;
      const feedback = getElement('out');
      feedback.className = 'res';
      feedback.textContent = '';
      try {
        const testTargets = [];
        if (size <= 10) for (let i = 1; i <= size; i++) testTargets.push(i);
        else {
          testTargets.push(1, size, Math.ceil(size / 2));
          for (let k = 0; k < 6; k++) testTargets.push(randomInt(1, size));
        }

        const tests = testTargets.map((target) => ({ target, args: [size], stepLimit: level.stepLimit }));
        const results = await runCppTests(getElement('src').value, 'find', tests);
        let maxSteps = 0;
        for (const [index, { result, trace, error }] of results.entries()) {
          const target = testTargets[index];
          if (error || result !== target) {
            const failure = error
              ? error + ' (клад был в доме ' + target + ').'
              : 'Клад был в доме ' + target + ', а твоя функция вернула ' + result + '.';
            await animateSearch(trace.log, size, false);
            feedback.className = 'res bad';
            feedback.textContent = ' ' + failure + ' Попробуй ещё!';
            return;
          }
          maxSteps = Math.max(maxSteps, trace.steps);
        }
        await animateSearch(results.at(-1).trace.log, size, true);
        const complexity = maxSteps >= size * 0.7 ? 'O(n)' : 'O(log n)';
        feedback.className = 'res ok';
        feedback.innerHTML =
          ` Все ${testTargets.length} проверок пройдены! Больше всего шагов: <b>${maxSteps}</b> из ${size} домиков. Твоя сложность: <b>${complexity}</b>.` +
          (currentLevel < LEVELS.length - 1
            ? ` <button data-level="${currentLevel + 1}">Дальше </button>`
            : '  Ты прошёл все уровни!');
      } catch (error) {
        feedback.className = 'res bad';
        feedback.textContent = 'Ошибка в коде: ' + error.message;
      } finally {
        checkingSolution = false;
        getElement('run').disabled = false;
      }
    }
    getElement('run').onclick = checkSolution;
    getElement('hint').onclick = () => (getElement('hbox').textContent = ' ' + LEVELS[currentLevel].hint);
    getElement('rst').onclick = () => (getElement('src').value = LEVELS[currentLevel].start);
    enableTabIndentation(getElement('src'));
    loadLevel(0);
    document.querySelector('main').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-level]');
      if (button && !checkingSolution) loadLevel(Number(button.dataset.level));
    });
  })();
})();
