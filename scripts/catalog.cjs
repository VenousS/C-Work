const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const courses = { cpp: 'C++', python: 'Python' };
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
function write(file, content) {
  const target = path.join(root, file);
  if (!fs.existsSync(target) || read(file) !== content) fs.writeFileSync(target, content);
}
function replaceSection(file, pattern, render) {
  const source = read(file);
  if (!pattern.test(source)) throw new Error('Не найдена область каталога в ' + file);
  write(file, source.replace(pattern, render));
}

function versionAssets(pages) {
  const hashes = new Map();
  for (const file of pages) {
    const html = read(file).replace(
      /(src|href)="((?:\.\.\/)?(?:assets\/)?[\w/.-]+\.(?:css|js))(?:\?v=[\da-f]+)?"/g,
      (_, attr, url) => {
        const source = path.normalize(path.join(path.dirname(file), url));
        if (!hashes.has(source))
          hashes.set(
            source,
            require('node:crypto')
              .createHash('sha256')
              .update(read(source).replace(/\r/g, ''))
              .digest('hex')
              .slice(0, 12),
          );
        return attr + '="' + url + '?v=' + hashes.get(source) + '"';
      },
    );
    write(file, html);
  }
}
function generate() {
  const lessons = [];
  for (const [folder, language] of Object.entries(courses)) {
    const pages = fs
      .readdirSync(path.join(root, folder))
      .filter((file) => file.endsWith('.html') && file !== 'index.html')
      .map((file) => {
        const html = read(folder + '/' + file);
        const title = html.match(/<h1[^>]*>([^<]+)<\/h1>/i)?.[1];
        if (!title) throw new Error('Нет заголовка h1 в ' + file);
        const meta = (key) => html.match(new RegExp('<meta name="' + key + '" content="([^"]*)"'))?.[1];
        return {
          file,
          block: meta('lesson-block') || 'Алгоритмы',
          title: meta('lesson-title') || title,
          description: meta('description') || '',
          tags: meta('keywords') || '',
          order: Number(meta('lesson-order') || Infinity),
        };
      })
      .sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));
    const cards = pages
      .map(({ file, title, description, tags, block }, i) => {
        const url = folder + '/' + file;
        lessons.push({ language, title, block, number: i + 1, url: folder + '/' + encodeURIComponent(file) });
        const next = pages[i + 1];
        write(
          url,
          read(url).replace(
            /<(?:a class="nav-link" href="[^"]+"|button disabled)>Следующий урок[^<]*<\/(?:a|button)>/,
            () =>
              next
                ? '<a class="nav-link" href="' +
                  encodeURIComponent(next.file) +
                  '">Следующий урок: ' +
                  next.title +
                  '</a>'
                : '<button disabled>Следующий урок (скоро)</button>',
          ),
        );
        return `      <a class="tile lesson ${folder}" href="${encodeURIComponent(file)}">
        <div class="num">${String(i + 1).padStart(2, '0')}</div>
        <div>
          <div class="nm">${title}</div>
          <p>${description}</p>
          <div class="ft">${tags}</div>
        </div>
      </a>`;
      })
      .join('\n');
    const index = folder + '/index.html';
    replaceSection(
      index,
      /<!-- lessons:start -->[\s\S]*?<!-- lessons:end -->/,
      () => '<!-- lessons:start -->\n' + cards + '\n      <!-- lessons:end -->',
    );
  }
  write('assets/js/lessons.js', 'const lessons = ' + JSON.stringify(lessons, null, 2) + ';\n');
  versionAssets([
    'index.html',
    'lessons.html',
    ...Object.keys(courses).map((dir) => dir + '/index.html'),
    ...lessons.map((lesson) => decodeURIComponent(lesson.url)),
  ]);
}
generate();
if (process.argv.includes('--watch')) {
  let timer;
  for (const folder of Object.keys(courses))
    fs.watch(path.join(root, folder), (_, file) => {
      if (!file?.endsWith('.html') || file === 'index.html') return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          generate();
        } catch (error) {
          console.error(error.message);
        }
      }, 200);
    });
}
