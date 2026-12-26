import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/demo/store.js';
import { storageWithMemory } from '../src/demo/storageWithMemory.js';
import { createWeather } from '../src/demo/weather.js';
import { fakeStorage } from './helpers.js';

// Places as Open-Meteo describes them.
const INDIA = { country_code: 'IN', country: 'India', feature_code: 'PPL' };
const KARNATAKA = { ...INDIA, admin1: 'Karnataka' };
const BENGALURU = {
  ...KARNATAKA, id: 1277333, name: 'Bengaluru', admin2: 'Bengaluru Urban', population: 8495492, latitude: 12.97, longitude: 77.59
};
const MANDYA = { ...KARNATAKA, id: 1263814, name: 'Mandya', admin2: 'Mandya', admin3: 'Mandya', population: 137358 };
const KOLAR = { ...KARNATAKA, id: 1266305, name: 'Kolār', admin2: 'Kolar district', admin3: 'Kolar', population: 138462 };
const HOSKOTE = { ...KARNATAKA, id: 1269936, name: 'Hoskote', admin2: 'Bengaluru Rural', admin3: 'Hosakote', population: 56980 };
const IN_PAVGADA = { ...KARNATAKA, id: 1269947, name: 'Hosakote', admin2: 'Tumkūr', admin3: 'Pavgada', population: 11692 };
const ALSO_IN_PAVGADA = { ...IN_PAVGADA, id: 10849291, population: undefined };
const IN_KORATAGERE = { ...KARNATAKA, id: 10851513, name: 'Hosakote', admin2: 'Tumkūr', admin3: 'Koratagere', latitude: 13.46 };
const IN_ANDHRA = { ...INDIA, id: 10884568, name: 'Hosakote', admin1: 'Andhra Pradesh' };
const PARISAL = { ...INDIA, id: 1, name: 'Parīsal', admin1: 'Rajasthan' };
const HIREHALLI = { ...KARNATAKA, id: 2, name: 'Hirehalli' };
const NANDI = { ...KARNATAKA, id: 5, name: 'Nandi' };
const NANDIGAMA = { ...INDIA, id: 6, name: 'Nandigāma', admin1: 'Andhra Pradesh', population: 37864 };
const VADODARA = { ...INDIA, id: 7, name: 'Vadodara', admin1: 'Gujarat', population: 1822221 };
const PARIS = { id: 2988507, name: 'Paris', admin1: 'Île-de-France', country_code: 'FR', country: 'France', feature_code: 'PPLC', population: 2138551 };
const LITTLE_INDIA = { id: 3, name: 'Little India', admin1: 'Ontario', country_code: 'CA', country: 'Canada', feature_code: 'PPL', population: 50000 };
const WHOLE_INDIA = { ...INDIA, id: 4, name: 'India', feature_code: 'PCLI', population: 1352617328 };

const FORECAST = {
  current: { temperature_2m: 29.4, relative_humidity_2m: 37, weather_code: 3, wind_speed_10m: 9.3 },
  daily: {
    time: ['2026-12-26', '2026-12-27', '2026-12-28'],
    weather_code: [0, 65, 45],
    temperature_2m_max: [38, 28.3, 20],
    temperature_2m_min: [18.1, 17.2, 4],
    relative_humidity_2m_mean: [64, 63, 80],
    precipitation_sum: [0, 40, 0.1]
  }
};

// Stands in for Open-Meteo: a table of places by the name that is asked for. A name in an Indian script
// is only found in its own language, and the answer is in it too.
function start({ places = { Bengaluru: [BENGALURU] }, storage = fakeStorage(), fail } = {}) {
  const asked = [];
  const clock = { minutes: 0 };
  const fetch = async (address) => {
    const url = new URL(address);
    asked.push(url);
    const failure = fail?.(asked.length);
    if (failure) return failure;
    if (url.host === 'api.open-meteo.com') return Response.json(FORECAST);
    const { id, name, language, countryCode } = Object.fromEntries(url.searchParams);
    if (url.pathname === '/v1/get') return Response.json([MANDYA, HOSKOTE].find((place) => place.id === Number(id)));
    const found = (new Map(Object.entries(places)).get(language === 'en' ? name : `${name} (${language})`) ?? [])
      .filter((place) => !countryCode || place.country_code === countryCode);
    return Response.json(found.length ? { results: found } : {});
  };
  const now = () => new Date(Date.UTC(2026, 11, 26, 9, clock.minutes));
  return { asked, clock, storage, weatherFor: createWeather({ store: createStore(storage), fetch, now, pause: 0 }) };
}

