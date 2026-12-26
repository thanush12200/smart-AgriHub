import { schemes } from './data/schemes.js';
import { paged } from './paged.js';

const categories = [...new Set(schemes.map((scheme) => scheme.category))].sort();
const isSet = (value) => value && !['all', 'all india'].includes(value.toLowerCase());

export const schemeRoutes = () => ({
  'GET /schemes': ({ query }) => {
    const words = (query.search ?? '').trim().toLowerCase();
    const state = query.state?.trim().toLowerCase();
    const found = schemes
      .filter((scheme) => !isSet(query.category) || scheme.category === query.category)
      .filter((scheme) => !isSet(query.mode) || scheme.applicationMode === query.mode)
      .filter(({ states }) => !isSet(state) || states.some((name) => name === 'All India' || name.toLowerCase() === state))
      .filter(({ title, summary, ministry, tags }) =>
        [title, summary, ministry, ...tags].some((text) => text.toLowerCase().includes(words)))
      .sort((a, b) => (a.title < b.title ? -1 : 1));
    const { items, meta } = paged(found, query, 20);
    return { schemes: items, meta, categories };
  }
});
