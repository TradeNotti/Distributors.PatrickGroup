import { useCart } from '../cart/CartContext';
import { useLanguage } from '../lib/i18n';
import { formatTzs } from '../lib/store-api';

export default function Cart({ navigate }: { navigate: (path: string) => void }) {
  const { lines, setQuantity, removeItem, totalTzs } = useCart();
  const { t } = useLanguage();

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/')}>
          ← {t('cart.continueShopping')}
        </button>
        <h1 className="page-title">{t('cart.title')}</h1>

        {lines.length === 0 ? (
          <p className="notice">{t('cart.empty')}</p>
        ) : (
          <>
            <div className="cart-lines">
              {lines.map((line) => {
                const unitPrice = line.unitType === 'carton' ? (line.product.carton_price_tzs as number) : line.product.price_tzs;
                const minQuantity = line.unitType === 'carton' ? 1 : line.product.pieces_per_carton;
                return (
                  <div key={`${line.product.id}:${line.unitType}`} className="cart-line">
                    <div className="cart-line-info">
                      <div className="cart-line-name">{line.product.name}</div>
                      <div className="cart-line-size">
                        {line.product.size_liters}L ·{' '}
                        {line.unitType === 'carton' ? t('cart.carton', { count: line.product.pieces_per_carton }) : t('cart.piece')} ·{' '}
                        {formatTzs(unitPrice)} {t('cart.each')}
                      </div>
                    </div>
                    <div className="cart-line-controls">
                      <input
                        type="number"
                        min={minQuantity}
                        className="qty-input"
                        value={line.quantity}
                        onChange={(e) => setQuantity(line.product.id, line.unitType, Math.max(minQuantity, Number(e.target.value) || minQuantity))}
                      />
                      <button className="link-button" onClick={() => removeItem(line.product.id, line.unitType)}>
                        {t('cart.remove')}
                      </button>
                    </div>
                    <div className="cart-line-subtotal">{formatTzs(unitPrice * line.quantity)}</div>
                  </div>
                );
              })}
            </div>

            <div className="cart-total-row">
              <span>{t('cart.total')}</span>
              <span>{formatTzs(totalTzs)}</span>
            </div>
            <p className="notice">{t('cart.deliveryNotice')}</p>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/checkout')}>
              {t('cart.proceedToCheckout')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
