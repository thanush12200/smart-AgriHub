import { IS_DEMO } from '../../api/mode';
import { formatINR } from '../../utils/formatINR';

const FIELDS = [
  ['fullName', 'Full name'],
  ['phone', 'Phone (10 digits)'],
  ['addressLine', 'Address'],
  ['city', 'City'],
  ['state', 'State'],
  ['pincode', 'Pincode']
];

const CheckoutSection = ({
  checkoutOpen,
  cartItems,
  sectionRef,
  checkoutForm,
  handleCheckoutChange,
  checkoutError,
  setCheckoutOpen,
  handlePlaceOrder,
  checkoutLoading,
  grandTotal,
}) => {
  if (!checkoutOpen || !cartItems.length) return null;

  return (
    <section className="card scroll-mt-24 p-5 md:p-6" ref={sectionRef}>
      <p className="section-label">Checkout</p>
      <h3 className="section-title mt-1">Delivery and payment</h3>
      {IS_DEMO && (
        <p className="section-subtitle">Nothing is ordered or paid. The address is an example, you do not have to enter your own.</p>
      )}

      <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={handlePlaceOrder}>
        {FIELDS.map(([name, label]) => (
          <div key={name} className={name === 'addressLine' ? 'md:col-span-2' : ''}>
            <label className="field-label" htmlFor={`checkout-${name}`}>{label}</label>
            <input id={`checkout-${name}`} className="input" name={name} value={checkoutForm[name]} onChange={handleCheckoutChange} />
          </div>
        ))}

        <div>
          <label className="field-label" htmlFor="checkout-paymentMode">Payment</label>
          <select id="checkout-paymentMode" className="input" name="paymentMode" value={checkoutForm.paymentMode} onChange={handleCheckoutChange}>
            <option value="cod">Cash on Delivery</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
          </select>
        </div>

        {checkoutError ? <p className="text-sm text-red-600 md:col-span-2">{checkoutError}</p> : null}

        <div className="md:col-span-2 flex flex-wrap-reverse justify-end gap-2">
          <button className="btn-secondary grow md:grow-0" type="button" onClick={() => setCheckoutOpen(false)}>
            Cancel
          </button>
          <button className="btn-primary grow md:grow-0" type="submit" disabled={checkoutLoading}>
            {checkoutLoading ? 'Placing order...' : `${IS_DEMO ? 'Save Example Order' : 'Place Order'} (${formatINR(grandTotal)})`}
          </button>
        </div>
      </form>
    </section>
  );
};

export default CheckoutSection;
