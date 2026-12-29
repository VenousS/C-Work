// Only this fixed function is serialized into the worker. Source text arrives via postMessage.
function cppWorker() {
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

  function parse(source, functionName) {
    const tokens =
      source.match(
        /\/\/[^\n]*|\/\*[\s\S]*?\*\/|[a-zA-Z_]\w*|\d+|::|\+\+|--|&&|\|\||<<|>>|[=!<>+*/%-]=|\S/g,
      ) ?? [];
    if (tokens.length > 4096) throw new Error('В программе слишком много команд.');
    const input = tokens.filter((token) => !token.startsWith('//') && !token.startsWith('/*'));
    let position = 0;
    const peek = () => input[position];
    function take(token) {
      if (peek() !== token) return false;
      position++;
      return true;
    }
    function expect(token) {
      if (!take(token))
        throw new Error('Ожидалось «' + token + '», получено «' + (peek() ?? 'конец программы') + '».');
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
      if (['!', '-', '+', '++', '--', '~'].includes(token)) {
        position++;
        return { kind: 'prefix', operator: token, operand: atom() };
      }
      if (/^\d+$/.test(token) || token === 'true' || token === 'false') {
        position++;
        const value = token === 'true' ? 1 : token === 'false' ? 0 : Number(token);
        if (!Number.isSafeInteger(value)) throw new Error('Слишком большое число.');
        return { kind: 'number', value };
      }
      if (take('std')) expect('::');
      const name = identifier();
      if (take('(')) {
        if (!['check', 'swap', 'min', 'max', 'abs'].includes(name))
          throw new Error('Функция ' + name + ' не поддерживается.');
        const args = [expression()];
        while (take(',')) args.push(expression());
        expect(')');
        if (args.length !== (['check', 'abs'].includes(name) ? 1 : 2))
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
    function expression(minRank = 1) {
      let left = atom();
      while (precedence.get(peek()) >= minRank) {
        const operator = input[position++];
        const rank = precedence.get(operator);
        const right = expression(rank === 1 ? rank : rank + 1);
        left = { kind: 'binary', operator, left, right };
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
    if ((operator === '/' || operator === '%') && right === 0) throw new Error('Деление на ноль.');
    switch (operator) {
      case '+':
        return left + right;
      case '-':
        return left - right;
      case '*':
        return left * right;
      case '/':
        return Math.trunc(left / right);
      case '%':
        return left % right;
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
    function reference(node) {
      if (node.kind !== 'variable') throw new Error('Ожидалась переменная.');
      const binding = scopes.findLast((scope) => scope.has(node.name))?.get(node.name);
      if (!binding) throw new Error('Неизвестная переменная: ' + node.name);
      if (node.index === undefined) {
        if (Array.isArray(binding.value)) throw new Error('Укажи индекс массива.');
        return binding;
      }
      const array = binding.value;
      const index = evaluate(node.index);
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
        case 'binary': {
          const { operator, left, right } = node;
          if (precedence.get(operator) === 1) {
            const destination = reference(left);
            const value = evaluate(right);
            destination.value = operator === '=' ? value : calculate(operator[0], destination.value, value);
            return destination.value;
          }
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
      switch (node.kind) {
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
      const program = parse(data.source, data.functionName);
      const results = [];
      for (const test of data.tests) {
        const trace = { steps: 0, log: [] };
        try {
          const result = execute(program, test, trace);
          results.push({ result, args: test.args, trace });
          if (test.target !== undefined && result !== test.target) break;
        } catch (error) {
          results.push({ error: error.message, trace });
          break;
        }
      }
      self.postMessage({ results });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}
