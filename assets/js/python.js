let pythonReady;
let registerPython;
function loadPython() {
  if (pythonReady) return pythonReady;
  pythonReady = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('assets/vendor/python/runtime.js', siteRoot);
    script.onerror = () => {
      pythonReady = null;
      reject(new Error('Не удалось загрузить Python.'));
    };
    registerPython = async (binary, stdlib, source) => {
      async function decompress(text) {
        const bytes = Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));
        return new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer();
      }
      try {
        const [module, library] = await Promise.all([
          decompress(binary).then((bytes) => WebAssembly.compile(bytes)),
          decompress(stdlib),
        ]);
        resolve({ module, library: new Uint8Array(library), source });
      } catch (error) {
        reject(error);
      }
    };
    document.head.append(script);
  });
  return pythonReady;
}
async function runPython(code, input = '') {
  if (code.length > 65536 || input.length > 8192) throw new Error('Слишком длинная программа или ввод.');
  const { module, library, source } = await loadPython();
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  let worker, timer;
  try {
    worker = new Worker(url);
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Прошло 3 секунды. Проверь условие остановки.')), 3000);
      worker.onerror = () => reject(new Error('Не удалось запустить Python.'));
      worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data.output));
      worker.postMessage({ module, library, code, input });
    });
  } finally {
    clearTimeout(timer);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}
async function checkPython(source, tests, setupAfter = false) {
  if (source.length > 16384) throw new Error('Сократи программу до 16 384 символов.');
  const code = `import io, contextlib, json, traceback
source = compile(${JSON.stringify(source)}, "solution.py", "exec")
checks = json.loads(${JSON.stringify(JSON.stringify(tests))})
results = []
after = ${setupAfter ? 'True' : 'False'}
for setup, expression, expected in checks:
    env = {"__name__":"__main__"}
    capture = io.StringIO()
    try:
        with contextlib.redirect_stdout(capture):
            if not after:
                exec(setup,env)
            exec(source,env)
            if after:
                exec(setup,env)
            value = capture.getvalue().rstrip("\\n") if expression == "OUTPUT" else eval(expression,env)
        if expected.startswith("!"):
            ok = False
        else:
            target = eval(expected, {})
            ok = type(target) is type(value) and target == value
        results.append({"ok":ok, "actual": repr(value)[:500]})
    except Exception as error:
        lines = [f.lineno for f in traceback.extract_tb(error.__traceback__) if f.filename == "solution.py"]
        detail = ("Строка " + str(lines[-1]) + ". " if lines else "") + type(error).__name__ + ": " + str(error)
        results.append({"ok":expected=="!"+type(error).__name__,"actual":detail[:500]})
print(json.dumps(results, ensure_ascii=False))`;
  const output = await runPython(code);
  if (!output) throw new Error('Программа завершилась без результата.');
  return JSON.parse(output);
}

async function checkPythonTask(source, tests) {
  const checks = tests.map(({ args, expected }) => ['', formatCall(args), String(expected)]);
  const results = await checkPython(source, checks);
  return results.map(({ ok, actual }, index) => ({ result: ok ? tests[index].expected : actual }));
}