test('the weather is what Open-Meteo answers for the place', async () => {
  const { asked, weatherFor } = start();
  const weather = await weatherFor('Bengaluru');
  assert.equal(weather.sample, false);
  assert.equal(weather.loadedAt, '2026-12-26T09:00:00.000Z');
  assert.deepEqual(weather.current, {
    region: 'Bengaluru', area: 'Bengaluru Urban, Karnataka', tempC: 29.4, humidity: 37, condition: 'Overcast', windKph: 9.3
  });
  assert.deepEqual(weather.forecast[1], {
    date: '2026-12-27', minTemp: 17.2, maxTemp: 28.3, humidity: 63, rainMm: 40, description: 'Heavy rain'
  });
  assert.deepEqual(asked.map((url) => url.origin), ['https://geocoding-api.open-meteo.com', 'https://api.open-meteo.com']);
  assert.equal(asked[1].searchParams.get('latitude'), '12.97');
});

test('the warnings follow the rules of the full version', async () => {
  const { alerts } = await start().weatherFor('Bengaluru');
  assert.deepEqual(alerts.map(({ type, date }) => [type, date]), [
    ['heat_wave', '2026-12-26'], ['heavy_rain', '2026-12-27'], ['frost_warning', '2026-12-28']
  ]);
});

test('an answer is kept for 30 minutes, also after a reload', async () => {
  const first = start();
  await Promise.all([first.weatherFor('Bengaluru'), first.weatherFor(' bengaluru ')]);
  assert.equal(first.asked.length, 2, 'two parts of a page that ask at the same time share one answer');

  const later = start({ storage: first.storage });
  later.clock.minutes = 29;
  assert.equal((await later.weatherFor('Bengaluru')).loadedAt, '2026-12-26T09:00:00.000Z');
  assert.equal(later.asked.length, 0);
  later.clock.minutes = 30;
  assert.equal((await later.weatherFor('Bengaluru')).loadedAt, '2026-12-26T09:30:00.000Z');
  assert.equal(later.asked.length, 2);
});

test('answers that are too old do not stay in the browser', async () => {
  const { clock, storage, weatherFor } = start({ places: { Bengaluru: [BENGALURU], Paris: [PARIS] } });
  await weatherFor('Bengaluru');
  clock.minutes = 31;
  await weatherFor('Paris');
  assert.deepEqual(Object.keys(createStore(storage).read('weather', {})), ['paris']);
});

test('a town in India comes first, then a town elsewhere, then a village', async () => {
  const { weatherFor } = start({ places: { Paris: [PARIS, PARISAL], Hirehalli: [HIREHALLI], Parisal: [PARISAL] } });
  assert.equal((await weatherFor('Paris')).current.region, 'Paris');
  assert.equal((await weatherFor('Hirehalli')).current.region, 'Hirehalli');
  assert.equal((await weatherFor('Parisal')).current.region, 'Parīsal');
});

test('a town that only begins like the name comes last', async () => {
  const { weatherFor } = start({ places: { Nandi: [NANDI, NANDIGAMA], Nandiga: [NANDIGAMA], Baroda: [VADODARA] } });
  assert.deepEqual((await weatherFor('Nandi')).places.map(({ label }) => label), ['Nandi, Karnataka']);
  assert.equal((await weatherFor('Nandiga')).current.region, 'Nandigāma');
  assert.equal((await weatherFor('Baroda')).current.region, 'Vadodara', 'another name of a town');
});

