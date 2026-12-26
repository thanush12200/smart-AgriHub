import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createRouter } from '../src/demo/router.js';
import { createStore } from '../src/demo/store.js';
import { shopRoutes } from '../src/demo/shop.js';
import { products } from '../src/demo/data/products.js';
import { fakeStorage } from './helpers.js';

const { marketplaceProductsSeed } = createRequire(import.meta.url)('../../backend/src/data/marketplaceProductsSeed.js');

function start(storage = fakeStorage()) {
  let minutes = 0;
  const now = () => new Date(Date.UTC(2026, 11, 26, 9, minutes++));
  const answer = createRouter(shopRoutes({ store: createStore(storage), now }));
  return {
    list: (query) => answer({ method: 'GET', path: '/products', query }),
    order: (items, more) => answer({ method: 'POST', path: '/orders', body: { items, deliveryAddress: 'Mandya', paymentMode: 'cod', ...more } }),
    orders: async () => (await answer({ method: 'GET', path: '/orders/my' })).orders
  };
}

test('both versions sell the same products', () => {
  assert.deepEqual(products, JSON.parse(JSON.stringify(marketplaceProductsSeed)));
});

test('the catalogue can be searched, filtered, sorted and turned page by page', async () => {
  const { list } = start();
  const all = await list();
  assert.equal(all.products.length, products.length);
  assert.equal(all.products[0].id, all.products[0].productCode);
  assert.deepEqual(all.meta, { total: products.length, page: 1, limit: 60, totalPages: 1 });
  assert.deepEqual(all.categories, [...all.categories].sort());

  const cheapFirst = (await list({ sort: 'price_asc' })).products.map((product) => product.price);
  assert.deepEqual(cheapFirst, [...cheapFirst].sort((a, b) => a - b));
  const seeds = (await list({ category: 'Seeds' })).products;
  assert.ok(seeds.length > 0 && seeds.every((product) => product.category === 'Seeds'));
  assert.deepEqual((await list({ search: 'VERMI' })).products.map((product) => product.id), ['fert-005']);
  assert.deepEqual((await list({ search: 'no such thing' })).products, []);
  const last = await list({ page: '2', limit: '20' });
  assert.equal(last.products.length, products.length - 20);
  assert.equal(last.meta.totalPages, 2);
});

test('an order is kept, with the delivery charge that the shop shows', async () => {
  const storage = fakeStorage();
  const { order } = await start(storage).order([{ productCode: 'tool-001', quantity: 2 }]);
  assert.match(order.orderId, /^ORD-[0-9A-F]{12}$/);
  assert.equal(order.status, 'placed');
  assert.deepEqual(order.items, [{ productCode: 'tool-001', name: 'Hand Weeder', price: 850, quantity: 2 }]);
  assert.equal(order.shippingFee, 79);
  assert.equal(order.totalAmount, 1779);
  assert.equal(order.deliveryAddress, 'Mandya');
  assert.equal((await start(storage).order([{ productCode: 'irri-001', quantity: 1 }])).order.totalAmount, 15400);
  assert.deepEqual((await start(storage).orders()).map((saved) => saved.items[0].productCode), ['irri-001', 'tool-001']);
});

test('an order takes the products out of the stock', async () => {
  const { list, order } = start();
  const stock = async () => (await list({ search: 'mach-002' })).products[0].stock;
  assert.equal(await stock(), 8);
  await order([{ productCode: 'mach-002', quantity: 7 }]);
  assert.equal(await stock(), 1);
  await assert.rejects(order([{ productCode: 'mach-002', quantity: 2 }]), { status: 400, message: /Mini Rice Transplanter/ });
  assert.equal(await stock(), 1);
});

test('an order needs products and an address', async () => {
  const { order, orders } = start();
  await assert.rejects(order([]), { status: 400 });
  await assert.rejects(order([{ productCode: 'tool-001', quantity: -1 }]), { status: 400 });
  await assert.rejects(order([{ productCode: 'nothing', quantity: 1 }]), { status: 400 });
  await assert.rejects(order([{ productCode: 'tool-001', quantity: 1 }], { deliveryAddress: '' }), { status: 400 });
  assert.deepEqual(await orders(), []);
});
