function buildPythonGames() {
  function mission(title, task, command, targets, code, counter, scene) {
    const expected = targets.map((value) => (Array.isArray(value) ? value : [value]));
    const setup = `targets=json.loads(${JSON.stringify(JSON.stringify(expected))})
def dispatch(*args):
    i=sum(1 for event in events if event[2]=="success")
    ok=i<len(targets) and len(args)==len(targets[i]) and all(type(a)==type(b) and a==b for a,b in zip(args,targets[i]))
    actual=", ".join(str(x) for x in args)[:42]
    wanted=", ".join(map(str,targets[i])) if i<len(targets) else "конец программы"
    emit("success" if ok else "error",[actual,wanted])
env["${command}"]=dispatch`;
    return { title, task, code, setup, counter, scene, goal: targets.length, expected };
  }
  return {
    intro: mission(
      'Бортовой журнал · Первый старт',
      'Бортовой компьютер читает команды из print(). Выведи по очереди «ПУСК», «ВЗЛЁТ» и «ОРБИТА» без кавычек, каждую отдельным вызовом.',
      'print',
      ['ПУСК', 'ВЗЛЁТ', 'ОРБИТА'],
      `print("ПУСК")
print("ВЗЛЁТ")`,
      'Фазы',
      'rocket',
    ),
    variables: mission(
      'Школа стражей · Первые очки',
      'Распредели 10 очков: 4 на силу, 3 на защиту, остальные на скорость. Метод stat принимает название и целое число. Преобразуй строку в число и вычисли остаток.',
      'stat',
      [
        ['Сила', 4],
        ['Щит', 3],
        ['Бег', 3],
      ],
      `power = "4"
shield = 3
speed = 0
stat("Сила", power)
stat("Щит", shield)
stat("Бег", speed)`,
      'Навыки',
      'stats',
    ),
    operators: mission(
      'Критический удар',
      'Пробей броню голема. Обычный удар равен силе минус броня, критический — удвоенной силе минус броня. Передай в hit оба значения по очереди.',
      'hit',
      [7, 17],
      `power = 10
armor = 3
hit(power - armor)
hit((power - armor) * 2)`,
      'Удары',
      'boss',
    ),
    while: mission(
      'Последняя застава',
      'До рассвета четыре волны слизней. Вызывай defend с номером волны от 1 до 4 включительно. Проверь границу цикла.',
      'defend',
      [1, 2, 3, 4],
      `wave = 1
while wave < 4:
    defend(wave)
    wave += 1`,
      'Волны',
      'defense',
    ),
    nested: mission(
      'Крепость на облаках',
      'Построй стену из двух рядов по четыре блока. place принимает номер ряда и столбца с нуля. Заполняй каждый ряд слева направо.',
      'place',
      Array.from({ length: 8 }, (_, i) => [Math.floor(i / 4), i % 4]),
      `for row in range(2):
    for col in range(2):
        place(row, col)`,
      'Блоки',
      'wall',
    ),
    strings: mission(
      'Перехват · Сектор 7',
      'Отправь через send три части шифра: SKY, 07, EAST. Удали внешние пробелы, переведи буквы в верхний регистр и раздели сигнал по дефису.',
      'send',
      ['SKY', '07', 'EAST'],
      `raw = " sky-07-east "
parts = raw.strip().split("-")
for part in parts:
    send(part)`,
      'Ключи',
      'terminal',
    ),
    lists: mission(
      'Рюкзак следопыта',
      'Выложи предметы через equip в порядке меч, щит, зелье. Вставь щит на позицию 1 и убери камень в конце списка.',
      'equip',
      ['меч', 'щит', 'зелье'],
      `bag = ["меч", "зелье", "камень"]
bag.pop()
for item in bag:
    equip(item)`,
      'Предметы',
      'bag',
    ),
    references: mission(
      'Две лаборатории',
      'Сохрани в исходной пробирке синюю эссенцию. В копию добавь огонь. Покажи сначала оригинал, затем смесь. Распаковка * передаёт компоненты отдельно.',
      'show',
      ['лёд', ['лёд', 'огонь']],
      `base = ["лёд"]
clone = base
clone.append("огонь")
show(*base)
show(*clone)`,
      'Пробы',
      'flasks',
    ),
    tuples: mission(
      'Прыжки между островами',
      'Переправься через три острова. Координаты в журнале записаны как (y, x), а jump ждёт x, y. Исправь распаковку.',
      'jump',
      [
        [1, 2],
        [3, 1],
        [4, 3],
      ],
      `route = [(2, 1), (1, 3), (3, 4)]
for x, y in route:
    jump(x, y)`,
      'Прыжки',
      'islands',
    ),
    dicts: mission(
      'Лига духов',
      'Призови духов по стихиям: огонь — лис, вода — кит, воздух — сова. Дополни словарь, чтобы summon получил нужные имена.',
      'summon',
      ['лис', 'кит', 'сова'],
      `pets = {"огонь": "лис",
        "воздух": "сова"}
for key in ["огонь", "вода", "воздух"]:
    summon(pets.get(key, "?"))`,
      'Духи',
      'pets',
    ),
    sets: mission(
      'Алхимия · Лунный эликсир',
      'Добавь в котёл только общие ингредиенты двух рецептов. Используй пересечение множеств. sorted задаёт порядок добавления: мох, роса.',
      'brew',
      ['мох', 'роса'],
      `a = {"мох", "пыль", "роса"}
b = {"роса", "мох", "соль"}
for item in sorted(a | b):
    brew(item)`,
      'Компоненты',
      'brew',
    ),
    comprehensions: mission(
      'Созвездие маяков',
      'Отбери чётные частоты и удвой их. Для каждого маяка передай в beacon частоту 4, 8 и 12 соответственно.',
      'beacon',
      [4, 8, 12],
      `signals = range(1, 7)
freq = [n for n in signals
        if n % 2 == 0]
for f in freq:
    beacon(f)`,
      'Маяки',
      'stars',
    ),
    functions: mission(
      'Академия заклинаний',
      'Заклинание утраивает заряд. Верни результат из spell, чтобы cast получил 3, 6 и 9. Сравни вывод print и значение return.',
      'cast',
      [3, 6, 9],
      `def spell(charge):
    print(charge * 3)

for n in range(1, 4):
    cast(spell(n))`,
      'Чары',
      'spell',
    ),
    arguments: mission(
      'Кузница рун',
      'Создай руны «луна» силой 2 и «солнце» силой 5. Оставь значение по умолчанию для первой и передай именованный аргумент power для второй.',
      'forge',
      [
        ['луна', 2],
        ['солнце', 5],
      ],
      `def rune(name, power=2):
    forge(name, power)

rune("луна")
rune("солнце")`,
      'Руны',
      'forge',
    ),
    scope: mission(
      'Резервный реактор',
      'Запитай три секции станции. charge должен последовательно получить 2, 4, 6. Верни обновлённую энергию из функции и сохрани её после каждого вызова.',
      'charge',
      [2, 4, 6],
      `def boost(energy):
    energy += 2
    return energy

energy = 0
for i in range(3):
    boost(energy)
    charge(energy)`,
      'Секции',
      'reactor',
    ),
    recursion: mission(
      'Древо сновидений',
      'Вырази рост через рекурсию. Сначала вырасти нижние ярусы вызовом grow(n - 1), затем вызови branch(n). Дерево ждёт уровни с 1 до 5.',
      'branch',
      [1, 2, 3, 4, 5],
      `def grow(n):
    if n == 0:
        return
    branch(n)
    grow(n - 1)

grow(5)`,
      'Ярусы',
      'tree',
    ),
    callables: mission(
      'Гонки на аэробордах',
      'Выпусти гонщиков от самого быстрого к медленному. Передай sorted функцию key, выбирающую скорость из пары, и включи обратный порядок.',
      'launch',
      ['Юки', 'Мио', 'Рин'],
      `racers = [("Мио", 8), ("Рин", 6),
          ("Юки", 10)]
order = sorted(racers)
for name, speed in order:
    launch(name)`,
      'Гонщики',
      'race',
    ),
    decomposition: mission(
      'Космодром · Обратный отсчёт',
      'Собери запуск в функции start. Вызови проверку, заправку и взлёт в таком порядке. Вынеси команду stage("старт") в отдельную функцию.',
      'stage',
      ['тест', 'топливо', 'старт'],
      `def check():
    stage("тест")

def fuel():
    stage("топливо")

def start():
    check()
    fuel()

start()`,
      'Этапы',
      'rocket',
    ),
    objects: mission(
      'Робот на крыше',
      'Доведи робота до третьей антенны. Храни координату в self.x и увеличивай её в move. Вызови метод три раза. step ждёт позиции 1, 2 и 3.',
      'step',
      [1, 2, 3],
      `class Bot:
    x = 0
    def move(self):
        step(self.x)

bot = Bot()
for i in range(3):
    bot.move()`,
      'Антенны',
      'bot',
    ),
    attributes: mission(
      'Ангар · Серийные номера',
      'Общий счётчик Scout.count должен расти с каждым новым разведчиком. Зарегистрируй через register номера 1, 2, 3. Почему self.count создаёт личный атрибут?',
      'register',
      [1, 2, 3],
      `class Scout:
    count = 0
    def __init__(self):
        self.count += 1
        register(self.count)

fleet = [Scout() for i in range(3)]`,
      'Разведчики',
      'fleet',
    ),
    encapsulation: mission(
      'Защитный купол',
      'В сеттере ограничь заряд диапазоном от 0 до 100 через min и max. При запросах −5, 65 и 140 купол должен получить 0, 65 и 100.',
      'shield',
      [0, 65, 100],
      `class Core:
    @property
    def level(self):
        return self._level

    @level.setter
    def level(self, n):
        self._level = n

core = Core()
for n in [-5, 65, 140]:
    core.level = n
    shield(core.level)`,
      'Проверки',
      'dome',
    ),
    magic: mission(
      'Слияние кристаллов',
      'Сложи энергию кристаллов через __add__. Верни новый Gem, чтобы исходный сохранил заряд 2, а новый получил 7.',
      'gem',
      [2, 7],
      `class Gem:
    def __init__(self, n):
        self.n = n

    def __add__(self, other):
        return Gem(self.n)

a = Gem(2)
b = a + Gem(5)
gem(a.n)
gem(b.n)`,
      'Кристаллы',
      'gems',
    ),
    inheritance: mission(
      'Гильдия · Боевые классы',
      'Обычный герой наносит 3 урона. Переопредели damage у мага: получи базовый урон через super().damage() и удвой его.',
      'attack',
      [3, 6],
      `class Hero:
    def damage(self):
        return 3

class Mage(Hero):
    pass

for hero in [Hero(), Mage()]:
    attack(hero.damage())`,
      'Атаки',
      'guild',
    ),
    polymorphism: mission(
      'Рейд на повелителя теней',
      'Герои действуют через общий метод act. Рыцарь снимает щит, маг применяет лёд, лучник выпускает стрелу. Добавь класс Archer и его экземпляр в команду.',
      'skill',
      ['щит', 'лёд', 'стрела'],
      `class Knight:
    def act(self):
        skill("щит")

class Mage:
    def act(self):
        skill("лёд")

team = [Knight(), Mage()]
for hero in team:
    hero.act()`,
      'Приёмы',
      'raid',
    ),
    composition: mission(
      'Лунный разведчик',
      'Робот несёт датчик. Сохрани переданный sensor в экземпляре и вызывай его метод read(x) при каждом сканировании. scan ждёт 2, 4, 6.',
      'scan',
      [2, 4, 6],
      `class Sensor:
    def read(self, x):
        return x * 2

class Rover:
    def __init__(self, sensor):
        pass
    def probe(self, x):
        scan(x)

bot = Rover(Sensor())
for x in [1, 2, 3]:
    bot.probe(x)`,
      'Сигналы',
      'rover',
    ),
    architecture: mission(
      'Орбитальная верфь',
      'Модуль отвечает за проверку мощности, станция — за сборку. При нулевой мощности выброси Fault(). Перехвати исключение для бракованной детали и продолжи сборку модулей 1, 2 и 3.',
      'dock',
      [1, 2, 3],
      `class Fault(Exception):
    pass

class Module:
    def check(self, power):
        return power

class Station:
    def build(self, parts):
        for p in parts:
            try:
                dock(Module().check(p))
            except Fault:
                continue

Station().build([1, 0, 2, 3])`,
      'Модули',
      'station',
    ),
  };
}
