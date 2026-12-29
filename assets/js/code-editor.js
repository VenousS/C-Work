function enableTabIndentation(editor) {
  editor.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || event.shiftKey) return;
    event.preventDefault();
    editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
    editor.dispatchEvent(new Event('input'));
  });
}

function runCppTests(source, functionName, tests) {
  return runSolution('C++', source, functionName, tests);
}

async function runSolution(language, source, functionName, tests) {
  if (source.length > 16384) throw new Error('Сократи программу до 16 384 символов.');
  const script = new Blob(['(', solutionWorker.toString(), ')();'], { type: 'text/javascript' });
  const url = URL.createObjectURL(script);
  let worker, timer;
  try {
    worker = new Worker(url);
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Время выполнения истекло. Проверь циклы.')), 3000);
      worker.onerror = () => reject(new Error('Не удалось запустить проверку.'));
      worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data.results));
      worker.postMessage({ language, source, functionName, tests });
    });
  } finally {
    clearTimeout(timer);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}
