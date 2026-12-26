import { HttpError } from './httpError.js';
import { OLD_TOWN_NAMES } from './oldTownNames.js';
import { WEATHER_CODES } from './weatherCodes.js';

// Free for sites without advertising or payment, with a link next to the data: https://open-meteo.com/en/terms
const PLACES = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const KEEP_FOR = 30 * 60 * 1000;
const PATIENCE = 20 * 1000;

const keyOf = (name) => name.trim().toLowerCase();
const plain = (name) => name.split(',')[0].trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const isTown = (place) => place.population >= 5000;

function findAlerts(forecast) {
  return forecast.flatMap(({ date, minTemp, maxTemp, rainMm }) => [
    maxTemp >= 38 && { type: 'heat_wave', date, message: 'Heat wave likely. Increase irrigation frequency.' },
    minTemp <= 4 && { type: 'frost_warning', date, message: 'Frost risk. Use crop cover during night.' },
    rainMm >= 40 && { type: 'heavy_rain', date, message: 'Heavy rain expected. Improve field drainage.' }
  ].filter(Boolean));
}

export function createWeather({ store, fetch, now }) {
  const onTheWay = new Map();

  async function ask(address, query) {
    let answer;
    try {
      answer = await fetch(`${address}?${new URLSearchParams(query)}`, { signal: AbortSignal.timeout?.(PATIENCE) });
    } catch {
      throw new HttpError(503, 'No live weather: Open-Meteo could not be reached. Check your internet connection and try again.');
    }
    if (!answer.ok) throw new HttpError(502, 'No live weather: Open-Meteo gives no answer at the moment. Try again later.');
    return answer.json();
  }

  async function findPlace(name) {
    const search = async (more) => {
      const { results = [] } = await ask(PLACES, { name, count: 10, language: 'en', ...more });
      return results.filter((place) => place.feature_code?.startsWith('PPL')); // no countries, rivers or airports
    };
    const hasThisName = (place) => plain(place.name) === plain(name);

    const inIndia = await search({ countryCode: 'IN' });
    const place = inIndia.find(isTown)
      ?? (await search()).filter(hasThisName).find(isTown)
      ?? inIndia.find(hasThisName);
    if (!place) throw new HttpError(404, `No town called "${name}" was found. Try a larger town nearby.`);
    return place;
  }

  async function load(name) {
    const place = await findPlace(OLD_TOWN_NAMES[keyOf(name)] ?? name);
    const { current, daily } = await ask(FORECAST, {
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum',
      timezone: 'auto',
      forecast_days: 7
    });
    const area = place.country_code === 'IN' ? place.admin1 : place.country;
    const forecast = daily.time.map((date, day) => ({
      date,
      minTemp: daily.temperature_2m_min[day],
      maxTemp: daily.temperature_2m_max[day],
      humidity: daily.relative_humidity_2m_mean[day],
      rainMm: daily.precipitation_sum[day],
      description: WEATHER_CODES[daily.weather_code[day]] ?? ''
    }));
    return {
      sample: false,
      loadedAt: now().toISOString(),
      current: {
        region: area && area !== place.name ? `${place.name}, ${area}` : place.name,
        tempC: current.temperature_2m,
        humidity: current.relative_humidity_2m,
        condition: WEATHER_CODES[current.weather_code] ?? '',
        windKph: current.wind_speed_10m
      },
      forecast,
      alerts: findAlerts(forecast)
    };
  }

  const stillFresh = () => Object.fromEntries(
    Object.entries(store.read('weather', {})).filter(([, weather]) => now() - new Date(weather.loadedAt) < KEEP_FOR)
  );

  return async function weatherFor(region) {
    const name = region?.trim();
    if (!name) throw new HttpError(400, 'Enter the name of a town.');
    const key = keyOf(name);
    const kept = stillFresh()[key];
    if (kept) return kept;

    if (!onTheWay.has(key)) {
      const answer = load(name)
        .then((weather) => {
          store.writeIfRoom('weather', { ...stillFresh(), [key]: weather });
          return weather;
        })
        .finally(() => onTheWay.delete(key));
      onTheWay.set(key, answer);
    }
    return onTheWay.get(key);
  };
}

export const weatherRoutes = ({ weatherFor }) => ({
  'GET /weather/current': ({ query }) => weatherFor(query.region)
});
