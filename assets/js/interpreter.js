// Only this fixed function is serialized into the worker. Source text arrives via postMessage.
function solutionWorker() {
  const precedence = new Map(
    [
      ['= += -= *= /= %=', 1],
      ['||', 2],
      ['&&', 3],
      ['|', 4],
      ['^', 5],
      ['&', 6],
      ['== !=', 7],
      ['< > <= >=', 8],
      ['<< >>', 9],
      ['+ -', 10],
      ['* / %', 11],
    ].flatMap(([operators, rank]) =>
      operators
        .trim()
        .split(' ')
        .map((operator) => [operator, rank]),
    ),
  );

  const sourceLines = [];
  let currentLine;
  function describeError(error) {
    return currentLine ? 'Строка ' + currentLine + '. ' + error.message : error.message;
  }
  function tokenizePython(source) {
    const tokens = [];
    const indents = [0];
    for (const [index, raw] of source.split('\n').entries()) {
      const line = raw.split('#')[0].replaceAll('\t', '    ').trimEnd();
      if (!line) continue;
      const indent = line.length - line.trimStart().length;
      if (indent > indents.at(-1)) {
        indents.push(indent);
        tokens.push('INDENT');
      }
      while (indent < indents.at(-1)) {
        tokens.push('DEDENT');
        indents.pop();
      }
      if (indent !== indents.at(-1)) throw new Error('Проверь отступ в строке ' + (index + 1));
      tokens.push(...line.match(/[a-zA-Z_]\w*|\d+|\/\/=|\/\/|\*\*|<<|>>|[=!<>+*/%-]=|\S/g), 'NEWLINE');
      while (sourceLines.length < tokens.length) sourceLines.push(index + 1);
    }
    return tokens.concat(indents.slice(1).map(() => 'DEDENT'));
  }
  function parsePython({ line, peek, take, expect, identifier, expression }, functionName) {
    expect('def');
    expect(functionName);
    expect('(');
    const parameters = [];
    if (peek() !== ')')
      do {
        parameters.push(identifier());
      } while (take(','));
    expect(')');

    function suite() {
      expect(':');
      if (!take('NEWLINE')) return { line: line(), ...simple() };
      if (!take('INDENT')) throw new Error('Нужен отступ перед телом блока.');
      const statements = [];
      while (!take('DEDENT')) statements.push({ line: line(), ...statement() });
      return { kind: 'block', statements };
    }
    function conditional() {
      const condition = expression();
      const yes = suite();
      const no = take('elif') ? conditional() : take('else') ? suite() : null;
      return { kind: 'if', condition, yes, no };
    }
    function statement() {
      if (take('if')) return conditional();
      if (take('while')) return { kind: 'loop', condition: expression(), body: suite() };
      if (take('for')) {
        const name = identifier();
        expect('in');
        const args = [];
        let list;
        if (take('range')) {
          expect('(');
          do {
            args.push(expression());
          } while (take(','));
          expect(')');
          if (args.length > 3) throw new Error('У range не больше трёх аргументов.');
        } else list = identifier();
        return { kind: 'for', name, args, list, body: suite() };
      }
      return simple();
    }
    function simple() {
      let node;
      if (take('return')) node = { kind: 'return', value: peek() === 'NEWLINE' ? null : expression() };
      else if (take('pass')) node = { kind: 'empty' };
      else if (take('break')) node = { kind: 'break' };
      else if (take('continue')) node = { kind: 'continue' };
      else {
        const left = expression();
        if (take(',')) {
          const second = expression();
          expect('=');
          const firstValue = expression();
          expect(',');
          node = { kind: 'pair', left, second, firstValue, secondValue: expression() };
        } else if (['=', '+=', '-=', '*=', '//=', '/=', '%='].includes(peek())) {
          const operator = peek();
          take(operator);
          node = { kind: 'expression', value: { kind: 'binary', left, operator, right: expression() } };
        } else node = { kind: 'expression', value: left };
      }
      expect('NEWLINE');
      return node;
    }
    const body = suite();
    if (peek() !== undefined) throw new Error('Оставь только одну функцию solve.');
    return { parameters, body };
  }

  let python = false;
  function parse(source, functionName) {
    const tokens = python
      ? tokenizePython(source)
      : (source.match(
          /\/\/[^\n]*|\/\*[\s\S]*?\*\/|[a-zA-Z_]\w*|\d+|::|\+\+|--|&&|\|\||<<|>>|[=!<>+*/%-]=|\S/g,
        ) ?? []);
    if (tokens.length > 4096) throw new Error('В программе слишком много команд.');
    const input = python
      ? tokens
      : tokens.filter((token) => !token.startsWith('//') && !token.startsWith('/*'));
    let position = 0;
    const peek = () => input[position];
    function take(token) {
      if (peek() !== token) return false;
      position++;
      return true;
    }
    function expect(token) {
      if (take(token)) return;
      if (python && token === 'NEWLINE') throw new Error('Лишний текст в конце строки. Проверь синтаксис.');
      const actual = python && ['INDENT', 'DEDENT', 'NEWLINE'].includes(peek()) ? 'конец строки' : peek();
      throw new Error('Ожидалось «' + token + '», получено «' + (actual ?? 'конец программы') + '».');
    }
    function identifier() {
      if (!/^[a-zA-Z_]\w*$/.test(peek() ?? '')) throw new Error('Ожидалось имя переменной или функции.');
      return input[position++];
    }
    function readType() {
      take('const');
      if (take('long')) {
        take('long');
        take('int');
        return true;
      }
      return take('int') || take('auto') || take('bool');
    }
    function atom() {
      const token = peek();
      if (take('(')) {
        const value = expression();
        expect(')');
        return value;
      }
      if (python && take('not')) return { kind: 'prefix', operator: '!', operand: expression(4) };
      if (python && token === '!') throw new Error('Используй not для отрицания.');
      if (['!', '-', '+', '++', '--', '~'].includes(token)) {
        position++;
        return { kind: 'prefix', operator: token, operand: atom() };
      }
      if (/^\d+$/.test(token) || (python ? ['True', 'False'] : ['true', 'false']).includes(token)) {
        position++;
        const value = /^\d+$/.test(token) ? Number(token) : Number(token.toLowerCase() === 'true');
        if (!Number.isSafeInteger(value)) throw new Error('Слишком большое число.');
        return { kind: 'number', value };
      }
      if (!python && take('std')) expect('::');
      const name = identifier();
      if (take('(')) {
        if (python && ['len', 'sum', 'min', 'max'].includes(name) && input[position + 1] === ')') {
          const list = identifier();
          expect(')');
          return { kind: 'aggregate', name, list };
        }
        if (!(python ? ['min', 'max', 'abs', 'int'] : ['check', 'swap', 'min', 'max', 'abs']).includes(name))
          throw new Error('Функция ' + name + ' не поддерживается.');
        const args = [expression()];
        while (take(',')) args.push(expression());
        expect(')');
        if (args.length !== (['check', 'abs', 'int'].includes(name) ? 1 : 2))
          throw new Error('Проверь аргументы ' + name + '.');
        return { kind: 'call', name, args };
      }
      const operand = { kind: 'variable', name };
      if (take('[')) {
        operand.index = expression();
        expect(']');
      }
      if (take('++') || take('--')) return { kind: 'postfix', operator: input[position - 1], operand };
      return operand;
    }
    function expression(minRank = python ? 2 : 1) {
      let left = atom();
      while (precedence.get(peek()) >= minRank) {
        const operator = input[position++];
        const rank = precedence.get(operator);
        if (python && rank === 4) {
          const operands = [left, expression(5)],
            operators = [operator];
          while (precedence.get(peek()) === 4) {
            operators.push(input[position++]);
            operands.push(expression(5));
          }
          left = { kind: 'comparison', operands, operators };
          continue;
        }
        const right = expression(rank === 1 || operator === '**' ? rank : rank + 1);
        left = { kind: 'binary', operator, left, right };
      }
      if (python && minRank === 2 && take('if')) {
        const condition = expression(3);
        expect('else');
        return { kind: 'conditional', condition, yes: left, no: expression() };
      }
      if (minRank === 1 && take('?')) {
        const yes = expression();
        expect(':');
        return { kind: 'conditional', condition: left, yes, no: expression() };
      }
      return left;
    }
    function block() {
      expect('{');
      const statements = [];
      while (!take('}')) statements.push(statement());
      return { kind: 'block', statements };
    }
    function statement() {
      if (peek() === '{') return block();
      if (take(';')) return { kind: 'empty' };
      if (take('if')) {
        expect('(');
        const condition = expression();
        expect(')');
        const yes = statement();
        return { kind: 'if', condition, yes, no: take('else') ? statement() : null };
      }
      if (take('while') || take('for')) {
        const counted = input[position - 1] === 'for';
        expect('(');
        const init = counted ? statement() : null;
        const condition = counted && peek() === ';' ? null : expression();
        if (counted) expect(';');
        const update = counted && peek() !== ')' ? expression() : null;
        expect(')');
        return { kind: 'loop', init, condition, update, body: statement() };
      }
      if (take('return') || take('break') || take('continue')) {
        const kind = input[position - 1];
        const value = kind === 'return' && peek() !== ';' ? expression() : null;
        expect(';');
        return { kind, value };
      }
      if (readType()) {
        const declarations = [];
        do {
          const name = identifier();
          declarations.push({ name, value: take('=') ? expression() : null });
        } while (take(','));
        expect(';');
        return { kind: 'declare', declarations };
      }
      const value = expression();
      expect(';');
      return { kind: 'expression', value };
    }

    if (python) {
      const line = () => sourceLines[position] ?? sourceLines.at(-1);
      try {
        return parsePython({ line, peek, take, expect, identifier, expression }, functionName);
      } catch (error) {
        currentLine = line();
        throw error;
      }
    }
    if (!take('void') && !readType()) throw new Error('Укажи тип функции ' + functionName + '.');
    if (identifier() !== functionName)
      throw new Error('Не нашёл функцию ' + functionName + '. Проверь название.');
    expect('(');
    const parameters = [];
    if (peek() !== ')')
      do {
        if (!readType()) throw new Error('Укажи тип параметра.');
        take('&') || take('*');
        parameters.push(identifier());
        if (take('[')) expect(']');
      } while (take(','));
    expect(')');
    const body = block();
    if (position !== input.length) throw new Error('Оставь только функцию ' + functionName + '.');
    return { parameters, body };
  }

  function calculate(operator, left, right) {
    if ((operator === '/' || operator === '%' || operator === '//') && right === 0)
      throw new Error('Деление на ноль.');
    switch (operator) {
      case '+':
        return left + right;
      case '-':
        return left - right;
      case '*':
        return left * right;
      case '/':
        return python ? left / right : Math.trunc(left / right);
      case '//':
        return Math.floor(left / right);
      case '**':
        return left ** right;
      case '%':
        return python ? left - Math.floor(left / right) * right : left % right;
      case '==':
        return Number(left === right);
      case '!=':
        return Number(left !== right);
      case '<':
        return Number(left < right);
      case '>':
        return Number(left > right);
      case '<=':
        return Number(left <= right);
      case '>=':
        return Number(left >= right);
      case '&':
        return left & right;
      case '|':
        return left | right;
      case '^':
        return left ^ right;
      case '<<':
        return left << right;
      case '>>':
        return left >> right;
      default:
        throw new Error('Неизвестный оператор.');
    }
  }

  function execute(program, test, trace) {
    const { args, target, stepLimit } = test;
    if (args.length !== program.parameters.length) throw new Error('Проверь количество параметров функции.');
    let remaining = target === undefined ? 200000 : 100000;
    const scopes = [new Map(program.parameters.map((name, index) => [name, { value: args[index] }]))];
    function getList(name) {
      const array = scopes[0].get(name)?.value;
      if (!Array.isArray(array)) throw new Error('Ожидался список: ' + name);
      return array;
    }
    function assign(node, value) {
      if (python && node.kind === 'variable' && node.index === undefined) scopes[0].set(node.name, { value });
      else reference(node).value = value;
      return value;
    }
    function reference(node) {
      if (node.kind !== 'variable') throw new Error('Ожидалась переменная.');
      const binding = scopes.findLast((scope) => scope.has(node.name))?.get(node.name);
      if (!binding) throw new Error('Неизвестная переменная: ' + node.name);
      if (node.index === undefined) {
        if (Array.isArray(binding.value)) throw new Error('Укажи индекс массива.');
        return binding;
      }
      const array = binding.value;
      let index = evaluate(node.index);
      if (python && index < 0 && Array.isArray(array)) index += array.length;
      if (!Array.isArray(array) || !Number.isInteger(index) || index < 0 || index >= array.length)
        throw new Error('Индекс за границами массива: ' + index);
      return {
        get value() {
          return array[index];
        },
        set value(value) {
          array[index] = value;
        },
      };
    }
    function evaluate(node) {
      switch (node.kind) {
        case 'aggregate': {
          const array = getList(node.list);
          if (node.name === 'len') return array.length;
          if (node.name === 'sum') return array.reduce((sum, value) => sum + value, 0);
          return node.name === 'min' ? Math.min(...array) : Math.max(...array);
        }
        case 'number':
          return node.value;
        case 'variable':
          return reference(node).value;
        case 'conditional':
          return evaluate(node.condition) ? evaluate(node.yes) : evaluate(node.no);
        case 'prefix':
        case 'postfix': {
          if (node.operator === '!') return Number(!evaluate(node.operand));
          if (node.operator === '-') return -evaluate(node.operand);
          if (node.operator === '+') return evaluate(node.operand);
          if (node.operator === '~') return ~evaluate(node.operand);
          const variable = reference(node.operand);
          const old = variable.value;
          variable.value += node.operator === '++' ? 1 : -1;
          return node.kind === 'prefix' ? variable.value : old;
        }
        case 'comparison': {
          let previous = evaluate(node.operands[0]);
          for (const [index, operator] of node.operators.entries()) {
            const next = evaluate(node.operands[index + 1]);
            if (!calculate(operator, previous, next)) return 0;
            previous = next;
          }
          return 1;
        }
        case 'binary': {
          const { operator, left, right } = node;
          if (operator === '=') return assign(left, evaluate(right));
          if (precedence.get(operator) === 1) {
            const destination = reference(left);
            const value = evaluate(right);
            destination.value = calculate(operator.slice(0, -1), destination.value, value);
            return destination.value;
          }
          if (operator === 'and') return evaluate(left) && evaluate(right);
          if (operator === 'or') return evaluate(left) || evaluate(right);
          if (operator === '&&') return Number(Boolean(evaluate(left) && evaluate(right)));
          if (operator === '||') return Number(Boolean(evaluate(left) || evaluate(right)));
          return calculate(operator, evaluate(left), evaluate(right));
        }
        case 'call': {
          const [first, second] = node.args;
          if (node.name === 'swap') {
            const a = reference(first),
              b = reference(second);
            [a.value, b.value] = [b.value, a.value];
            return 0;
          }
          const value = evaluate(first);
          if (node.name === 'int') return Math.trunc(value);
          if (node.name === 'abs') return Math.abs(value);
          if (node.name === 'min') return Math.min(value, evaluate(second));
          if (node.name === 'max') return Math.max(value, evaluate(second));
          if (target === undefined) throw new Error('check доступна только в задаче поиска.');
          if (++trace.steps > stepLimit) throw new Error('Слишком много шагов: лимит ' + stepLimit);
          const direction = target === value ? 0 : target > value ? 1 : -1;
          trace.log.push([value, direction]);
          return direction;
        }
      }
    }
    function run(node) {
      if (!node) return;
      if (node.line) currentLine = node.line;
      switch (node.kind) {
        case 'pair': {
          const first = evaluate(node.firstValue),
            second = evaluate(node.secondValue);
          assign(node.left, first);
          assign(node.second, second);
          break;
        }
        case 'for': {
          const list = node.list ? getList(node.list) : null;
          const args = node.args.map(evaluate);
          const start = args.length > 1 ? args[0] : 0;
          const stop = list ? list.length : args.length > 1 ? args[1] : args[0];
          const step = args[2] ?? 1;
          if (!step || !args.every(Number.isSafeInteger))
            throw new Error('Для range нужны целые числа и ненулевой шаг.');
          for (let i = start; step > 0 ? i < stop : i > stop; i += step) {
            if (--remaining < 0) throw new Error('Превышен лимит итераций.');
            scopes[0].set(node.name, { value: list ? list[i] : i });
            const signal = run(node.body);
            if (signal?.kind === 'return') return signal;
            if (signal?.kind === 'break') break;
          }
          break;
        }
        case 'block': {
          scopes.push(new Map());
          let signal;
          for (const statement of node.statements) {
            signal = run(statement);
            if (signal) break;
          }
          scopes.pop();
          return signal;
        }
        case 'declare':
          for (const { name, value } of node.declarations)
            scopes.at(-1).set(name, { value: value ? evaluate(value) : 0 });
          break;
        case 'expression':
          evaluate(node.value);
          break;
        case 'if':
          return run(evaluate(node.condition) ? node.yes : node.no);
        case 'loop': {
          scopes.push(new Map());
          run(node.init);
          while (!node.condition || evaluate(node.condition)) {
            if (--remaining < 0) throw new Error('Цикл никогда не заканчивается');
            const signal = run(node.body);
            if (signal?.kind === 'return') {
              scopes.pop();
              return signal;
            }
            if (signal?.kind === 'break') break;
            if (node.update) evaluate(node.update);
          }
          scopes.pop();
          break;
        }
        case 'break':
        case 'continue':
          return node;
        case 'return':
          return { kind: 'return', value: node.value ? evaluate(node.value) : undefined };
      }
    }
    return run(program.body)?.value;
  }
  self.onmessage = ({ data }) => {
    try {
      python = data.language === 'Python';
      if (python) {
        precedence.delete('&&');
        precedence.delete('||');
        for (const [op, rank] of [
          ['or', 2],
          ...['==', '!=', '<', '>', '<=', '>='].map((op) => [op, 4]),
          ['|', 5],
          ['^', 6],
          ['&', 7],
          ['and', 3],
          ['//', 11],
          ['//=', 1],
          ['**', 12],
        ])
          precedence.set(op, rank);
      }
      const program = parse(data.source, data.functionName);
      const results = [];
      for (const test of data.tests) {
        currentLine = undefined;
        const trace = { steps: 0, log: [] };
        try {
          const result = execute(program, test, trace);
          results.push({ result, args: test.args, trace });
          if (test.target !== undefined && result !== test.target) break;
        } catch (error) {
          results.push({ error: describeError(error), trace });
          break;
        }
      }
      self.postMessage({ results });
    } catch (error) {
      self.postMessage({ error: describeError(error) });
    }
  };
}