test('the area tells places of the same name apart and says no name twice', async () => {
  const { weatherFor } = start({ places: { Hosakote: [IN_PAVGADA], Mandya: [MANDYA], Kolar: [KOLAR], Paris: [PARIS] } });
  const area = async (name) => (await weatherFor(name)).current.area;
  assert.equal(await area('Hosakote'), 'Pavgada, Tumkūr, Karnataka');
  assert.equal(await area('Mandya'), 'Karnataka');
  assert.equal(await area('Kolar'), 'Kolar district, Karnataka');
  assert.equal(await area('Paris'), 'Île-de-France, France');
});

const HOSAKOTES = { Hosakote: [IN_PAVGADA, ALSO_IN_PAVGADA, IN_KORATAGERE, IN_ANDHRA] };

test('all places with the name are listed, sorted by state, each area once', async () => {
  const { places, placeId } = await start({ places: HOSAKOTES }).weatherFor('Hosakote');
  assert.deepEqual(places, [
    { id: '1269947', label: 'Hosakote, Pavgada, Tumkūr, Karnataka' },
    { id: '10884568', label: 'Hosakote, Andhra Pradesh' },
    { id: '10851513', label: 'Hosakote, Koratagere, Tumkūr, Karnataka' }
  ]);
  assert.equal(placeId, '1269947');
  assert.equal((await start().weatherFor('Bengaluru')).places.length, 1);
});

test('the place that the visitor chooses counts from then on, also after a reload', async () => {
  const { asked, storage, weatherFor } = start({ places: HOSAKOTES });
  await weatherFor('Hosakote');
  const before = asked.length;
  const chosen = await weatherFor('Hosakote', '10851513');
  assert.equal(chosen.current.area, 'Koratagere, Tumkūr, Karnataka');
  assert.equal(asked.at(-1).searchParams.get('latitude'), '13.46');
  assert.equal(asked.length, before + 1, 'the places are known already');

  assert.deepEqual(await weatherFor(' hosakote '), chosen);
  assert.equal(asked.length, before + 1);

  const later = start({ places: HOSAKOTES, storage });
  later.clock.minutes = 31;
  assert.equal((await later.weatherFor('Hosakote')).placeId, '10851513');
});

test('the old name of a town finds it too, also with the state', async () => {
  const { weatherFor } = start({ places: { Bengaluru: [BENGALURU], 'Bengaluru, Karnataka': [BENGALURU] } });
  assert.equal((await weatherFor('Bangalore')).current.region, 'Bengaluru');
  assert.equal((await weatherFor('Bangalore, Karnataka')).current.region, 'Bengaluru');
});

test('a town that the search spells differently comes before the villages with the name', async () => {
  const { places } = await start({ places: { ...HOSAKOTES, Hoskote: [HOSKOTE] } }).weatherFor('Hosakote');
  assert.equal(places[0].label, 'Hoskote, Hosakote, Bengaluru Rural, Karnataka');
  assert.equal(places.length, 4);
});

test('a district behind the comma counts too, although the search only knows states', async () => {
  const { weatherFor } = start({ places: { ...HOSAKOTES, Hoskote: [HOSKOTE] } });
  const areas = async (name) => (await weatherFor(name)).places.map(({ label }) => label);
  assert.deepEqual(await areas('Hosakote, Tumkur district'), ['Hosakote, Pavgada, Tumkūr, Karnataka', 'Hosakote, Koratagere, Tumkūr, Karnataka']);
  assert.equal((await areas('Hosakote, Nowhere')).length, 4);
});

test('a name in Kannada is found and shown in English', async () => {
  const { asked, weatherFor } = start({ places: { 'ಮಂಡ್ಯ (kn)': [{ ...MANDYA, name: 'ಮಂಡ್ಯ', admin1: 'ಕರ್ನಾಟಕ' }] } });
  const { current } = await weatherFor('ಮಂಡ್ಯ');
  assert.equal(current.region, 'Mandya');
  assert.equal(current.area, 'Karnataka');
  assert.equal(asked.length, 3);
});

