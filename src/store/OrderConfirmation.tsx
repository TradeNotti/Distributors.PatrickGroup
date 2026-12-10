import { useEffect, useState } from 'react';
import { useLanguage } from '../lib/i18n';
import { BANK_DETAILS, cancelOrder, fetchOrder, formatTzs } from '../lib/store-api';
import type { OrderDetail, OrderStatus } from '../lib/store-api';

const STATUS_STEPS: OrderStatus[] = ['placed', 'confirmed', 'loaded', 'out_for_delivery', 'delivered'];

const CANCELLABLE_STATUSES = new Set<OrderStatus>(['placed', 'confirmed']);

function StatusTimeline({ status, t }: { status: OrderStatus; t: (key: string) => string }) {
  if (status === 'cancelled') {
    return <p className="notice notice-error">{t('order.cancelled')}</p>;
  }
  const currentIndex = STATUS_STEPS.findIndex((s) => s === status);
  return (
    <div className="status-timeline">
      {STATUS_STEPS.map((step, i) => (
        <div key={step} className={`status-step${i <= currentIndex ? ' status-step-done' : ''}`}>
          <div className="status-step-dot" />
          <span>{t(`order.status.${step}`)}</span>
        </div>
      ))}
    </div>
  );
}

export default function OrderConfirmation({ token, navigate }: { token: string; navigate: (path: string) => void }) {
  const { t } = useLanguage();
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
    if (!window.confirm(t('order.confirmCancel'))) return;
    setCancelling(true);
    try {
      await cancelOrder(token);
      const order = await fetchOrder(token);
      setState({ status: 'ready', order });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : t('order.cancelError'));
    } finally {
      setCancelling(false);
    }
  }

  if (state.status === 'loading') return null;
  if (state.status === 'not-found') {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">{t('order.notFound')}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            {t('order.backToShop')}
          </button>
        </div>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">{t('order.loadError')}</p>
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
          <h1 className="page-title">{t('order.thankYou')}</h1>
          <p className="notice">{t('order.confirmed')}</p>
        </div>

        <section className="order-section">
          <h2 className="section-title-sm">{t('order.orderStatus')}</h2>
          <StatusTimeline status={order.status} t={t} />
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">{t('order.deliverTo')}</h2>
          <div className="deliver-to-box">
            <div>{order.customerName}</div>
            <div>{order.phone}</div>
            <div>{order.address}</div>
            {order.locationLabel && <div>📍 {order.locationLabel}</div>}
            {order.notes && (
              <div>
                {t('order.notes')}: {order.notes}
              </div>
            )}
          </div>
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">{t('order.payment')}</h2>
          <div className="deliver-to-box">
            <div>{t(`payment.${order.paymentMethod}`)}</div>
            {order.paymentMethod === 'cash' ? (
              <p className="field-hint">{t('checkout.cashHint')}</p>
            ) : (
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
                <p className="field-hint">{order.paymentStatus === 'paid' ? t('order.paymentPaid') : t('order.paymentPending')}</p>
              </div>
            )}
          </div>
        </section>

        <section className="order-section">
          <h2 className="section-title-sm">{t('order.orderSummary')}</h2>
          <div className="cart-lines">
            {order.items.map((item, i) => (
              <div key={i} className="cart-line">
                <div className="cart-line-info">
                  <div className="cart-line-name">{item.productName}</div>
                  <div className="cart-line-size">
                    {item.sizeLiters}L · {item.unitType === 'carton' ? t('order.carton') : t('order.piece')} × {item.quantity}
                  </div>
                </div>
                <div className="cart-line-subtotal">{formatTzs(item.subtotalTzs)}</div>
              </div>
            ))}
          </div>
          <div className="cart-total-row">
            <span>{t('order.total')}</span>
            <span>{formatTzs(order.totalTzs)}</span>
          </div>
        </section>

        {CANCELLABLE_STATUSES.has(order.status) && (
          <button className="btn btn-secondary btn-lg" disabled={cancelling} onClick={handleCancel}>
            {cancelling ? t('order.cancelling') : t('order.cancelOrder')}
          </button>
        )}

        <button className="btn btn-primary" onClick={() => navigate('/')}>
          {t('order.backToShopBtn')}
        </button>
      </div>
    </div>
  );
}
