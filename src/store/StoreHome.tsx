import { useEffect, useState } from 'react';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product } from '../lib/store-api';

const SUPPORT_PHONE = '+255 747 071 214';
const SUPPORT_PHONE_HREF = 'tel:+255747071214';

function ProductCard({ product, navigate }: { product: Product; navigate: (path: string) => void }) {
  const hasCarton = product.carton_price_tzs != null && product.pieces_per_carton > 1;

  return (
    <button className="product-card" onClick={() => navigate(`/product/${product.slug}`)}>
      <div className="product-card-image">
        {product.image_path ? (
          <img src={product.image_path} alt={`${product.name} - ${product.size_liters}L`} />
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
        <div className="product-card-price">
          {formatTzs(product.price_tzs)} <span className="product-card-price-unit">/ piece</span>
        </div>
        {hasCarton && (
          <div className="product-card-carton">
            Carton of {product.pieces_per_carton}: {formatTzs(product.carton_price_tzs as number)}
          </div>
        )}
      </div>
    </button>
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
        <h1 className="hero-title">Pure sunflower oil, from Tanzania to your kitchen.</h1>
        <p className="hero-sub">
          Free, next-day delivery within Dar es Salaam. Pay cash on delivery or by bank transfer — whichever suits
          you.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          Shop Now
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">Our Oils</h2>
        {error && <p className="notice">Couldn't load products right now. Please try again later.</p>}
        {!error && !products && <p className="notice">Loading…</p>}
        {products && (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      <section className="about-section">
        <h2 className="section-title">Built on Natural Quality</h2>
        <p>
          Nzei is a Tanzanian sunflower cooking oil brand, built on natural quality, healthy cooking, delightful
          flavor, and the warmth of family life.
        </p>
      </section>

      <footer className="store-footer">
        <div className="store-footer-grid">
          <div className="store-footer-col store-footer-brand">
            <img src="/brand/logo-yellow.png" alt="Nzei" className="store-footer-logo" />
            <p className="store-footer-tagline">Asili ya Ladha</p>
            <p>Pure sunflower cooking oil from Tanzania.</p>
          </div>

          <div className="store-footer-col">
            <h3>Customer Support</h3>
            <p>
              Call: <a href={SUPPORT_PHONE_HREF}>{SUPPORT_PHONE}</a>
            </p>
            <button className="link-button" onClick={() => navigate('/cart')}>
              View cart
            </button>
          </div>

          <div className="store-footer-col">
            <h3>Delivery</h3>
            <p>Free, next-day delivery.</p>
            <p>Within Dar es Salaam only.</p>
          </div>

          <div className="store-footer-col">
            <h3>Payment</h3>
            <p>Cash on Delivery or Bank Transfer.</p>
            <p>Choose at checkout.</p>
          </div>
        </div>
        <div className="store-footer-bottom">© {new Date().getFullYear()} Nzei. All rights reserved.</div>
      </footer>
    </div>
  );
}
