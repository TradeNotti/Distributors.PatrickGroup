import { useState } from 'react';
import { useCart } from '../cart/CartContext';
import { formatTzs, placeOrder, PAYMENT_PROVIDER_LABELS } from '../lib/store-api';
import type { PaymentProvider } from '../lib/store-api';

const PROVIDERS: PaymentProvider[] = ['mpesa', 'tigopesa', 'airtelmoney'];

export default function Checkout({ navigate }: { navigate: (path: string) => void }) {
  const { lines, totalTzs, clear } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = customerName.trim() && phone.trim() && address.trim() && paymentProvider && lines.length > 0 && !submitting;

  async function handleSubmit() {
    if (!canSubmit || !paymentProvider) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        paymentProvider,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      clear();
      navigate(`/order/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hitilafu imetokea wakati wa kuweka agizo lako.');
    } finally {
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">Kikapu chako ni tupu.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Nunua sasa
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/cart')}>
          ← Rudi kwenye kikapu
        </button>
        <h1 className="page-title">Malipo</h1>
        <p className="notice">
          Usafirishaji ni wa bure, siku inayofuata, ndani ya Dar es Salaam pekee. Malipo yanafanyika sasa hivi kwa
          njia ya pesa za simu ili kukamilisha agizo lako.
        </p>

        <div className="field">
          <label>Jina kamili</label>
          <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Jina lako" />
        </div>
        <div className="field">
          <label>Namba ya simu</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="mfano: 0712 345 678" />
        </div>
        <div className="field">
          <label>Anwani ya utoaji (Dar es Salaam)</label>
          <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Mtaa, kata/eneo" />
        </div>
        <div className="field">
          <label>Maelezo ya ziada (hiari)</label>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alama, muda unaopendelea, n.k." />
        </div>

        <div className="field">
          <label>Njia ya malipo</label>
          <div className="payment-options">
            {PROVIDERS.map((p) => (
              <button
                key={p}
                type="button"
                className={`payment-option${paymentProvider === p ? ' payment-option-selected' : ''}`}
                onClick={() => setPaymentProvider(p)}
              >
                {PAYMENT_PROVIDER_LABELS[p]}
              </button>
            ))}
          </div>
          <p className="field-hint">Utapokea ombi la kulipa kwenye simu yako namba iliyo hapo juu baada ya kuagiza.</p>
        </div>

        <div className="cart-total-row">
          <span>Jumla</span>
          <span>{formatTzs(totalTzs)}</span>
        </div>

        {error && <p className="notice notice-error">{error}</p>}

        <button className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={handleSubmit}>
          {submitting ? 'Inatuma agizo…' : 'Thibitisha na Lipa'}
        </button>
      </div>
    </div>
  );
}
