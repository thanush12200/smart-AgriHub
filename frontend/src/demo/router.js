import { HttpError } from './httpError.js';

// Routes look like { 'PATCH /journal/:id': ({ params, query, body }) => answer }.
export function createRouter(routes) {
  const table = Object.entries(routes).map(([route, handler]) => {
    const [method, path] = route.split(' ');
    return { method, pattern: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`), handler };
  });

  return async ({ method, path, query = {}, body = {} }) => {
    for (const route of table) {
      const match = route.method === method && route.pattern.exec(path);
      if (match) {
        const names = Object.entries(match.groups ?? {});
        const params = Object.fromEntries(names.map(([name, value]) => [name, decodeURIComponent(value)]));
        return route.handler({ params, query, body });
      }
    }
    throw new HttpError(404, 'This part needs the full version with its server.');
  };
}
