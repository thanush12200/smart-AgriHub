import { Link } from 'react-router-dom';
import { IS_DEMO } from '../../api/mode';
import { formatINR } from '../../utils/formatINR';

const OrderConfirmation = ({ lastOrder, sectionRef }) => {
  if (!lastOrder) return null;

  return (
    <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900" ref={sectionRef}>
      <p className="text-xs font-bold uppercase tracking-wider">{IS_DEMO ? 'Example Order Saved' : 'Order Confirmed'}</p>
      {IS_DEMO && <p className="mt-1 text-sm">It is only kept on this device. Nothing was ordered or paid.</p>}
      <p className="mt-1 text-sm">Order ID: <span className="font-semibold">{lastOrder.orderId}</span></p>
      <p className="text-sm">Items: <span className="font-semibold">{lastOrder.itemCount}</span></p>
      <p className="text-sm">Amount: <span className="font-semibold">{formatINR(lastOrder.grandTotal)}</span></p>
      <p className="text-sm">Payment: <span className="font-semibold uppercase">{lastOrder.paymentMode}</span></p>
      <p className="text-sm">Placed at: <span className="font-semibold">{lastOrder.placedAt}</span></p>
      <Link className="mt-2 inline-block text-sm font-semibold underline" to="/orders">See your orders</Link>
    </section>
  );
};

export default OrderConfirmation;
