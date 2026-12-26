import { Link } from 'react-router-dom';
import { shortDate } from '../utils/dates';
import WeatherCredit from './WeatherCredit';

const conditionEmoji = (condition) => {
  const c = (condition || '').toLowerCase();
  if (c.includes('partly')) return '⛅';
  if (c.includes('clear') || c.includes('sun')) return '☀️';
  if (c.includes('cloud') || c.includes('overcast')) return '☁️';
  if (c.includes('thunder') || c.includes('storm')) return '⛈️';
  if (c.includes('rain') || c.includes('drizzle')) return '🌧️';
  if (c.includes('snow')) return '❄️';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return '🌫️';
  return '🌤️';
};

const WeatherWidget = ({ weather }) => {
  if (!weather) return null;

  const emoji = conditionEmoji(weather.current?.condition);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-surface-200 p-5 md:p-6">
        <div>
          <p className="section-label">{weather.sample ? 'Sample weather, not live' : 'Current Weather'}</p>
          <h2 className="section-title mt-1">{weather.current?.region}</h2>
          {weather.current?.area && <p className="text-sm text-slate-500">{weather.current.area}</p>}
          {weather.places?.length > 1 && (
            <Link className="text-sm font-semibold underline" to="/weather-prediction">Another place with this name?</Link>
          )}
        </div>
        <div className="rounded-[28px] border border-white/70 bg-white/70 px-5 py-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-baseline gap-3">
            <span className="text-4xl">{emoji}</span>
            <span className="font-display text-5xl font-extrabold text-slate-900">{weather.current?.tempC}°</span>
            <span className="text-sm text-slate-400">C</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-surface-200 border-b border-surface-200">
        <div className="px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Humidity</p>
          <p className="mt-1.5 text-lg font-semibold text-slate-800">{weather.current?.humidity}%</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Condition</p>
          <p className="mt-1.5 text-lg font-semibold capitalize text-slate-800">{weather.current?.condition}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Wind</p>
          <p className="mt-1.5 text-lg font-semibold text-slate-800">{weather.current?.windKph} km/h</p>
        </div>
      </div>

      <div className="overflow-auto">
        <table className="min-w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-surface-200 bg-surface-50 text-[11px] uppercase tracking-[0.14em] text-slate-400">
              <th className="px-2 py-3 first:pl-5 sm:px-5 font-medium">Date</th>
              <th className="px-2 py-3 first:pl-5 sm:px-5 font-medium">Min</th>
              <th className="px-2 py-3 first:pl-5 sm:px-5 font-medium">Max</th>
              <th className="px-2 py-3 first:pl-5 sm:px-5 font-medium">Rain</th>
              <th className="px-2 py-3 first:pl-5 sm:px-5 font-medium">Condition</th>
            </tr>
          </thead>
          <tbody>
            {weather.forecast?.length ? (
              weather.forecast.map((day, idx) => (
                <tr
                  key={day.date}
                  className={`border-b border-surface-100 text-slate-700 ${idx % 2 === 0 ? 'bg-white' : 'bg-surface-50'}`}
                >
                  <td className="whitespace-nowrap px-2 py-3 first:pl-5 sm:px-5 font-medium">{shortDate(day.date)}</td>
                  <td className="whitespace-nowrap px-2 py-3 first:pl-5 sm:px-5">{day.minTemp}°</td>
                  <td className="whitespace-nowrap px-2 py-3 first:pl-5 sm:px-5">{day.maxTemp}°</td>
                  <td className="whitespace-nowrap px-2 py-3 first:pl-5 sm:px-5">{day.rainMm} mm</td>
                  <td className="px-2 py-3 first:pl-5 sm:px-5 capitalize">{day.description}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-5 py-4 text-slate-400" colSpan={5}>Forecast unavailable for this region.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {weather.loadedAt && <div className="px-5 py-3"><WeatherCredit weather={weather} /></div>}
    </section>
  );
};

export default WeatherWidget;
