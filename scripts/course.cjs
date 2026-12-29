const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r/g, '');
const blocks = [
  'Старт и базовый синтаксис',
  'Структуры данных',
  'Функции',
  'Объектно-ориентированное программирование',
];
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const paragraphs = (text) =>
  text
    .split('\n')
    .map((line) =>
      line.length < 68 && !line.endsWith('.')
        ? '<h2>' + escape(line) + '</h2>'
        : '<p>' + escape(line) + '</p>',
    )
    .join('\n');

const fixes = new Map();
for (const section of read('course/debug.md').split(/^## /m).slice(1)) {
  const [intro, source, cases] = section.trim().split('\n@@\n');
  const [heading, problem, hint] = intro.split('\n');
  const [slug, title] = heading.split('|');
  const tests = cases.split('\n').map((line) => line.split('|'));
  fixes.set(slug, { title, problem, hint, source, tests });
}
const guides = new Map();
for (const section of read('course/walkthroughs.md').split(/^## /m).slice(1)) {
  const [intro, body] = section.trim().split('\n::\n');
  const [heading, ...lines] = intro.split('\n');
  const [slug, title] = heading.split('|');
  const [frames, quiz] = body.split('\n?');
  const [question, ...answers] = quiz.split('|');
  const explain = answers.splice(3).join('|');
  const steps = frames.split('\n').map((frame) => {
    const [line, state, ...comment] = frame.split('|');
    if (!lines[Number(line) - 1] || !state || !comment.length) throw Error(frame);
    return { line: Number(line), state, comment: comment.join('|') };
  });
  guides.set(slug, { title, code: lines.join('\n'), steps, question, answers, explain });
}
let number = 0;
for (const file of fs
  .readdirSync('course')
  .filter((f) => f.endsWith('.txt'))
  .sort()) {
  const block = blocks[Number(file.slice(0, 2)) - 1];
  for (const section of read('course/' + file)
    .split(/^## /m)
    .slice(1)) {
    number++;
    const [header, example, explanation, exercise, cases] = section
      .trim()
      .split(/^@@.*\n/m)
      .map((part) => part.trim());
    const input = section.match(/^@@(.*)$/m)[1];
    const [heading, ...theory] = header.split('\n');
    const [slug, title] = heading.split('|');
    const [assignment, ...starter] = exercise.split('\n');
    const [task, description] = assignment.split('|');
    const tests = cases.split('\n').map((line) => line.split('|'));
    const target = 'python/' + slug + '.html';
    const guide = guides.get(slug);
    const fix = fixes.get(slug);
    const extra = 'course/' + slug + '.html';
    const activities = fs.existsSync(extra) ? read(extra) : '';
    const styles = ['platform', 'base', 'editor', 'lab', 'arena'];
    const scripts = [
      'lessons',
      'tasks',
      'interpreter',
      'code-editor',
      'python',
      'practice',
      'platform',
      'utils',
      'missions',
      'lab',
      'walkthrough',
      'arena-games',
      'arena-worlds',
      'arena-art',
      'arena',
    ];
    const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src blob:; base-uri 'none'; form-action 'none'" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="lesson-order" content="${number}" />
<meta name="lesson-block" content="${block}" />
<meta name="description" content="${escape(theory[1].split('. ')[0])}." />
<title>${title} · Python</title>
${styles.map((name) => '<link rel="stylesheet" href="../assets/css/' + name + '.css" />').join('\n')}
${scripts.map((name) => '<script defer src="../assets/js/' + name + '.js"></script>').join('\n')}
${slug === 'functions' ? '<link rel="stylesheet" href="functions.css" />' : ''}
${activities ? (slug === 'lists' ? '' : '<script defer src="line-puzzle.js"></script>') + '<script defer src="' + slug + '.js"></script>' : ''}
</head>
<body>
<main class="reader">
<h1>${title}</h1>
<div class="jump"><a href="#arena">Python-игра</a><a href="#walk">По шагам</a><a href="#experiment">Редактор</a><a href="#mission">Игра</a><a href="#debug">Отладка</a><a href="#assignment">Задача</a></div>
<section id="arena" class="lab" data-game="${slug}"></section>
<section class="theory">
${paragraphs(theory.slice(0, 2).join('\n'))}
</section>
<section class="walk" id="walk">
<div class="eyebrow">Разбор по шагам</div>
<h2>${escape(guide.title)}</h2>
<template>${escape(JSON.stringify(guide))}</template>
</section>
<section class="theory">
${paragraphs(theory.slice(2).join('\n'))}
</section>
<section class="lab" id="experiment">
<div class="eyebrow">Эксперимент · Python 3.12</div>
<h2>Запусти и измени</h2>
<textarea spellcheck="false" aria-label="Пример кода" maxlength="16384">${escape(example)}</textarea>
<label>Стандартный ввод<input type="text" maxlength="1024" placeholder="Для input()" value="${input}" /></label>
<p>${escape(explanation)}</p>
</section>
<section class="quiz" id="quiz"><div class="eyebrow">Проверь себя</div></section>
<section class="mission" id="mission"></section>
<section class="lab" id="debug" data-setup="${number >= 15 ? 'after' : 'before'}">
<div class="eyebrow">Найди ошибку</div>
<h2>${escape(fix.title)}</h2>
<p>${escape(fix.problem)}</p>
<textarea spellcheck="false" aria-label="Исправь программу" maxlength="16384">${escape(fix.source)}</textarea>
<template>${escape(JSON.stringify(fix.tests))}</template>
<details><summary>Подсказка</summary><p>${escape(fix.hint)}</p></details>
</section>
<section class="lab" id="assignment" data-setup="${number >= 15 ? 'after' : 'before'}">
<div class="eyebrow">Самостоятельная работа</div>
<h2>${escape(task)}</h2>
<p>${escape(description)}</p>
<pre>${escape(
      tests
        .slice(0, 2)
        .map(
          ([setup, expression, expected]) =>
            [setup, expression === 'OUTPUT' ? 'Вывод' : expression].filter(Boolean).join(' → ') +
            ' → ' +
            expected,
        )
        .join('\n'),
    )}</pre>
<textarea spellcheck="false" aria-label="Решение" maxlength="16384">${escape(starter.join('\n'))}</textarea>
<template>${escape(JSON.stringify(tests))}</template>
</section>
${activities ? '<details class="additional"><summary>Дополнительные игры и разборы</summary>' + activities + '</details>' : ''}
<div class="card lesson-end">
<a class="nav-link" href="index.html">К урокам Python</a>
<button disabled>Следующий урок (скоро)</button>
</div>
</main>
</body>
</html>
`;
    fs.writeFileSync(target, html);
  }
}
require('./catalog.cjs');
