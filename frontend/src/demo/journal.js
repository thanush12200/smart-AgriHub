import { HttpError } from './httpError.js';
import { newId } from './newId.js';

const FIELDS = ['title', 'date', 'activityType', 'cropName', 'notes'];

const checked = (entry) => {
  if (!entry.title?.trim()) throw new HttpError(400, 'Title is required');
  return entry;
};
const onlyFields = (body) => Object.fromEntries(FIELDS.filter((name) => name in body).map((name) => [name, body[name]]));
const latestFirst = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export const journalRoutes = ({ store, now }) => {
  const all = () => store.read('journal', []);
  const find = (id) => {
    const entry = all().find(({ _id }) => _id === id);
    if (!entry) throw new HttpError(404, 'Journal entry not found');
    return entry;
  };

  return {
    'GET /journal': ({ query: { type = 'all', search = '' } }) => {
      const words = search.trim().toLowerCase();
      const entries = all()
        .filter((entry) => type === 'all' || entry.activityType === type)
        .filter(({ title, notes, cropName }) => [title, notes, cropName].some((text) => text?.toLowerCase().includes(words)))
        .sort(latestFirst);
      return { entries };
    },

    'POST /journal': ({ body }) => {
      const entry = checked({ _id: newId(), createdAt: now().toISOString(), ...onlyFields(body) });
      store.write('journal', [...all(), entry]);
      return { entry };
    },

    'PATCH /journal/:id': ({ params, body }) => {
      const entry = checked({ ...find(params.id), ...onlyFields(body) });
      store.write('journal', all().map((other) => (other._id === entry._id ? entry : other)));
      return { entry };
    },

    'DELETE /journal/:id': ({ params }) => {
      const { _id } = find(params.id);
      store.write('journal', all().filter((entry) => entry._id !== _id));
      return { message: 'Entry deleted successfully' };
    }
  };
};