test('names in Hindi, Marathi, Tamil and Telugu are asked for in these languages', async () => {
  const languages = async (name) => {
    const { asked, weatherFor } = start();
    await weatherFor(name).catch(() => {});
    return asked.map((url) => url.searchParams.get('language'));
  };
  assert.deepEqual(await languages('नागपुर'), ['hi', 'mr']);
  assert.deepEqual(await languages('மதுரை'), ['ta']);
  assert.deepEqual(await languages('కర్నూలు'), ['te']);
});

test('the search does not know Kolar in Kannada, but this website does', async () => {
  assert.equal((await start({ places: { Kolar: [KOLAR] } }).weatherFor('ಕೋಲಾರ')).current.region, 'Kolār');
});

test('it does not matter how a keyboard builds the letters of a name', async () => {
  const { weatherFor } = start({ places: { Kolar: [KOLAR], 'ಮಂಡ್ಯ (kn)': [MANDYA] } });
  assert.equal((await weatherFor('ಕೋಲಾರ'.normalize('NFD'))).current.region, 'Kolār');
  assert.equal((await weatherFor('ಮಂಡ್\u200dಯ\u200c')).current.region, 'Mandya', 'joiners cannot be seen');
});

test('a state or a country is not taken for a town', async () => {
  const { weatherFor } = start({ places: { Punjab: [LITTLE_INDIA], India: [WHOLE_INDIA] } });
  await assert.rejects(weatherFor('Punjab'), { status: 404 });
  await assert.rejects(weatherFor('India'), { status: 404 });
});

test('an unknown place is reported', async () => {
  await assert.rejects(start().weatherFor('Xyzzyq'), { status: 404, message: 'No town called "Xyzzyq" was found. Try another spelling or a larger town nearby.' });
  await assert.rejects(start().weatherFor('ಮದ್ದೂರು'), {
    status: 404, message: 'No town called "ಮದ್ದೂರು" was found. Write the name in English letters, for example Mandya.'
  });
  await assert.rejects(start().weatherFor('constructor'), { status: 404 });
  await assert.rejects(start().weatherFor(' '), { status: 400 });
});

test('a full browser still shows the weather', async () => {
  const { asked, weatherFor } = start({ storage: storageWithMemory(fakeStorage({}, 10)) });
  await weatherFor('Bengaluru');
  assert.equal((await weatherFor('Bengaluru')).current.tempC, 29.4);
  assert.equal(asked.length, 2, 'the second question needs no request');
});

test('without internet there is a plain message and no weather', async () => {
  const { asked, weatherFor } = start({ fail: () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(weatherFor('Bengaluru'), { status: 503, message: /internet connection/ });
  await assert.rejects(weatherFor('Bengaluru'), { status: 503 });
  assert.equal(asked.length, 2, 'the next try asks again');
});

test('a weather service that is not there for a moment is asked a second time', async () => {
  const { asked, weatherFor } = start({ fail: (question) => question === 2 && new Response('', { status: 503 }) });
  assert.equal((await weatherFor('Bengaluru')).current.tempC, 29.4);
  assert.equal(asked.length, 3);
  assert.equal(asked[2].href, asked[1].href);
});

test('a weather service that is not there for longer is reported', async () => {
  const { asked, weatherFor } = start({ fail: () => new Response('', { status: 503 }) });
  await assert.rejects(weatherFor('Bengaluru'), { status: 502, message: /Open-Meteo gives no answer/ });
  assert.equal(asked.length, 2, 'nobody waits for more than a second try');
});

test('a refusal of the weather service is reported and not asked again', async () => {
  const { asked, weatherFor } = start({ fail: () => Response.json({ error: true, reason: 'Too many' }, { status: 429 }) });
  await assert.rejects(weatherFor('Bengaluru'), { status: 502, message: /Open-Meteo/ });
  assert.equal(asked.length, 1);
});
