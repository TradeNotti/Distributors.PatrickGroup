import { useCart } from '../cart/CartContext';
import { formatTzs } from '../lib/store-api';

export default function Cart({ navigate }: { navigate: (path: string) => void }) {
  const { lines, setQuantity, removeItem, totalTzs } = useCart();

  return (
    <div className="store-page">
      <div className="cart-page">
        <button className="back-link" onClick={() => navigate('/')}>
          ← Continue shopping
        </button>
        <h1 className="page-title">Your cart</h1>

        {lines.length === 0 ? (
          <p className="notice">Your cart is empty.</p>
        ) : (
          <>
            <div className="cart-lines">
              {lines.map((line) => (
                <div key={line.product.id} className="cart-line">
                  <div className="cart-line-info">
                    <div className="cart-line-name">{line.product.name}</div>
                    <div className="cart-line-size">{line.product.size_liters}L · {formatTzs(line.product.price_tzs)} each</div>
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
                      Remove
                    </button>
                  </div>
                  <div className="cart-line-subtotal">{formatTzs(line.product.price_tzs * line.quantity)}</div>
                </div>
              ))}
            </div>

            <div className="cart-total-row">
              <span>Total</span>
              <span>{formatTzs(totalTzs)}</span>
            </div>
            <p className="notice">Free delivery within Dar es Salaam. Pay by mobile money on delivery.</p>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/checkout')}>
              Checkout
            </button>
          </>
        )}
      </div>
    </div>
  );
}
