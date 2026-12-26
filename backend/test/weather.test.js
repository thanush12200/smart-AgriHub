const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const { getWeatherBundle } = require('../src/services/weatherService');

const withEnv = async (values, run) => {
  const before = { key: process.env.WEATHER_API_KEY, base: process.env.WEATHER_API_BASE };
  const get = axios.get;
  const set = (name, value) => (value === undefined ? delete process.env[name] : (process.env[name] = value));
  set('WEATHER_API_KEY', values.key);
  set('WEATHER_API_BASE', values.base);
  axios.get = values.get || get;
  try {
    return await run();
  } finally {
    axios.get = get;
    set('WEATHER_API_KEY', before.key);
    set('WEATHER_API_BASE', before.base);
  }
};

test('without a weather key the answer says that it is sample data', async () => {
  const bundle = await withEnv({}, () => getWeatherBundle('Hosapete'));
  assert.equal(bundle.sample, true);
  assert.equal(bundle.current.region, 'Hosapete');
});

test('when the weather service fails the answer says that it is sample data', async () => {
  const get = async () => {
    throw new Error('no answer');
  };
  const bundle = await withEnv({ key: 'k', base: 'https://api.example.org', get }, () => getWeatherBundle('Hosapete'));
  assert.equal(bundle.sample, true);
});

test('live weather is not marked as sample data', async () => {
  const get = async (url) =>
    url.includes('/forecast')
      ? { data: { list: [] } }
      : { data: { name: 'Hosapete', main: { temp: 300.15, humidity: 40 }, weather: [{ description: 'haze' }], wind: { speed: 2 } } };
  const bundle = await withEnv({ key: 'k', base: 'https://api.example.org', get }, () => getWeatherBundle('Hosapete'));
  assert.equal(bundle.sample, false);
  assert.equal(bundle.current.tempC, 27);
});
