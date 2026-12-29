function setupLinePuzzle(prefix, puzzles, successMessage) {
  const pool = getElement(prefix + 'Pool');
  const answer = getElement(prefix + 'Ans');
  const feedback = getElement(prefix + 'Msg');
  let puzzleIndex = -1;

  function nextPuzzle() {
    puzzleIndex = (puzzleIndex + 1) % puzzles.length;
    const { lines } = puzzles[puzzleIndex];
    let order = lines.map((_, index) => index);
    do {
      order = shuffledCopy(order);
    } while (order.every((index, position) => index === position));
    pool.replaceChildren();
    answer.replaceChildren();
    feedback.textContent = '';
    feedback.className = 'res';
    for (const index of order) {
      const button = document.createElement('button');
      button.className = 'sec pz';
      button.textContent = lines[index];
      button.onclick = () => {
        const destination = button.parentElement === pool ? answer : pool;
        destination.appendChild(button);
      };
      pool.appendChild(button);
    }
  }

  function checkAnswer() {
    const puzzle = puzzles[puzzleIndex];
    feedback.className = 'res bad';
    if (pool.childElementCount) {
      feedback.textContent = 'Сначала поставь все строки.';
      return;
    }
    const correct = puzzle.lines.every((line, index) => line === answer.children[index].textContent);
    if (!correct) {
      feedback.textContent = 'Не получилось. Проверь порядок строк и отступы.';
      return;
    }
    feedback.className = 'res ok';
    feedback.textContent = successMessage + puzzle.output;
  }
  getElement(prefix + 'Chk').onclick = checkAnswer;
  getElement(prefix + 'Next').onclick = nextPuzzle;
  nextPuzzle();
}
