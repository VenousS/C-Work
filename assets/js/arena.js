(() => {
  const root = document.querySelector('#arena');
  const game = root.dataset.game;
  const games = {
    ...buildPythonGames(),
    conditions: {
      title: 'Дуэль у красных ворот',
      task: 'Отрази удар, а затем контратакуй. Проверь обе стойки противника. Добавь ветку else с вызовом hero.strike(), когда враг открыт.',
      code: `if enemy == "удар":
    hero.block()
# Вторая стойка?`,
      setup: `class Hero:
    def block(self): emit("block")
    def strike(self): emit("strike")
env["hero"]=Hero()`,
      rounds: ['удар', 'открыт'],
      goal: 2,
      counter: 'Стойки',
    },
    loops: {
      title: 'Подземелье пяти огней',
      task: 'Доберись до ворот и зажги все пять кристаллов. hero.move() делает шаг, hero.light() зажигает кристалл на текущей плите. Измени число повторений.',
      code: `for i in range(2):
    hero.move()
    hero.light()`,
      setup: `class Hero:
    def move(self): emit("move")
    def light(self): emit("light")
env["hero"]=Hero()`,
      goal: 5,
      counter: 'Огни',
    },
    classes: {
      title: 'Мехи · Пробой брони',
      task: 'У дрона 3 единицы брони. Каждый мех может выстрелить один раз. Создай второй экземпляр Mech с мощностью 2 и вызови его метод fire().',
      code: `class Mech:
    def __init__(self, power):
        self.power = power

    def fire(self):
        shoot(self, self.power)

alpha = Mech(1)
alpha.fire()`,
      setup: `pilots=[]
def shoot(robot,power):
    if not isinstance(robot,env.get("Mech",type(None))) or type(power)!=int or power not in (1,2):
        raise ValueError("Нужен мех с мощностью 1 или 2")
    if any(robot is other for other in pilots):
        raise ValueError("Этот мех уже стрелял")
    pilots.append(robot)
    emit("fire",power)
env["shoot"]=shoot`,
      goal: 3,
      counter: 'Урон',
    },
  };
  const spec = games[game];
  function program(code) {
    return `import sys, json, io, contextlib
source=compile(${JSON.stringify(code)},"arena.py","exec")
events=[]
def append(event):
    if len(events)>=120: raise RuntimeError("Лимит 120 шагов. Сократи цикл.")
    events.append(event)
def trace(frame,kind,arg):
    if frame.f_code.co_filename!="arena.py": return None
    if kind=="line":
        # CPython 3.12.0 can overwrite inlined comprehension variables when reading module f_locals.
        scope=frame.f_globals if frame.f_code.co_name=="<module>" else frame.f_locals
        values=[k+"="+repr(v)[:24] for k,v in scope.items() if not k.startswith("_") and type(v) in (str,int,bool,float,list,tuple,dict,set)]
        if "self" in scope and hasattr(scope["self"],"power"):
            values.append("self.power="+str(scope["self"].power)[:10])
        append([frame.f_lineno,", ".join(values[:4])[:90],"",0])
    return trace
def emit(action,value=0):
    if events[-1][2]: append(events[-1][:2]+["",0])
    events[-1][2:]=[action,value]
with contextlib.redirect_stdout(io.StringIO()) as out:
    for stance in ${JSON.stringify(spec.rounds || [''])}:
        env={"__name__":"__main__"}
        if stance: env["enemy"]=stance
${spec.setup
  .split('\n')
  .map((line) => '        ' + line)
  .join('\n')}
        start=len(events)
        sys.settrace(trace)
        try:
            exec(source,env)
        finally:
            sys.settrace(None)
        if stance:
            moves=[e[2] for e in events[start:] if e[2]]
            if moves!=[("block" if stance=="удар" else "strike")]:
                del events[start:]
                append([1,stance,"miss",0])
                break
print(json.dumps([events,out.getvalue()[:300]],ensure_ascii=False))`;
  }
  root.innerHTML = `<div class="eyebrow">Python · Игровая лаборатория</div><h2>${spec.title}</h2><p>${spec.task}</p>
<div class="arena-board"><div class="arena-editor"><pre aria-hidden="true"></pre><textarea aria-label="Код игры Python" wrap="off" spellcheck="false"></textarea></div>
<div class="arena-screen"><canvas width="640" height="320" aria-label="${spec.title}"></canvas><div class="arena-score"></div><code></code></div></div>
<div class="arena-tools"><button class="primary">▶ Запустить</button><button>Шаг →</button><button>Сброс</button><select aria-label="Скорость"><option value=".5">×0.5</option><option selected value="1">×1</option><option value="2">×2</option></select><button>Исходный код</button></div><div role="status"></div>`;
  const find = (s) => root.querySelector(s);
  const editor = find('textarea'),
    numbers = find('pre'),
    status = find('[role=status]'),
    vars = find('code'),
    speed = find('select');
  const [play, step, reset, restore] = root.querySelectorAll('button');
  const draw = createArenaScene(find('canvas'), game, spec);
  editor.value = spec.code;
  enableTabIndentation(editor);
  editor.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    const line = editor.value.slice(0, editor.selectionStart).split('\n').pop();
    const indent = line.match(/^\s*/)[0] + (line.trimEnd().endsWith(':') ? '    ' : '');
    editor.setRangeText('\n' + indent, editor.selectionStart, editor.selectionEnd, 'end');
    editor.dispatchEvent(new Event('input'));
  });
  let token = 0,
    events = [],
    index = 0,
    playing = false,
    loading = false,
    state,
    frame,
    output = '';
  function mark(line) {
    const y = (line - 1) * 23;
    if (line && (y < editor.scrollTop || y + 40 > editor.scrollTop + editor.clientHeight))
      editor.scrollTop = Math.max(0, y - 46);
    editor.style.setProperty('--row', y + 10 - editor.scrollTop + 'px');
    numbers.scrollTop = editor.scrollTop;
  }
  let active = 0;
  editor.onscroll = () => {
    numbers.scrollTop = editor.scrollTop;
    editor.style.setProperty('--row', (active - 1) * 23 + 10 - editor.scrollTop + 'px');
  };
  function controls() {
    play.disabled = step.disabled = loading;
    play.textContent = playing ? 'Ⅱ Пауза' : index && index < events.length ? '▶ Продолжить' : '▶ Запустить';
    step.disabled = loading || playing;
  }
  function score() {
    find('.arena-score').textContent =
      spec.counter +
      ' ' +
      state.points +
      ' / ' +
      spec.goal +
      '    ·    ' +
      (events.length ? 'Шаг ' + index + ' / ' + events.length : 'Старт');
  }
  function clear() {
    editor.removeAttribute('aria-invalid');
    token++;
    cancelAnimationFrame(frame);
    events = [];
    index = active = 0;
    playing = loading = false;
    state = { points: 0, x: 0, shots: 0, failed: false };
    numbers.textContent = editor.value
      .split('\n')
      .map((_, i) => i + 1)
      .join('\n');
    mark(0);
    controls();
    score();
    draw(state, '', 1);
    vars.textContent = 'Переменные появятся здесь';
    status.textContent = 'Измени код или запусти пример.';
  }
  function advance() {
    const [line, values, action, power] = events[index++];
    active = line;
    mark(line);
    vars.textContent = values || 'Строка ' + line;
    const before = { ...state };
    if (action === 'success') state.points++;
    if (action === 'error') state.failed = true;
    if (action === 'move') state.x++;
    if (action === 'light' && state.x === state.points + 1) state.points++;
    if (action === 'block' || action === 'strike') state.points++;
    if (action === 'miss' || state.x > 5) state.failed = true;
    if (action === 'fire') {
      state.shots++;
      state.points += power;
    }
    score();
    status.textContent =
      {
        success: 'Ход принят · ' + power[0],
        error: 'Проверь ход',
        move: 'Шаг к воротам',
        light: 'Активация кристалла',
        block: 'Парирование',
        strike: 'Контрудар',
        fire: 'Залп · ' + power,
        miss: 'Пропущен удар',
      }[action] || 'Строка ' + line;
    const duration = (action ? 980 : 470) / Number(speed.value);
    let start;
    function tick(time) {
      start ??= time;
      const p = Math.min(1, (time - start) / duration);
      draw(before, action, p, state, power);
      if (p < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (state.failed || index === events.length) {
        playing = false;
        const won = !state.failed && state.points >= spec.goal;
        status.textContent =
          (won
            ? 'Победа! Испытание пройдено.'
            : action === 'error'
              ? 'Ход ' + (state.points + 1) + '. Получено «' + power[0] + '», ожидалось «' + power[1] + '».'
              : state.failed && game === 'conditions'
                ? 'Нужен ровно один верный ответ на каждую стойку.'
                : 'Цель пока не достигнута. Измени код и попробуй ещё раз.') + (output ? ' · ' + output : '');
        events = [];
        controls();
      } else if (playing) advance();
      else controls();
    }
    step.disabled = true;
    play.disabled = !playing;
    frame = requestAnimationFrame(tick);
  }

  async function start(auto) {
    if (playing) {
      playing = false;
      play.disabled = true;
      return;
    }
    if (!events.length) {
      clear();
      loading = true;
      controls();
      status.textContent = 'Запускаем Python…';
      const id = token;
      try {
        const result = JSON.parse(await runPython(program(editor.value)));
        if (id !== token) return;
        [events, output] = result;
        if (!events.length) throw Error('Напиши хотя бы одну команду.');
      } catch (error) {
        if (id !== token) return;
        const location = [...error.message.matchAll(/File "arena\.py", line (\d+)/g)].pop();
        if (location) {
          active = Number(location[1]);
          mark(active);
          editor.setAttribute('aria-invalid', 'true');
          status.textContent = 'Строка ' + active + ' · ' + error.message.trim().split('\n').pop();
        } else status.textContent = error.message;
        events = [];
        return;
      } finally {
        if (id === token) {
          loading = false;
          controls();
        }
      }
    }
    playing = auto;
    controls();
    advance();
  }
  play.onclick = () => start(true);
  step.onclick = () => start(false);
  reset.onclick = editor.oninput = clear;
  restore.onclick = () => {
    editor.value = spec.code;
    clear();
  };
  clear();
})();
