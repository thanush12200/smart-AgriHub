// Open-Meteo asks for this link next to its data, https://open-meteo.com/en/licence
export default function WeatherCredit({ weather }) {
  if (!weather?.loadedAt) return null;
  const time = new Date(weather.loadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const link = (href, text) => <a className="underline" href={href} rel="noreferrer" target="_blank">{text}</a>;

  return (
    <p className="text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>
      {link('https://open-meteo.com/', 'Weather data by Open-Meteo.com')} ({link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}),
      place found with {link('https://www.geonames.org/', 'GeoNames')}. Loaded at {time}. Warnings and risk levels are worked out by this website.
    </p>
  );
}
