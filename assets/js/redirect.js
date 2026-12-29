const routes = {
  cpp: 'cpp/index.html',
  python: 'python/index.html',
  'python/loops': 'python/loops.html',
  loops: 'python/loops.html',
  'python/lists': 'python/lists.html',
  lists: 'python/lists.html',
  'python/functions': 'python/functions.html',
  functions: 'python/functions.html',
  'cpp/sorting': 'cpp/sorting.html',
  sorting: 'cpp/sorting.html',
  'cpp/bigo': 'cpp/bigo.html',
  bigo: 'cpp/bigo.html',
};
function redirectLegacyLink() {
  const route = location.hash.replace(/^#\/?/, '');
  if (Object.hasOwn(routes, route)) location.replace(routes[route]);
}
window.addEventListener('hashchange', redirectLegacyLink);
redirectLegacyLink();
