const routesByLesson = {
  1: ['Первый рейс', ['......', '..#..F', '..#..*', '..#...', 'S.*...'], 6],
  4: ['Патруль маяка', ['...*..', '.#.#.F', '.*.#..', '.#.#..', 'S..#..'], 8],
  5: ['Ледокол', ['S....*', '#####.', '*.....', '.#####', '.....F'], 5],
  6: ['Обход причалов', ['....*F', '.#####', '*....*', '#####.', 'S.....'], 5],
  7: ['Ступени в облаках', ['....*F', '...*.#', '..*.##', '.*.###', 'S.####'], 5],
  15: ['Двойной манёвр', ['...*.F', '...#..', '..*.##', '..#.##', 'S..###'], 6],
  18: ['Обратный путь', ['S....*', '.###.#', '.#F#.#', '.#.*.#', '*....#'], 8],
  21: ['Координаты робота', ['S..#..', '.#.#.F', '.#.*..', '.#.#..', '.*.#..'], 10],
  22: ['Почтовый дрон', ['..*..F', '.#.###', '.#*...', '.#.##.', 'S..#.*'], 10],
  26: ['Следопыт', ['S.#..F', '..#.#.', '.*..#.', '##.#*.', '...*..'], 10],
  28: ['Разведка с датчиком', ['S....*', '###.#.', '*...#.', '.##.#.', '..*..F'], 9],
};
const machines = {
  2: ['Энергия станции', 'power = 2', 'power', 15, ['power += 3', 'power *= 3', 'power -= 2']],
  3: ['Шифр шлюза', 'key = 4', 'key', 9, ['key **= 2', 'key %= 10', 'key += 3']],
  8: [
    'Позывной спутника',
    's = "  orb-7  "',
    's',
    'ORB7',
    ['s = s.strip()', 's = s.upper()', 's = s.replace("-", "")', 's = s[::-1]'],
  ],
  9: [
    'Сортировочная лента',
    'a = [4, 2, 5]',
    'a',
    [2, 4, 7],
    ['a.pop()', 'a.append(7)', 'a.sort()', 'a.reverse()'],
  ],
  10: [
    'Резервная батарея',
    'a = [2, 4]\nb = a',
    'a + b',
    [2, 4, 9, 4],
    ['b = a.copy()', 'b[0] = 9', 'a.append(3)'],
  ],
  11: ['Поворот антенны', 'x, y = 2, 5', '(x,y)', [-5, 3], ['x += 1', 'x, y = -y, x', 'y *= 2']],
  12: [
    'Бортовой склад',
    'd = {"A": 1}',
    '[d.get("A",0), d.get("B",0)]',
    [3, 6],
    ['d["A"] += 2', 'd["B"] = d["A"] * 2', 'd.clear()'],
  ],
  13: [
    'Клуб исследователей',
    'a = {1, 2, 4}',
    'sorted(a)',
    [2, 3],
    ['a.add(3)', 'a -= {1,4}', 'a &= {1,2}', 'a.add(1)'],
  ],
  14: [
    'Фильтр сигнала',
    'a = [1,2,3,4]',
    'a',
    [4, 8],
    ['a = [x for x in a if x % 2 == 0]', 'a = [x*2 for x in a]', 'a.reverse()'],
  ],
  16: [
    'Заказ топлива',
    'def fill(x, bonus=2):\n    return x + bonus\nx = 3',
    'x',
    13,
    ['x = fill(x)', 'x = fill(x, bonus=8)', 'x *= 2'],
  ],
  17: [
    'Личный журнал',
    'def note(log):\n    log.append(7)\na = [1]\nb = a',
    'a + b',
    [1, 1, 7],
    ['b = a[:]', 'note(b)', 'note(a)'],
  ],
  19: [
    'Отбор пилотов',
    'a = [-4, 3, -1, 5]',
    'a',
    [-1, 3, -4],
    ['a = sorted(a, key=abs)', 'a = a[:3]', 'a.sort()'],
  ],
  20: [
    'Чек за доставку',
    'def tariff(x): return 3*x\ndef coupon(x): return x-2\nx = 6',
    'x',
    16,
    ['x = tariff(x)', 'x = coupon(x)', 'x += 4'],
  ],
  23: [
    'Сборочный цех',
    'class Bot:\n    count = 0\n    def __init__(self):\n        Bot.count += 1\na = Bot()',
    '[Bot.count, a.count]',
    [3, 1],
    ['a.count = Bot.count', 'b = Bot()', 'c = Bot()', 'Bot.count = 0'],
  ],
  24: [
    'Защитный клапан',
    'class Tank:\n    level = 1\n    def fill(self,n):\n        self.level = min(10, self.level+n)\nt = Tank()',
    't.level',
    7,
    ['t.fill(15)', 't.fill(-3)', 't.fill(2)'],
  ],
  25: [
    'Слияние контейнеров',
    'class Box:\n    def __init__(self,n): self.n=n\n    def __add__(self,b): return Box(self.n+b.n)\na=Box(2)',
    'a.n',
    10,
    ['a = a + Box(3)', 'a = a + a', 'a = Box(4)'],
  ],
  27: [
    'Одна команда, два двигателя',
    'class Jet:\n    def run(self,x): return x*3\nclass Wheel:\n    def run(self,x): return x+2\nx=1',
    'x',
    9,
    ['x = Jet().run(x)', 'x = Wheel().run(x)', 'x -= 1'],
  ],
  29: [
    'Диспетчер склада',
    'from dataclasses import dataclass\n@dataclass\nclass Stock:\n    count: int\n    def take(self,n):\n        if self.count<n: raise ValueError("Нет запаса")\n        self.count-=n\ns=Stock(2)',
    's.count',
    1,
    ['s.take(5)', 's.count += 4', 's.count += 2'],
  ],
};

