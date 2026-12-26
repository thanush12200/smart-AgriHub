// The first version of the website, the only one that still uses the hosted API.
const WEBSITE = 'https://smart-agri-hub.vercel.app';
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const listedInSettings = () => (process.env.CLIENT_URL || '').split(',').map((item) => item.trim());

// Only browsers send an origin. Health checks and command line tools send none and are let through.
const isAllowedOrigin = (origin) =>
  !origin ||
  origin === WEBSITE ||
  listedInSettings().includes(origin) ||
  (process.env.NODE_ENV !== 'production' && LOCALHOST.test(origin));

module.exports = { isAllowedOrigin };
