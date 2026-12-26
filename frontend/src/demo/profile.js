import { HttpError } from './httpError.js';

const GUEST = { id: 'guest', name: 'Guest', role: 'farmer', region: 'Bengaluru', language: 'en' };

export function currentUser(store) {
  const user = store.read('profile', null);
  if (!user) throw new HttpError(401, 'Open the demo first.');
  return user;
}

export const profileRoutes = ({ store }) => ({
  'POST /auth/login': () => {
    const user = store.read('profile', GUEST);
    store.write('profile', user);
    return { token: 'guest', user };
  },

  'GET /auth/me': () => ({ user: currentUser(store) }),

  'PATCH /auth/profile': ({ body }) => {
    const name = body.name?.trim();
    const region = body.region?.trim();
    if (!name || !region) throw new HttpError(400, 'Enter a name and a town.');
    const user = { ...currentUser(store), name, region };
    store.write('profile', user);
    return { user };
  }
});