function setupMission(box, id) {
  const route = routesByLesson[id];
  const [title, initial, view, target, commands] = machines[id] || [];
  const [name, map, limit] = route || [title, null, commands.length];
  const path = route ? map.join('') : '';
  const moves = { '→': [1, 0], '←': [-1, 0], '↑': [0, -1], '↓': [0, 1] };
  const choices = route
    ? [
        '→',
        '↑',
        '←',
        '↓',
        '2× →',
        '2× ↑',
        '2× ←',
        '2× ↓',
        'до стены →',
        'до стены ↑',
        'до стены ←',
        'до стены ↓',
        '↗ ступень',
      ]
    : commands;
  const program = [];
  box.innerHTML = `<div class="eyebrow">Игра · Собери программу</div><h2>${name}</h2>
 <p>${route ? 'Собери все кристаллы и доберись до флага. «До стены» двигает до края или препятствия. Ступень — шаг вправо, затем вверх.' : 'Получи цель за несколько действий. Каждый блок доступен один раз. Лишние блоки можно пропустить.'}</p>
 <div class="stage"></div>
 <div class="palette"></div><div class="program-title">Программа <small></small></div>
 <div class="program"></div><div class="controls"><button class="primary">▷ Выполнить</button><button class="sec">Очистить</button></div>
 <p class="feedback" role="status"></p>`;
  const find = (selector) => box.querySelector(selector);
  const stage = find('.stage');
  const output = find('.feedback');
  const buttons = find('.palette');
  const sequence = find('.program');
  let position;
  const gems = new Set();
  const start = path.indexOf('S');
  const pause = (ms) =>
    new Promise((resolve) =>
      setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms),
    );
  if (route) {
    stage.classList.add('map', 'terrain' + (id % 3));
    stage.innerHTML =
      [...path]
        .map(
          (symbol) =>
            '<div class="tile-' +
            (symbol === '#' ? 'rock' : symbol === 'F' ? 'flag' : symbol === '*' ? 'gem' : 'floor') +
            '"></div>',
        )
        .join('') +
      '<svg class="rover" viewBox="0 0 64 64"><path d="M32 17V8" stroke="#fdc591" stroke-width="4"/><circle cx="32" cy="7" r="5" fill="#ff9854"/><rect x="11" y="13" width="42" height="36" rx="12" fill="#ffe1ae"/><rect x="16" y="20" width="32" height="20" rx="8" fill="#202830"/><path d="M24 28v5m16-5v5" stroke="#86dfd0" stroke-width="4" stroke-linecap="round"/><path d="M15 48h34v9H15z" fill="#ee9952"/><path d="M13 46v13m38-13v13" stroke="#16181b" stroke-width="8"/></svg>';
  } else {
    stage.innerHTML = '<pre></pre><div class="registers"></div><div class="goal"></div>';
    find('pre').textContent = initial;
    find('.goal').textContent = 'Цель · ' + view + ' → ' + JSON.stringify(target);
  }
  function place() {
    const rover = find('.rover');
    rover.style.left = ((position % 6) * 100) / 6 + '%';
    rover.style.top = Math.floor(position / 6) * 20 + '%';
  }
  function reset() {
    if (route) {
      position = start;
      gems.clear();
      place();
      [...path].forEach((symbol, i) => {
        stage.children[i].classList.remove('visited');
        if (symbol === '*') gems.add(i);
      });
    } else find('.registers').textContent = 'Запусти блоки, чтобы увидеть изменения';
  }
  function chip(label, onclick) {
    const button = document.createElement('button');
    button.textContent = label;
    button.onclick = onclick;
    return button;
  }
  function render() {
    sequence.replaceChildren();
    output.textContent = '';
    output.className = 'feedback';
    find('small').textContent = program.length + ' / ' + limit;
    program.forEach((op, i) =>
      sequence.append(
        chip(op, () => {
          program.splice(i, 1);
          render();
        }),
      ),
    );
    if (!program.length)
      sequence.textContent = 'Нажимай блоки выше. Нажми добавленный блок, чтобы убрать его.';
    [...buttons.children].forEach(
      (button) =>
        (button.disabled = program.length >= limit || (!route && program.includes(button.textContent))),
    );
    find('.primary').disabled = !program.length;
  }
  for (const op of route ? choices : shuffledCopy(choices))
    buttons.append(
      chip(op, () => {
        program.push(op);
        render();
      }),
    );
  find('.controls .sec').onclick = () => {
    program.length = 0;
    reset();
    render();
  };
  function highlight(i) {
    [...sequence.children].forEach((button, j) => button.classList.toggle('on', i === j));
  }
  async function travel() {
    for (const [i, op] of program.entries()) {
      highlight(i);
      const directions = op.startsWith('↗')
        ? ['→', '↑']
        : Array(op.startsWith('до') ? 6 : op.startsWith('2') ? 2 : 1).fill(op.at(-1));
      for (const direction of directions) {
        const [dx, dy] = moves[direction],
          x = (position % 6) + dx,
          y = Math.floor(position / 6) + dy;
        const next = y * 6 + x;
        if (x < 0 || x >= 6 || y < 0 || y >= 5 || path[next] === '#') {
          if (op.startsWith('до')) break;
          throw new Error('Блок ' + (i + 1) + ': здесь препятствие. Измени маршрут.');
        }
        stage.children[position].classList.add('visited');
        position = next;
        gems.delete(next);
        place();
        await pause(225);
      }
    }
    if (gems.size) throw new Error('Осталось кристаллов: ' + gems.size + '.');
    if (position !== path.indexOf('F')) throw new Error('Кристаллы собраны. Осталось добраться до флага.');
  }
  async function transform() {
    const trace = program.map((op) => op + '\nprint(json.dumps(' + view + '))').join('\n');
    const result = await runPython('import json\n' + initial + '\n' + trace);
    const frames = result
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    for (const [i, value] of frames.entries()) {
      highlight(i);
      const cells = find('.registers');
      cells.replaceChildren();
      const values = Array.isArray(value) ? value : typeof value === 'string' ? [...value] : [value];
      for (const item of values) {
        const tile = document.createElement('b');
        tile.textContent = item === ' ' ? '␣' : item;
        cells.append(tile);
      }
      await pause(600);
    }
    if (JSON.stringify(frames.at(-1)) !== JSON.stringify(target))
      throw new Error('Результат отличается от цели. Попробуй изменить порядок блоков.');
  }
  find('.primary').onclick = async () => {
    reset();
    output.className = 'feedback';
    output.textContent = 'Выполняем…';
    box.querySelectorAll('button').forEach((button) => (button.disabled = true));
    try {
      await (route ? travel() : transform());
      saveMark('game');
      output.classList.add('l0');
      output.textContent = 'Готово! Программа достигла цели.';
    } catch (error) {
      output.textContent = error.message;
      output.classList.add('l2');
    } finally {
      const message = output.textContent,
        style = output.className;
      box.querySelectorAll('button').forEach((button) => (button.disabled = false));
      render();
      output.textContent = message;
      output.className = style;
    }
  };
  reset();
  render();
}
