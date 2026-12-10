import { useState } from 'react';
import { useCart } from '../cart/CartContext';
import { useLanguage } from '../lib/i18n';
import { BANK_DETAILS, formatTzs, placeOrder } from '../lib/store-api';
import type { PaymentMethod } from '../lib/store-api';

const METHODS: PaymentMethod[] = ['cash', 'bank_transfer'];

type LocationState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'ready'; latitude: number; longitude: number; label: string }
  | { status: 'error'; message: string };

async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
  );
  if (!res.ok) throw new Error('reverse geocode failed');
  const data = await res.json();
  return data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export default function Checkout({ navigate }: { navigate: (path: string) => void }) {
  const { lines, totalTzs, clear } = useCart();
  const { t } = useLanguage();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [location, setLocation] = useState<LocationState>({ status: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = customerName.trim() && phone.trim() && address.trim() && paymentMethod && lines.length > 0 && !submitting;

  function handleConfirmLocation() {
    if (!navigator.geolocation) {
      setLocation({ status: 'error', message: t('checkout.locationUnsupported') });
      return;
    }
    setLocation({ status: 'locating' });
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const label = await reverseGeocode(latitude, longitude);
          setLocation({ status: 'ready', latitude, longitude, label });
        } catch {
          setLocation({ status: 'ready', latitude, longitude, label: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` });
        }
      },
      () => setLocation({ status: 'error', message: t('checkout.locationError') }),
    );
  }

  async function handleSubmit() {
    if (!canSubmit || !paymentMethod) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        paymentMethod,
        latitude: location.status === 'ready' ? location.latitude : null,
        longitude: location.status === 'ready' ? location.longitude : null,
        locationLabel: location.status === 'ready' ? location.label : null,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, unitType: l.unitType })),
      });
      clear();
      navigate(`/order/${result.accessToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('checkout.genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">{t('checkout.cartEmpty')}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            {t('checkout.shopNow')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/cart')}>
          ← {t('checkout.backToCart')}
        </button>
        <h1 className="page-title">{t('checkout.title')}</h1>
        <p className="notice">{t('checkout.intro')}</p>

        <div className="field">
          <label>{t('checkout.fullName')}</label>
          <input className="input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={t('checkout.fullNamePlaceholder')} />
        </div>
        <div className="field">
          <label>{t('checkout.phone')}</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('checkout.phonePlaceholder')} />
        </div>
        <div className="field">
          <label>{t('checkout.address')}</label>
          <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('checkout.addressPlaceholder')} />
        </div>
        <div className="field">
          <label>{t('checkout.notes')}</label>
          <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('checkout.notesPlaceholder')} />
        </div>

        <div className="field">
          <label>{t('checkout.deliveryLocation')}</label>
          {location.status === 'ready' ? (
            <div className="location-confirmed">
              <span>📍 {location.label}</span>
              <button className="link-button" onClick={handleConfirmLocation}>
                {t('checkout.updateLocation')}
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={handleConfirmLocation} disabled={location.status === 'locating'}>
              {location.status === 'locating' ? t('checkout.locating') : t('checkout.confirmLocation')}
            </button>
          )}
          {location.status === 'error' && <p className="field-hint">{location.message}</p>}
        </div>

        <div className="field">
          <label>{t('checkout.paymentMethod')}</label>
          <div className="payment-options">
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                className={`payment-option${paymentMethod === m ? ' payment-option-selected' : ''}`}
                onClick={() => setPaymentMethod(m)}
              >
                {t(`payment.${m}`)}
              </button>
            ))}
          </div>
          {paymentMethod === 'cash' && <p className="field-hint">{t('checkout.cashHint')}</p>}
          {paymentMethod === 'bank_transfer' && (
            <div className="bank-details-box">
              <div className="bank-details-row">
                <span>{t('checkout.accountName')}</span>
                <span>{BANK_DETAILS.accountName}</span>
              </div>
              <div className="bank-details-row">
                <span>{t('checkout.bank')}</span>
                <span>{BANK_DETAILS.bankName}</span>
              </div>
              <div className="bank-details-row">
                <span>{t('checkout.accountNumber')}</span>
                <span>{BANK_DETAILS.accountNumber}</span>
              </div>
              <p className="field-hint">{t('checkout.bankHint')}</p>
            </div>
          )}
        </div>

        <div className="cart-total-row">
          <span>{t('checkout.total')}</span>
          <span>{formatTzs(totalTzs)}</span>
        </div>

        {error && <p className="notice notice-error">{error}</p>}

        <button className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={handleSubmit}>
          {submitting ? t('checkout.placingOrder') : t('checkout.placeOrder')}
        </button>
      </div>
    </div>
  );
}
