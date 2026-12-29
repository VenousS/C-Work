const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const edits = {
  intro: ['ВЗЛЁТ")', 'ВЗЛЁТ")\nprint("ОРБИТА")'],
  variables: ['"4"', 'int("4")', 'speed = 0', 'speed = 10 - power - shield'],
  operators: ['(power - armor) * 2', 'power * 2 - armor'],
  conditions: ['# Вторая стойка?', 'else:\n    hero.strike()'],
  while: ['< 4', '<= 4'],
  loops: ['range(2)', 'range(5)'],
  nested: ['col in range(2)', 'col in range(4)'],
  strings: ['strip()', 'strip().upper()'],
  lists: ['bag.pop()', 'bag.pop()\nbag.insert(1, "щит")'],
  references: ['clone = base', 'clone = base.copy()'],
  tuples: ['for x, y', 'for y, x'],
  dicts: ['for key', 'pets["вода"] = "кит"\nfor key'],
  sets: ['a | b', 'a & b'],
  comprehensions: ['[n for', '[n * 2 for'],
  functions: ['print(charge * 3)', 'return charge * 3'],
  arguments: ['rune("солнце")', 'rune("солнце", power=5)'],
  scope: ['    boost(energy)', '    energy = boost(energy)'],
  recursion: ['branch(n)\n    grow(n - 1)', 'grow(n - 1)\n    branch(n)'],
  callables: ['sorted(racers)', 'sorted(racers, key=lambda x:x[1], reverse=True)'],
  decomposition: [
    'def start():',
    'def launch():\n    stage("старт")\n\ndef start():',
    '    fuel()',
    '    fuel()\n    launch()',
  ],
  objects: ['step(self.x)', 'self.x += 1\n        step(self.x)'],
  classes: ['alpha.fire()', 'alpha.fire()\nbeta=Mech(2)\nbeta.fire()'],
  attributes: ['self.count +=', 'Scout.count +='],
  encapsulation: ['self._level = n', 'self._level = min(100,max(0,n))'],
  magic: ['Gem(self.n)', 'Gem(self.n + other.n)'],
  inheritance: ['pass', 'def damage(self):\n        return super().damage() * 2'],
  polymorphism: [
    'team = [Knight(), Mage()]',
    'class Archer:\n    def act(self):\n        skill("стрела")\nteam = [Knight(), Mage(), Archer()]',
  ],
  composition: ['pass', 'self.sensor = sensor', 'scan(x)', 'scan(self.sensor.read(x))'],
  architecture: ['return power', 'if not power: raise Fault()\n        return power'],
};
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      let time = 0;
      window.requestAnimationFrame = (callback) =>
        callback.name === 'tick' ? frame(() => callback((time += 500))) : frame(callback);
    });
    for (const [slug, changes] of Object.entries(edits)) {
      await page.goto(pathToFileURL('python/' + slug + '.html').href + '#arena');
      const panel = page.locator('#arena');
      const editor = panel.locator('textarea');
      let code = await editor.inputValue();
      for (let i = 0; i < changes.length; i += 2) {
        assert.ok(code.includes(changes[i]), slug + ' stale fixture');
        code = code.replace(changes[i], changes[i + 1]);
      }
      for (const solved of [false, true]) {
        if (solved) await editor.fill(code);
        await panel.locator('button').first().click();
        await page.waitForFunction(
          () =>
            document.querySelector('#arena button').textContent.includes('Запустить') &&
            !document.querySelector('#arena button').disabled,
          null,
          { timeout: 10000 },
        );
        const status = await panel.locator('[role=status]').textContent();
        assert.equal(status.startsWith('Победа'), solved, slug + ' ' + status);
        assert.match(status, /^(Победа|Ход |Цель|Нужен)/, slug + ' ' + status);
        assert.deepEqual(errors, []);
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= 390), slug);
      }
      console.log(slug);
    }
  } finally {
    await browser.close();
  }
})();
