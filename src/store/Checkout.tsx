import { useState } from 'react';
import { useCart } from '../cart/CartContext';
import { formatTzs, placeOrder } from '../lib/store-api';

export default function Checkout({ navigate }: { navigate: (path: string) => void }) {
  const { lines, totalTzs, clear } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = customerName.trim() && phone.trim() && address.trim() && lines.length > 0 && !submitting;

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      clear();
      navigate(`/order/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong placing your order.');
    } finally {
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">Your cart is empty.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Shop now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/cart')}>
          ← Back to cart
        </button>
        <h1 className="page-title">Checkout</h1>
        <p className="notice">Delivery is free and next-day, within Dar es Salaam only. Payment is by mobile money (M-Pesa, Tigo Pesa, Airtel Money), collected when your order arrives.</p>

        <div className="field">
          <label>Full name</label>
          <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your name" />
        </div>
        <div className="field">
          <label>Phone number</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 0712 345 678" />
        </div>
        <div className="field">
          <label>Delivery address (Dar es Salaam)</label>
          <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, area/ward" />
        </div>
        <div className="field">
          <label>Delivery notes (optional)</label>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Landmark, preferred time, etc." />
        </div>

        <div className="cart-total-row">
          <span>Total</span>
          <span>{formatTzs(totalTzs)}</span>
        </div>

        {error && <p className="notice notice-error">{error}</p>}

        <button className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={handleSubmit}>
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </div>
    </div>
  );
}
