import { HttpError } from './httpError.js';
import { OTHER_TOWN_NAMES } from './otherTownNames.js';
import { own } from './own.js';
import { withoutMarks } from './withoutMarks.js';

const PLACES = 'https://geocoding-api.open-meteo.com/v1';

// The search finds a name in an Indian script only when it is asked in the right language.
const LANGUAGES = [
  [/\p{Script=Kannada}/u, ['kn']],
  [/\p{Script=Devanagari}/u, ['hi', 'mr']],
  [/\p{Script=Tamil}/u, ['ta']],
  [/\p{Script=Telugu}/u, ['te']],
  [/\p{Script=Malayalam}/u, ['ml']],
  [/\p{Script=Gujarati}/u, ['gu']],
  [/\p{Script=Gurmukhi}/u, ['pa']],
  [/\p{Script=Bengali}/u, ['bn', 'as']],
  [/\p{Script=Oriya}/u, ['or']]
];

export const keyOf = (name) => name.trim().toLowerCase();
const plain = (name) => withoutMarks(name.split(',')[0]).trim().toLowerCase();
const isTown = (place) => place.population >= 5000;

// What tells places of the same name apart, such as "Pavgada, Tumkūr, Karnataka". Nothing is said twice.
export function areaOf({ name, country_code: code, country, admin1, admin2, admin3 }) {
  const parts = (code === 'IN' ? [admin3, admin2, admin1] : [admin1, country]).filter(Boolean);
  const isNew = (part, at) => ![name, ...parts.slice(0, at)].some((other) => plain(other) === plain(part));
  return parts.filter(isNew).join(', ');
}
export const labelOf = (place) => [place.name, areaOf(place)].filter(Boolean).join(', ');

const isIn = (area) => ({ admin1, admin2, admin3 }) => [admin1, admin2, admin3].filter(Boolean)
  .some((part) => plain(part).startsWith(plain(area)) || plain(area).startsWith(plain(part)));

// The most likely place stays the first one, the others follow by state. Of two with the same label one is enough.
function sorted([first, ...others]) {
  const from = ({ country, admin1, admin2, admin3 }) => [country, admin1, admin2, admin3].join();
  const byLabel = new Map();
  for (const place of [first, ...others.sort((a, b) => from(a).localeCompare(from(b)))]) {
    if (!byLabel.has(labelOf(place))) byLabel.set(labelOf(place), place);
  }
  return [...byLabel.values()];
}

// Finds all places that a name can mean, the most likely one first. "ask" sends a question to Open-Meteo.
export function createPlaceFinder(ask) {
  async function search(query) {
    const { results = [] } = await ask(`${PLACES}/search`, query);
    return results.filter((place) => place.feature_code?.startsWith('PPL')); // no countries, rivers or airports
  }

  async function findInScript(name, languages) {
    const found = await Promise.all(languages.map((language) => search({ name, language, countryCode: 'IN' })));
    const ids = new Set(found.flat().map(({ id }) => id));
    return Promise.all([...ids].map((id) => ask(`${PLACES}/get`, { id, language: 'en' })));
  }

  // A town in India comes first, then a town elsewhere, then the villages in India. The search also gives places
  // that only begin like the name. They are for somebody who has not typed all of it.
  async function findInEnglish(names) {
    const find = (name, more) => search({ name, count: 100, language: 'en', ...more });
    const hasTheName = (place) => names.some((name) => plain(place.name) === plain(name));
    const beginsLikeIt = (place) => !hasTheName(place) && names.some((name) => plain(place.name).startsWith(plain(name)));

    const inIndia = (await Promise.all(names.map((name) => find(name, { countryCode: 'IN' })))).flat();
    const town = inIndia.find((place) => isTown(place) && !beginsLikeIt(place));
    const elsewhere = town ? [] : (await find(names[0])).filter((place) => isTown(place) && hasTheName(place));
    const found = [town, ...elsewhere, ...inIndia.filter(hasTheName)].filter(Boolean);
    return found.length ? found : inIndia.filter(isTown);
  }

  async function findAll(name) {
    const [town, ...area] = name.split(',');
    const otherName = own(OTHER_TOWN_NAMES, keyOf(town));
    const languages = LANGUAGES.find(([script]) => script.test(name))?.[1];
    const found = languages && !otherName
      ? await findInScript(name, languages)
      : await findInEnglish(otherName ? [[otherName, ...area].join(','), name] : [name]);
    if (!found.length && area.length) {
      const everywhere = await findAll(town); // the search knows "Mandya, Karnataka", but no districts
      const there = everywhere.filter(isIn(area[0]));
      return there.length ? there : everywhere;
    }
    if (!found.length) {
      const advice = languages ? 'Write the name in English letters, for example Mandya.' : 'Try another spelling or a larger town nearby.';
      throw new HttpError(404, `No town called "${name}" was found. ${advice}`);
    }
    return found;
  }

  const known = new Map(); // so that another choice from the list asks for nothing but its weather
  return async function findPlaces(name) {
    if (!known.has(name)) known.set(name, sorted(await findAll(name)));
    return known.get(name);
  };
}
