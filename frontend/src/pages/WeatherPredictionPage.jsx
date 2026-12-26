import { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import useDocTitle from '../hooks/useDocTitle';
import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api/axiosClient';
import { IS_DEMO } from '../api/mode';
import { useAuth } from '../context/AuthContext';
import { useSocketAlerts } from '../hooks/useSocket';
import WeatherCredit from '../components/WeatherCredit';
import { lazyScene } from '../components/3d/lazyScene';
import { shortDate } from '../utils/dates';

const WeatherGlobeScene = lazyScene(() => import('../components/3d/WeatherGlobeScene'));

const scoreRisk = (forecast) => {
  if (!forecast.length) return { heat: 'low', rain: 'low', frost: 'low' };

  const maxTemp = Math.max(...forecast.map((day) => Number(day.maxTemp || 0)));
  const maxRain = Math.max(...forecast.map((day) => Number(day.rainMm || 0)));
  const minTemp = Math.min(...forecast.map((day) => Number(day.minTemp || 0)));

  const heat = maxTemp >= 38 ? 'high' : maxTemp >= 34 ? 'medium' : 'low';
  const rain = maxRain >= 40 ? 'high' : maxRain >= 20 ? 'medium' : 'low';
  const frost = minTemp <= 4 ? 'high' : minTemp <= 8 ? 'medium' : 'low';

  return { heat, rain, frost };
};

const badgeClass = {
  low: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  medium: 'border-amber-300 bg-amber-50 text-amber-800',
  high: 'border-red-300 bg-red-50 text-red-800'
};

const WeatherPredictionPage = () => {
  useDocTitle('Weather');
  const { user } = useAuth();
  const [region, setRegion] = useState(user?.region || 'Karnataka');
  const [query, setQuery] = useState(user?.region || 'Karnataka');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const questions = useRef(0);

  const liveAlerts = useSocketAlerts(region);

  // A quiet reload leaves the page as it is until there is something new.
  const loadWeather = async (selectedRegion, { quiet = false, place } = {}) => {
    // Another town may be asked for before the answer is there. Only the newest question counts.
    questions.current += 1;
    const question = questions.current;
    const isNewest = () => question === questions.current;
    if (!quiet) {
      setLoading(true);
      setWeather(place ? { ...weather, placeId: place } : null); // the list of places stays with the new choice
    }
    setError('');

    try {
      const { data } = await api.get('/weather/current', { params: { region: selectedRegion, place } });
      if (!isNewest()) return;
      setWeather(data);
      setRegion(selectedRegion);
    } catch (err) {
      if (!isNewest()) return;
      setError(err.response?.data?.message || 'The weather could not be loaded.');
      if (place) setWeather(null);
    } finally {
      if (isNewest()) setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(region);
  }, []);

  useEffect(() => {
    if (loading) return;
    const interval = setInterval(() => loadWeather(region, { quiet: true }), 120000);
    return () => clearInterval(interval);
  }, [region, loading]);

  const forecastChartData = useMemo(() => {
    if (!weather?.forecast?.length) return [];
    return weather.forecast.map((day) => ({
      date: shortDate(day.date),
      maxTemp: Number(day.maxTemp),
      minTemp: Number(day.minTemp),
      rainMm: Number(day.rainMm || 0)
    }));
  }, [weather]);

  const risks = useMemo(() => scoreRisk(weather?.forecast || []), [weather]);
  const mergedAlerts = liveAlerts.length ? liveAlerts : weather?.alerts || [];

  const handleSearch = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    loadWeather(query.trim());
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <section
        className="relative overflow-hidden rounded-[32px]"
        style={{
          background: 'linear-gradient(160deg, #071510 0%, #0a1e14 60%, #0e2818 100%)',
          border: '1px solid rgba(41,160,100,0.2)',
          minHeight: 240,
        }}
      >
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <WeatherGlobeScene className="w-full h-full" />
          </Suspense>
        </div>
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col justify-end p-6 md:p-8 min-h-[240px]">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 mb-3 w-fit"
            style={{ background: 'rgba(56,189,248,0.15)', border: '1px solid rgba(56,189,248,0.3)' }}>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#7dd3fc' }}>
              Weather
            </span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
            7-day forecast for your town
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-7" style={{ color: 'rgba(255,255,255,0.6)' }}>
            The weather now, the days ahead and the risk of heat, heavy rain and frost.
          </p>
          <form className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]" onSubmit={handleSearch}>
            <input
              className="input"
              placeholder="Town or village"
              aria-label="Town or village"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }}
            />
            <button className="btn-primary" type="submit">Show weather</button>
            {!IS_DEMO && (
              <button className="btn-secondary" type="button" onClick={() => loadWeather(region, { quiet: Boolean(weather) })}
                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white' }}>Refresh</button>
            )}
          </form>
        </div>
      </section>

      {weather?.places?.length > 1 ? (
        <section className="card p-4">
          <label className="block text-sm font-semibold text-slate-900" htmlFor="weather-place">
            {weather.places.length} places have this name or a similar one. Is this the right one?
          </label>
          <select id="weather-place" className="input mt-2 truncate md:max-w-xl" value={weather.placeId}
            onChange={(e) => loadWeather(region, { place: e.target.value })}>
            {weather.places.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
          <p className="mt-2 text-xs text-slate-500">
            Yours is missing? Search for it with its state, for example Rampur, Karnataka.
          </p>
        </section>
      ) : null}

      {loading ? (
        <section className="card p-8 text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-sky-500/30 border-t-sky-700" />
          <p className="text-slate-700">Loading the weather...</p>
        </section>
      ) : null}

      {error ? <section className="break-words rounded-2xl border border-red-300 bg-red-50 p-4 text-red-700">{error}</section> : null}

      {!loading && weather ? (
        <>
          {weather.sample ? (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
              Live weather is not available right now. The values below are sample data.
            </section>
          ) : null}
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <div className="card p-4">
              <p className="text-xs text-slate-500">Place</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{weather.current?.region}</p>
              {weather.current?.area && <p className="mt-0.5 text-xs text-slate-500">{weather.current.area}</p>}
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Current Temp</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{weather.current?.tempC} °C</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Humidity</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{weather.current?.humidity}%</p>
            </div>
            <div className="card p-4">
              <p className="text-xs text-slate-500">Condition</p>
              <p className="mt-1 text-xl font-bold capitalize text-slate-900">{weather.current?.condition}</p>
            </div>
          </section>

          <section className="grid grid-cols-3 gap-3 md:gap-4">
            <div className="card p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Heat Risk</p>
              <span className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-black uppercase ${badgeClass[risks.heat]}`}>{risks.heat}</span>
            </div>
            <div className="card p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Heavy Rain Risk</p>
              <span className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-black uppercase ${badgeClass[risks.rain]}`}>{risks.rain}</span>
            </div>
            <div className="card p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Frost Risk</p>
              <span className={`mt-2 inline-block rounded-full border px-3 py-1 text-xs font-black uppercase ${badgeClass[risks.frost]}`}>{risks.frost}</span>
            </div>
          </section>

          {mergedAlerts.length ? (
            <section className="card p-5">
              <h3 className="font-display text-xl font-bold text-slate-900">Weather Alerts</h3>
              <div className="mt-2 space-y-2">
                {mergedAlerts.map((alert, idx) => (
                  <p key={`${alert.type}-${idx}`} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {alert.date ? shortDate(alert.date) : 'Today'}: {alert.message}
                  </p>
                ))}
              </div>
            </section>
          ) : null}

          <section className="card p-5 md:p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">The next days</h3>
            <p className="mb-3 text-sm text-slate-500">Temperature in °C (left) and rain in mm (right)</p>
            <div className="h-80">
              <ResponsiveContainer>
                <ComposedChart data={forecastChartData} margin={{ left: -20, right: -20 }}>
                  <defs>
                    <linearGradient id="maxTempGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="temperature" stroke="var(--text-secondary)" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="rain" orientation="right" stroke="var(--text-secondary)" tick={{ fontSize: 11 }} domain={[0, (most) => Math.max(10, Math.ceil(most))]} />
                  <Tooltip contentStyle={{ background: 'var(--surface-0)', borderColor: 'var(--border-light)', borderRadius: 12, fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="rain" dataKey="rainMm" name="Rain" unit=" mm" fill="#0284c7" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Area yAxisId="temperature" type="monotone" dataKey="maxTemp" name="Highest" unit=" °C" stroke="#ea580c" fill="url(#maxTempGrad)" strokeWidth={2.5} />
                  <Line yAxisId="temperature" type="monotone" dataKey="minTemp" name="Lowest" unit=" °C" stroke="#7c3aed" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card p-5 md:p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">Day by day</h3>
            <div className="mt-3 overflow-auto rounded-2xl border border-slate-200">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-2 py-2 sm:px-3">Date</th>
                    <th className="px-2 py-2 sm:px-3">Min °C</th>
                    <th className="px-2 py-2 sm:px-3">Max °C</th>
                    <th className="hidden px-2 py-2 sm:px-3 sm:table-cell">Humidity</th>
                    <th className="px-2 py-2 sm:px-3">Rain mm</th>
                    <th className="px-2 py-2 sm:px-3">Weather</th>
                  </tr>
                </thead>
                <tbody>
                  {weather.forecast?.length ? (
                    weather.forecast.map((day) => (
                      <tr className="border-t border-slate-200 text-slate-700" key={day.date}>
                        <td className="whitespace-nowrap px-2 py-2 sm:px-3">{shortDate(day.date)}</td>
                        <td className="px-2 py-2 sm:px-3">{day.minTemp}</td>
                        <td className="px-2 py-2 sm:px-3">{day.maxTemp}</td>
                        <td className="hidden px-2 py-2 sm:px-3 sm:table-cell">{day.humidity}%</td>
                        <td className="px-2 py-2 sm:px-3">{day.rainMm}</td>
                        <td className="px-2 py-2 sm:px-3 capitalize">{day.description}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-3 py-3 text-slate-500" colSpan={6}>No forecast data available.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <WeatherCredit weather={weather} />
        </>
      ) : null}
    </div>
  );
};

export default WeatherPredictionPage;
