const routes = new Map();
for (const { url } of lessons) {
  const [folder, slug] = url.slice(0, -5).split('/');
  routes.set(folder, folder + '/index.html');
  routes.set(folder + '/' + slug, url);
  if (!routes.has(slug)) routes.set(slug, url);
}

function redirectLegacyLink() {
  const url = routes.get(location.hash.replace(/^#\/?/, ''));
  if (url) location.replace(url);
}
window.addEventListener('hashchange', redirectLegacyLink);
redirectLegacyLink();
