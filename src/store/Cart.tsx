import { useCart } from '../cart/CartContext';
import { formatTzs } from '../lib/store-api';

export default function Cart({ navigate }: { navigate: (path: string) => void }) {
  const { lines, setQuantity, removeItem, totalTzs } = useCart();

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/')}>
          ← Endelea kununua
        </button>
        <h1 className="page-title">Kikapu chako</h1>

        {lines.length === 0 ? (
          <p className="notice">Kikapu chako ni tupu.</p>
        ) : (
          <>
            <div className="cart-lines">
              {lines.map((line) => (
                <div key={line.product.id} className="cart-line">
                  <div className="cart-line-info">
                    <div className="cart-line-name">{line.product.name}</div>
                    <div className="cart-line-size">
                      Galoni ya lita {line.product.size_liters} · {formatTzs(line.product.price_tzs)} kwa moja
                    </div>
                  </div>
                  <div className="cart-line-controls">
                    <input
                      type="number"
                      min={1}
                      className="qty-input"
                      value={line.quantity}
                      onChange={(e) => setQuantity(line.product.id, Math.max(1, Number(e.target.value) || 1))}
                    />
                    <button className="link-button" onClick={() => removeItem(line.product.id)}>
                      Ondoa
                    </button>
                  </div>
                  <div className="cart-line-subtotal">{formatTzs(line.product.price_tzs * line.quantity)}</div>
                </div>
              ))}
            </div>

            <div className="cart-total-row">
              <span>Jumla</span>
              <span>{formatTzs(totalTzs)}</span>
            </div>
            <p className="notice">Usafirishaji ni wa bure ndani ya Dar es Salaam. Malipo yanafanyika sasa kwa njia ya pesa za simu.</p>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/checkout')}>
              Nenda kwenye Malipo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
