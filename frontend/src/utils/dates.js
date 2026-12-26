// '2026-12-26' as "Sat 26 Dec". The day has no time, so it must not move with the time zone.
export const shortDate = (day) => {
  const date = new Date(day);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');
};

// Today where the visitor is, as a date field wants it.
export const today = () => {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
