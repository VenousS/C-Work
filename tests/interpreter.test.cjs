const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const script = new vm.Script(
  readFileSync(join(__dirname, '../assets/js/interpreter.js'), 'utf8') + '\nsolutionWorker();',
);

function run(language, source, inputs) {
  let response;
  const self = { postMessage: (data) => (response = data) };
  script.runInNewContext({ self }, { codeGeneration: { strings: false, wasm: false } });
  const tests = inputs.map((args) => ({ args }));
  self.onmessage({ data: { language, source, functionName: 'solve', tests } });
  return structuredClone(response);
}

test('Python handles ranges, indentation and early return', () => {
  const source = `def solve(values):
    for i in range(len(values)-1, -1, -1):
        if 0 < values[i] < 5:
            return i
    return -1`;
  const { results } = run('Python', source, [[[1, 8, 2, 9]], [[7, 0]], [[1]]]);
  assert.deepEqual(
    results.map((test) => test.result),
    [2, -1, 0],
  );
});

test('Python uses floor division and simultaneous assignment', () => {
  const { results } = run(
    'Python',
    `def solve(a):
    a[0], a[-1] = a[-1], a[0]
    return a[0] // a[-1]`,
    [[[2, -5]]],
  );
  assert.equal(results[0].result, -3);
  assert.deepEqual(results[0].args, [[-5, 2]]);
});

test('C++ truncates division and checks array bounds', () => {
  const { results } = run('C++', 'int solve(int a[], int n){return a[n-1]/2;}', [
    [[-5], 1],
    [[1], 2],
  ]);
  assert.equal(results[0].result, -2);
  assert.match(results[1].error, /Индекс/);
});

test('Python reports syntax and runtime errors with line numbers', () => {
  assert.match(run('Python', 'def solve(x):\n    if x\n        return x', [[2]]).error, /Строка 2/);
  assert.match(run('Python', 'def solve(x):\n    return 4 // x', [[0]]).results[0].error, /Строка 2.*ноль/);
});

test('Both interpreters stop infinite loops', () => {
  for (const [language, source] of [
    ['Python', 'def solve(x):\n    while True:\n        pass'],
    ['C++', 'int solve(int x){for(;;){}}'],
  ]) {
    assert.match(run(language, source, [[1]]).results[0].error, /Цикл/);
  }
});

test('A missing return is distinct from a zero result', () => {
  const { results } = run('Python', 'def solve(x):\n    if x:\n        return 0', [[0], [1]]);
  assert.deepEqual(
    results.map((test) => test.result),
    [undefined, 0],
  );
});
