(function () {
  const FRUITS = [
    {
      name: 'яблоко',
      color: '#f85149',
    },
    {
      name: 'апельсин',
      color: '#ffa657',
    },
    {
      name: 'банан',
      color: '#dcdcaa',
    },
    {
      name: 'киви',
      color: '#7ee787',
    },
    {
      name: 'виноград',
      color: '#a371f7',
    },
  ];
  let selectedFruit = FRUITS[0];

  function renderFruits() {
    const container = getElement('fFruits');
    container.innerHTML = '';
    FRUITS.forEach((fruit) => {
      const button = document.createElement('button');
      button.className = fruit === selectedFruit ? 'on' : 'sec';
      button.innerHTML = '<span class="fdot" style="background:' + fruit.color + '"></span>' + fruit.name;
      button.onclick = () => {
        selectedFruit = fruit;
        renderFruits();
        updateJuiceCode();
      };
      container.appendChild(button);
    });
  }

  function updateJuiceCode() {
    const cupCount = +getElement('fc').value;
    getElement('fcV').textContent = cupCount;
    getElement('fCode').textContent =
      'def make_juice(fruit, count):\n' +
      '    print(f"Выжимаю {fruit}...")\n' +
      '    return count\n\n' +
      'cups = make_juice("' +
      selectedFruit.name +
      '", ' +
      cupCount +
      ')\n' +
      'print(f"Получилось {cups} стакана сока!")';
  }
  getElement('fc').oninput = updateJuiceCode;
  getElement('fRun').onclick = async () => {
    if (getElement('fRun').disabled) return;
    const cupCount = +getElement('fc').value;
    getElement('fRun').disabled = true;
    getElement('fLog').textContent = '';
    const cups = getElement('fCups');
    cups.innerHTML = '';
    await sleep(200);
    getElement('fLog').textContent = '>>> Выжимаю ' + selectedFruit.name + '...\n';
    for (let i = 0; i < cupCount; i++) {
      await sleep(350);
      const cup = document.createElement('div');
      cup.className = 'glass';
      cup.style.setProperty('--c', selectedFruit.color);
      cup.title = 'стакан №' + (i + 1);
      cups.appendChild(cup);
    }
    await sleep(300);
    getElement('fLog').textContent =
      '>>> Выжимаю ' +
      selectedFruit.name +
      '...\n>>> Получилось ' +
      cupCount +
      ' стакана сока!\n>>> cups = ' +
      cupCount;
    getElement('fRun').disabled = false;
  };

  getElement('fDemoSay').onclick = () => {
    getElement('fDemoLog').textContent =
      '>>> x = say_hi()\n' +
      'привет\n' +
      '>>> print(x)\n' +
      'None\n' +
      '# print показал слово на экране, но в x попал None';
  };
  getElement('fDemoGive').onclick = () => {
    getElement('fDemoLog').textContent =
      '>>> y = give_hi()\n' +
      '>>> print(y)\n' +
      'привет\n' +
      '# На экране при вызове пусто, но y = "привет" — можно использовать';
  };

  const QUESTION_FACTORIES = [
    () => {
      const multiplier = randomInt(2, 9),
        input = randomInt(2, 9);
      return {
        code: 'def mul(x):\n    return x * ' + multiplier + '\n\nprint(mul(' + input + '))',
        answer: String(input * multiplier),
        wrong: [
          String(input + multiplier),
          String(input * multiplier + multiplier),
          String(input * multiplier - 1),
        ],
      };
    },
    () => {
      const first = randomInt(2, 9),
        second = randomInt(2, 9);
      return {
        code: 'def add(a, b):\n    return a + b\n\nprint(add(' + first + ', ' + second + '))',
        answer: String(first + second),
        wrong: [String(first * second), String(first + second + 1), String(Math.abs(first - second))],
      };
    },
    () => {
      const increment = randomInt(1, 5),
        input = randomInt(1, 9);
      return {
        code: 'def plus(x):\n    return x + ' + increment + '\n\nprint(plus(plus(' + input + ')))',
        answer: String(input + 2 * increment),
        wrong: [
          String(input + increment),
          String(input + 3 * increment),
          String(input + increment * increment),
        ],
      };
    },
    () => {
      const word = shuffledCopy(['привет', 'ура', 'питон', 'сок'])[0];
      return {
        code: 'def shout(word):\n    print(word)\n\nresult = shout("' + word + '")\nprint(result)',
        answer: 'None',
        wrong: ['"' + word + '"', '0', 'Вывода не будет'],
      };
    },
    () => {
      const input = randomInt(2, 6);
      return {
        code: 'def tricky(x):\n    return x * 2\n    print("меня не видно")\n\nprint(tricky(' + input + '))',
        answer: String(input * 2),
        wrong: ['"меня не видно"', String(input), String(input * 2) + ' и "меня не видно"'],
      };
    },
    () => ({
      code: 'def hello(name="друг"):\n    return "Привет, " + name\n\nprint(hello())',
      answer: '"Привет, друг"',
      wrong: ['"Привет, name"', 'Ошибка — аргумент не передали', '"Привет, "'],
    }),
    () => ({
      code: 'def double(x):\n    return x * 2\n\ndef plus_one(x):\n    return x + 1\n\nprint(double(plus_one(4)))',
      answer: '10',
      wrong: ['9', '8', '11'],
    }),
    () => ({
      code: 'x = 5\n\ndef change():\n    x = 10\n    return x\n\nprint(change())\nprint(x)',
      answer: '10, потом 5',
      wrong: ['10, потом 10', '5, потом 10', 'Ошибка'],
    }),
    () => {
      const input = randomInt(2, 12);
      const isEven = input % 2 === 0;
      return {
        code: 'def is_even(n):\n    return n % 2 == 0\n\nprint(is_even(' + input + '))',
        answer: isEven ? 'True' : 'False',
        wrong: isEven ? ['False', 'None', '1'] : ['True', 'None', '0'],
      };
    },
    () => {
      const word = shuffledCopy(['ха', 'о', 'бац'])[0],
        repetitions = randomInt(2, 4);
      const repeatedWord = word.repeat(repetitions);
      return {
        code:
          'def repeat(word, times):\n    return word * times\n\nprint(repeat("' +
          word +
          '", ' +
          repetitions +
          '))',
        answer: '"' + repeatedWord + '"',
        wrong: ['"' + word + repetitions + '"', '"' + word.repeat(repetitions - 1) + '"', '"' + word + '"'],
      };
    },
  ];
  let correctStreak = 0,
    correctAnswer = '',
    questionAnswered = false;

  function createAnswerOptions(correct, incorrectAnswers) {
    const options = [correct];
    for (const answer of incorrectAnswers) {
      if (!options.includes(answer)) options.push(answer);
    }
    let attempts = 0;
    while (options.length < 4 && attempts < 80) {
      const option = String(randomInt(1, 99));
      if (!options.includes(option)) options.push(option);
      attempts++;
    }
    return shuffledCopy(options);
  }

  function nextQuestion() {
    questionAnswered = false;
    getElement('fQMsg').textContent = '';
    getElement('fQMsg').className = 'res';
    const question = QUESTION_FACTORIES[randomInt(0, QUESTION_FACTORIES.length - 1)]();
    correctAnswer = question.answer;
    getElement('fQCode').textContent = question.code;
    const container = getElement('fQOpts');
    container.innerHTML = '';
    createAnswerOptions(question.answer, question.wrong).forEach((option) => {
      const button = document.createElement('button');
      button.className = 'sec pz opt';
      button.textContent = option;
      button.onclick = () => {
        if (questionAnswered) return;
        questionAnswered = true;
        document.querySelectorAll('#fQOpts button').forEach((choice) => {
          choice.disabled = true;
          if (choice.textContent === correctAnswer) choice.classList.add('good');
        });
        if (option === correctAnswer) {
          correctStreak++;
          getElement('fQMsg').textContent = 'Верно.';
          getElement('fQMsg').className = 'res ok';
        } else {
          correctStreak = 0;
          button.classList.add('wrong');
          getElement('fQMsg').textContent = 'Не-а. Правильный ответ подсвечен.';
          getElement('fQMsg').className = 'res bad';
        }
        getElement('fQScore').textContent = 'Верных ответов подряд: ' + correctStreak;
      };
      container.appendChild(button);
    });
  }
  getElement('fQNext').onclick = nextQuestion;

  const MYSTERY_FUNCTIONS = [
    {
      evaluate: (x) => x * 2,
      text: 'x * 2',
    },
    {
      evaluate: (x) => x + 10,
      text: 'x + 10',
    },
    {
      evaluate: (x) => x * x,
      text: 'x * x',
    },
    {
      evaluate: (x) => x * 3 - 1,
      text: 'x * 3 - 1',
    },
    {
      evaluate: (x) => 100 - x,
      text: '100 - x',
    },
    {
      evaluate: (x) => Math.floor(x / 2),
      text: 'x // 2',
    },
    {
      evaluate: (x) => ((x % 10) + 10) % 10,
      text: 'последняя цифра x',
    },
    {
      evaluate: (x) => x * x + 1,
      text: 'x * x + 1',
    },
  ];
  let mysteryFunction = null,
    solvedCount = 0,
    mysterySolved = false,
    inputHistory = [];

  function nextMystery() {
    mysterySolved = false;
    inputHistory = [];
    const options = shuffledCopy(MYSTERY_FUNCTIONS);
    mysteryFunction = options[0];
    const container = getElement('fBoxOpts');
    container.innerHTML = '';
    options.slice(0, 4).forEach((option) => {
      const button = document.createElement('button');
      button.className = 'sec pz opt';
      button.textContent = option.text;
      button.onclick = () => {
        if (mysterySolved) return;
        if (option === mysteryFunction) {
          mysterySolved = true;
          solvedCount++;
          getElement('fBoxScore').textContent = 'Разгадано: ' + solvedCount;
          button.classList.add('good');
          document.querySelectorAll('#fBoxOpts button').forEach((choice) => (choice.disabled = true));
          getElement('fBoxMsg').textContent = 'Разгадано! Вот что сидело в коробке:';
          getElement('fBoxMsg').className = 'res ok';
          getElement('fBoxCode').textContent = 'def mystery(x):\n    return ' + mysteryFunction.text;
          getElement('fBoxCode').style.display = 'block';
        } else {
          button.classList.add('wrong');
          getElement('fBoxMsg').textContent = 'Не то правило. Поэкспериментируй с другими числами.';
          getElement('fBoxMsg').className = 'res bad';
        }
      };
      container.appendChild(button);
    });
    getElement('fBoxLog').textContent = 'Пока пусто. Отправь число в коробку.';
    getElement('fBoxMsg').textContent = '';
    getElement('fBoxMsg').className = 'res';
    getElement('fBoxCode').style.display = 'none';
    getElement('fBoxIn').value = '';
  }
  getElement('fBoxSend').onclick = () => {
    if (mysterySolved) return;
    let input = parseInt(getElement('fBoxIn').value, 10);
    if (isNaN(input)) input = randomInt(1, 9);
    input = Math.max(-99, Math.min(99, input));
    const output = mysteryFunction.evaluate(input);
    inputHistory.push(input + ' -> ' + output);
    if (inputHistory.length > 8) inputHistory.shift();
    getElement('fBoxLog').textContent = inputHistory.join('\n');
    getElement('fBoxIn').value = '';
    getElement('fBoxIn').focus();
  };
  getElement('fBoxIn').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') getElement('fBoxSend').click();
  });
  getElement('fBoxNext').onclick = nextMystery;

  const LINE_PUZZLES = [
    {
      lines: [
        'def sum_to(n):',
        '    total = 0',
        '    for i in range(1, n + 1):',
        '        total = total + i',
        '    return total',
        'print(sum_to(5))',
      ],
      output: '15',
    },
    {
      lines: [
        'def find_max(numbers):',
        '    best = numbers[0]',
        '    for x in numbers:',
        '        if x > best:',
        '            best = x',
        '    return best',
        'print(find_max([3, 9, 1, 7]))',
      ],
      output: '9',
    },
    {
      lines: [
        'def count_even(nums):',
        '    count = 0',
        '    for x in nums:',
        '        if x % 2 == 0:',
        '            count = count + 1',
        '    return count',
        'print(count_even([4, 7, 2, 9]))',
      ],
      output: '2',
    },
  ];
  renderFruits();
  updateJuiceCode();
  nextQuestion();
  nextMystery();
  setupLinePuzzle('fPz', LINE_PUZZLES, 'Верно. Программа выведет: ');
})();
