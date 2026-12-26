import { shippingFee } from '../utils/shippingFee.js';
import { products } from './data/products.js';
import { HttpError } from './httpError.js';
import { newId } from './newId.js';
import { paged } from './paged.js';

const byName = (a, b) => (a.name < b.name ? -1 : 1);
const SORTS = {
  featured: (a, b) => b.rating - a.rating || b.stock - a.stock || byName(a, b),
  price_asc: (a, b) => a.price - b.price || byName(a, b),
  price_desc: (a, b) => b.price - a.price || byName(a, b),
  rating: (a, b) => b.rating - a.rating || byName(a, b),
  stock: (a, b) => b.stock - a.stock || byName(a, b)
};
const categories = [...new Set(products.map((product) => product.category))].sort();

export const shopRoutes = ({ store, now }) => {
  const orders = () => store.read('orders', []);

  function stockOf(product) {
    const ordered = orders().flatMap((order) => order.items).filter((item) => item.productCode === product.productCode);
    return product.stock - ordered.reduce((sum, item) => sum + item.quantity, 0);
  }

  return {
    'GET /products': ({ query }) => {
      const words = (query.search ?? '').trim().toLowerCase();
      const found = products
        .filter((product) => !query.category || query.category === 'All' || product.category === query.category)
        .filter(({ name, brand, category, description, productCode }) =>
          [name, brand, category, description, productCode].some((text) => text.toLowerCase().includes(words)))
        .map((product) => ({ id: product.productCode, ...product, stock: stockOf(product) }))
        .sort(SORTS[query.sort] ?? SORTS.featured);
      const { items, meta } = paged(found, query, 60);
      return { products: items, meta, categories };
    },

    'POST /orders': ({ body }) => {
      if (!body.items?.length) throw new HttpError(400, 'Order must contain at least one item');
      if (!body.deliveryAddress) throw new HttpError(400, 'Delivery address is required');

      const items = body.items.map(({ productCode, quantity }) => {
        const product = products.find((candidate) => candidate.productCode === productCode);
        if (!product || !(quantity >= 1)) throw new HttpError(400, 'This product cannot be ordered.');
        if (quantity > stockOf(product)) throw new HttpError(400, `Only ${stockOf(product)} of ${product.name} are left.`);
        return { productCode, name: product.name, price: product.price, quantity };
      });
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const order = {
        _id: newId(),
        orderId: `ORD-${newId(6).toUpperCase()}`,
        items,
        shippingFee: shippingFee(subtotal),
        totalAmount: subtotal + shippingFee(subtotal),
        status: 'placed',
        paymentMode: body.paymentMode,
        deliveryAddress: body.deliveryAddress,
        createdAt: now().toISOString()
      };
      store.write('orders', [order, ...orders()]);
      return { order };
    },

    'GET /orders/my': () => ({ orders: orders() })
  };
};
