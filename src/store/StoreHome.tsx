import { useEffect, useState } from 'react';
import { useCart } from '../cart/CartContext';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product } from '../lib/store-api';

function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="product-card">
      <div className="product-card-image">
        {product.image_path ? (
          <img src={product.image_path} alt={`${product.name} ${product.size_liters}L`} />
        ) : (
          <div className="product-card-placeholder">
            <span>{product.size_liters}L</span>
            <small>Photo coming soon</small>
          </div>
        )}
      </div>
      <div className="product-card-body">
        <div className="product-card-name">{product.name}</div>
        <div className="product-card-size">{product.size_liters}L jerry can</div>
        <div className="product-card-price">{formatTzs(product.price_tzs)}</div>
        <button className="btn btn-primary" onClick={handleAdd}>
          {added ? 'Added' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}

export default function StoreHome({ navigate }: { navigate: (path: string) => void }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  return (
    <div className="store-page">
      <section className="hero">
        <img src="/brand/logo-green.png" alt="Nzei" className="hero-logo" />
        <p className="hero-tagline">Asili ya Ladha</p>
        <h1 className="hero-title">Pure sunflower cooking oil, from Tanzania to your kitchen.</h1>
        <p className="hero-sub">
          Free, next-day delivery within Dar es Salaam. Pay by mobile money when your order arrives.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          Shop now
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">Our oil</h2>
        {error && <p className="notice">Couldn't load products right now. Please try again shortly.</p>}
        {!error && !products && <p className="notice">Loading…</p>}
        {products && (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="about-section">
        <h2 className="section-title">Built around natural goodness</h2>
        <p>
          Nzei is a Tanzanian sunflower cooking oil brand built around natural goodness, healthy cooking, enjoyable
          taste, and the warmth of family living.
        </p>
      </section>

      <footer className="store-footer">
        <p>Delivery: free, next-day, Dar es Salaam only.</p>
        <p>Payment: mobile money (M-Pesa, Tigo Pesa, Airtel Money) collected on delivery.</p>
        <button className="link-button" onClick={() => navigate('/cart')}>
          View cart
        </button>
      </footer>
    </div>
  );
}
