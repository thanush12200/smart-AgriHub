import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/demo/store.js';
import { storageWithMemory } from '../src/demo/storageWithMemory.js';
import { createWeather } from '../src/demo/weather.js';
import { fakeStorage } from './helpers.js';

const place = (name, admin1, country_code, population, more) => ({
  name, admin1, country_code, population, feature_code: 'PPL', country: { IN: 'India', FR: 'France', CA: 'Canada' }[country_code], ...more
});
const BENGALURU = place('Bengaluru', 'Karnataka', 'IN', 8495492, { latitude: 12.97, longitude: 77.59 });
const PARIS = place('Paris', 'Île-de-France', 'FR', 2138551);
const PARISAL = place('Parīsal', 'Rajasthan', 'IN');
const HIREHALLI = place('Hirehalli', 'Karnataka', 'IN');
const LITTLE_INDIA = place('Little India', 'Ontario', 'CA', 50000);
const INDIA = place('India', undefined, 'IN', 1352617328, { feature_code: 'PCLI' });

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

// Stands in for Open-Meteo: a table of places by the name that is asked for.
function start({ places = { Bengaluru: [BENGALURU] }, storage = fakeStorage(), fail } = {}) {
  const asked = [];
  const clock = { minutes: 0 };
  const fetch = async (address) => {
    const url = new URL(address);
    asked.push(url);
    if (fail) return fail();
    if (url.host === 'api.open-meteo.com') return Response.json(FORECAST);
    const found = (places[url.searchParams.get('name')] ?? [])
      .filter((place) => !url.searchParams.has('countryCode') || place.country_code === url.searchParams.get('countryCode'));
    return Response.json(found.length ? { results: found } : {});
  };
  const now = () => new Date(Date.UTC(2026, 11, 26, 9, clock.minutes));
  return { asked, clock, storage, weatherFor: createWeather({ store: createStore(storage), fetch, now }) };
}

test('the weather is what Open-Meteo answers for the place', async () => {
  const { asked, weatherFor } = start();
  const weather = await weatherFor('Bengaluru');
  assert.equal(weather.sample, false);
  assert.equal(weather.loadedAt, '2026-12-26T09:00:00.000Z');
  assert.deepEqual(weather.current, { region: 'Bengaluru, Karnataka', tempC: 29.4, humidity: 37, condition: 'Overcast', windKph: 9.3 });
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
  assert.equal((await weatherFor('Paris')).current.region, 'Paris, France');
  assert.equal((await weatherFor('Hirehalli')).current.region, 'Hirehalli, Karnataka');
  assert.equal((await weatherFor('Parisal, Rajasthan').catch((error) => error)).status, 404);
  assert.equal((await weatherFor('Parisal')).current.region, 'Parīsal, Rajasthan');
});

test('the old name of a town finds it too', async () => {
  assert.equal((await start().weatherFor('Bangalore')).current.region, 'Bengaluru, Karnataka');
});

test('a state or a country is not taken for a town', async () => {
  const { weatherFor } = start({ places: { Punjab: [LITTLE_INDIA], India: [INDIA] } });
  await assert.rejects(weatherFor('Punjab'), { status: 404 });
  await assert.rejects(weatherFor('India'), { status: 404 });
});

test('an unknown place is reported', async () => {
  await assert.rejects(start().weatherFor('Xyzzyq'), { status: 404, message: /No town called "Xyzzyq"/ });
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

test('a refusal of the weather service is reported', async () => {
  const { weatherFor } = start({ fail: () => Response.json({ error: true, reason: 'Too many' }, { status: 429 }) });
  await assert.rejects(weatherFor('Bengaluru'), { status: 502, message: /Open-Meteo/ });
});
