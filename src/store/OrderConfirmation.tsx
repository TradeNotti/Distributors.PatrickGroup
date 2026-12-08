import { useEffect, useState } from 'react';
import { BANK_DETAILS, cancelOrder, fetchOrder, formatTzs, PAYMENT_METHOD_LABELS } from '../lib/store-api';
import type { OrderDetail, OrderStatus } from '../lib/store-api';

const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'loaded', label: 'Loaded' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

const CANCELLABLE_STATUSES = new Set<OrderStatus>(['placed', 'confirmed']);

function StatusTimeline({ status }: { status: OrderStatus }) {
  if (status === 'cancelled') {
    return <p className="notice notice-error">This order was cancelled.</p>;
  }
  const currentIndex = STATUS_STEPS.findIndex((s) => s.key === status);
  return (
    <div className="status-timeline">
      {STATUS_STEPS.map((step, i) => (
        <div key={step.key} className={`status-step${i <= currentIndex ? ' status-step-done' : ''}`}>
          <div className="status-step-dot" />
          <span>{step.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function OrderConfirmation({ token, navigate }: { token: string; navigate: (path: string) => void }) {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'ready'; order: OrderDetail }>({
    status: 'loading',
  });
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchOrder(token)
      .then((order) => {
        if (!cancelled) setState({ status: 'ready', order });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ status: err instanceof Error && err.message.includes('404') ? 'not-found' : 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleCancel() {
    if (!window.confirm('Cancel this order?')) return;
    setCancelling(true);
    try {
      await cancelOrder(token);
      const order = await fetchOrder(token);
      setState({ status: 'ready', order });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not cancel this order.');
    } finally {
      setCancelling(false);
    }
  }

  if (state.status === 'loading') return null;
  if (state.status === 'not-found') {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">We couldn't find that order.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Back to shop
          </button>
        </div>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">Something went wrong while loading your order. Please try again later.</p>
        </div>
      </div>
    );
  }

  const { order } = state;

  return (
    <div className="store-page">
      <div className="cart-page">
        <div className="confirmation">
          <img src="/brand/logo-green.png" alt="Nzei" className="confirmation-logo" />
          <h1 className="page-title">Thank you for choosing Nzei!</h1>
          <p className="notice">Your order is in. We'll have it at your door free of charge, next-day, anywhere in Dar es Salaam.</p>
        </div>

        <section className="order-section">
          <h2 className="section-title-sm">Order Status</h2>
          <StatusTimeline status={order.status} />
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">Deliver To</h2>
          <div className="deliver-to-box">
            <div>{order.customerName}</div>
            <div>{order.phone}</div>
            <div>{order.address}</div>
            {order.locationLabel && <div>📍 {order.locationLabel}</div>}
            {order.notes && <div>Notes: {order.notes}</div>}
          </div>
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">Payment</h2>
          <div className="deliver-to-box">
            <div>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</div>
            {order.paymentMethod === 'cash' ? (
              <p className="field-hint">Just have the total ready for our rider when your order arrives.</p>
            ) : (
              <div className="bank-details-box">
                <div className="bank-details-row">
                  <span>Account name</span>
                  <span>{BANK_DETAILS.accountName}</span>
                </div>
                <div className="bank-details-row">
                  <span>Bank</span>
                  <span>{BANK_DETAILS.bankName}</span>
                </div>
                <div className="bank-details-row">
                  <span>Account number</span>
                  <span>{BANK_DETAILS.accountNumber}</span>
                </div>
                <p className="field-hint">Payment status: {order.paymentStatus === 'paid' ? 'Paid' : 'Pending confirmation'}</p>
              </div>
            )}
          </div>
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">Order Summary</h2>
          <div className="cart-lines">
            {order.items.map((item, i) => (
              <div key={i} className="cart-line">
                <div className="cart-line-info">
                  <div className="cart-line-name">{item.productName}</div>
                  <div className="cart-line-size">
                    {item.sizeLiters}L · {item.unitType === 'carton' ? 'Carton' : 'Piece'} × {item.quantity}
                  </div>
                </div>
                <div className="cart-line-subtotal">{formatTzs(item.subtotalTzs)}</div>
              </div>
            ))}
          </div>
          <div className="cart-total-row">
            <span>Total</span>
            <span>{formatTzs(order.totalTzs)}</span>
          </div>
        </section>

        {CANCELLABLE_STATUSES.has(order.status) && (
          <button className="btn btn-secondary btn-lg" disabled={cancelling} onClick={handleCancel}>
            {cancelling ? 'Cancelling…' : 'Cancel Order'}
          </button>
        )}

        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Back to Shop
        </button>
      </div>
    </div>
  );
}
