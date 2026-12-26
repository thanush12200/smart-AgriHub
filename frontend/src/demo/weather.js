import { HttpError } from './httpError.js';
import { own } from './own.js';
import { areaOf, createPlaceFinder, keyOf, labelOf } from './places.js';
import { WEATHER_CODES } from './weatherCodes.js';

// Free for sites without advertising or payment, with a link next to the data: https://open-meteo.com/en/terms
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const KEEP_FOR = 30 * 60 * 1000;
const PATIENCE = 20 * 1000;

function findAlerts(forecast) {
  return forecast.flatMap(({ date, minTemp, maxTemp, rainMm }) => [
    maxTemp >= 38 && { type: 'heat_wave', date, message: 'Heat wave likely. Increase irrigation frequency.' },
    minTemp <= 4 && { type: 'frost_warning', date, message: 'Frost risk. Use crop cover during night.' },
    rainMm >= 40 && { type: 'heavy_rain', date, message: 'Heavy rain expected. Improve field drainage.' }
  ].filter(Boolean));
}

// Keyboards for Indian scripts build the same letters in different ways, some with joiners that nobody sees.
const cleaned = (name) => name.normalize().replace(/[\u200c\u200d]/g, '').trim();

export function createWeather({ store, fetch, now, pause = 1000 }) {
  const onTheWay = new Map();

  async function ask(address, query, isSecondTry = false) {
    let answer;
    try {
      answer = await fetch(`${address}?${new URLSearchParams(query)}`, { signal: AbortSignal.timeout?.(PATIENCE) });
    } catch {
      throw new HttpError(503, 'No live weather: Open-Meteo could not be reached. Check your internet connection and try again.');
    }
    if (answer.status >= 500 && !isSecondTry) { // often it is only missing for a moment
      await new Promise((done) => setTimeout(done, pause));
      return ask(address, query, true);
    }
    if (!answer.ok) throw new HttpError(502, 'No live weather: Open-Meteo gives no answer at the moment. Try again later.');
    return answer.json();
  }

  const findPlaces = createPlaceFinder(ask);

  async function load(name, wanted) {
    const places = await findPlaces(name);
    const place = places.find(({ id }) => String(id) === wanted) ?? places[0];
    const { current, daily } = await ask(FORECAST, {
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,precipitation_sum',
      timezone: 'auto',
      forecast_days: 7
    });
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
      placeId: String(place.id),
      places: places.map((other) => ({ id: String(other.id), label: labelOf(other) })),
      current: {
        region: place.name,
        area: areaOf(place),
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

  // Several places can have the name. The one that the visitor has chosen is remembered on the device.
  return async function weatherFor(region, choice) {
    const name = cleaned(region ?? '');
    if (!name) throw new HttpError(400, 'Enter the name of a town.');
    const key = keyOf(name);
    const wanted = choice ?? own(store.read('places', {}), key);
    const kept = own(stillFresh(), key);
    if (kept && (!wanted || kept.placeId === wanted)) return kept;

    const question = JSON.stringify([key, wanted]);
    if (!onTheWay.has(question)) {
      const answer = load(name, wanted)
        .then((weather) => {
          store.write('weather', { ...stillFresh(), [key]: weather });
          if (wanted) store.write('places', { ...store.read('places', {}), [key]: weather.placeId });
          return weather;
        })
        .finally(() => onTheWay.delete(question));
      onTheWay.set(question, answer);
    }
    return onTheWay.get(question);
  };
}

export const weatherRoutes = ({ weatherFor }) => ({
  'GET /weather/current': ({ query }) => weatherFor(query.region, query.place)
});
