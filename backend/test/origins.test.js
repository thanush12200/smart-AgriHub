// Set before the app is loaded, so that settings on this computer do not count here.
process.env.CLIENT_URL = 'https://one.example.org, https://two.example.org';
delete process.env.NODE_ENV;

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');

const WEBSITE = 'https://agri.thanush.app';
const LISTED = ['https://one.example.org', 'https://two.example.org'];
const LOCAL = ['http://localhost:5173', 'http://127.0.0.1:4173'];
const STRANGERS = [
  'https://agri.thanush.app.example.com',
  'https://not-agri.thanush.app',
  'http://agri.thanush.app',
  'https://smart-agri-hub.vercel.app',
  'http://localhost.example.com:5173',
  'null'
];

const server = http.createServer(app);

test.before(() => new Promise((ready) => server.listen(0, '127.0.0.1', ready)));
test.after(() => server.close());

const ask = (path, origin, { method = 'GET', headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const request = http.request({
      port: server.address().port,
      path,
      method,
      headers: origin ? { ...headers, origin } : headers
    });
    request.on('error', reject);
    request.on('response', async (response) => {
      let text = '';
      for await (const part of response) text += part;
      resolve({ status: response.statusCode, readableBy: response.headers['access-control-allow-origin'], text });
    });
    request.end();
  });

const inProduction = async (run) => {
  process.env.NODE_ENV = 'production';
  try {
    await run();
  } finally {
    delete process.env.NODE_ENV;
  }
};

test('the website and the addresses in CLIENT_URL may read the API', async () => {
  const check = async () => {
    for (const origin of [WEBSITE, ...LISTED]) {
      const answer = await ask('/health', origin);
      assert.equal(answer.status, 200, origin);
      assert.equal(answer.readableBy, origin);
    }
  };
  await check();
  await inProduction(check);
});

test('the browser may ask first whether the website can send a login', async () => {
  const answer = await ask('/api/v1/auth/login', WEBSITE, {
    method: 'OPTIONS',
    headers: { 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' }
  });
  assert.equal(answer.status, 204);
  assert.equal(answer.readableBy, WEBSITE);
});

test('other addresses are refused, also when they look alike', async () => {
  for (const origin of STRANGERS) {
    for (const method of ['GET', 'OPTIONS']) {
      const answer = await ask('/health', origin, { method });
      assert.equal(answer.status, 403, `${method} from ${origin}`);
      assert.equal(answer.readableBy, undefined, `${method} from ${origin}`);
    }
  }
});

test('a refused address gets a short message and nothing about the code', async () => {
  const answer = await ask('/health', 'https://agri.thanush.app.example.com');
  assert.deepEqual(JSON.parse(answer.text), { message: 'Origin not allowed: https://agri.thanush.app.example.com' });
});

test('localhost may read the API in development, not in production', async () => {
  for (const origin of LOCAL) {
    assert.equal((await ask('/health', origin)).readableBy, origin);
    await inProduction(async () => assert.equal((await ask('/health', origin)).status, 403, origin));
  }
});

test('requests without an origin are answered, for example health checks', async () => {
  const check = async () => assert.equal((await ask('/health')).status, 200);
  await check();
  await inProduction(check);
});
