/** Delivery charge in rupees for a cart with this subtotal. */
export const shippingFee = (subtotal) => (subtotal === 0 || subtotal >= 5000 ? 0 : 79);
