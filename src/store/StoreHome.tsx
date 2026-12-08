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
            Also sold by the carton: {product.pieces_per_carton} for {formatTzs(product.carton_price_tzs as number)}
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
        <h1 className="hero-title">Pure Sunflower Oil. Better Cooking, Everyday.</h1>
        <p className="hero-sub">
          From frying to sautéing, Nzei brings out the best in every dish. Order online and we'll have it at your
          door free of charge, the very next day, anywhere in Dar es Salaam. Pay cash on delivery or by bank
          transfer — whatever works for you.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          Shop Now
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">Our Oils</h2>
        {error && <p className="notice">We couldn't load our products just now. Please try again in a moment.</p>}
        {!error && !products && <p className="notice">Loading our oils…</p>}
        {products && (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      <section className="about-section">
        <h2 className="section-title">Asili ya Ladha — the Origin of Flavor</h2>
        <p>
          Nzei is pressed from quality Tanzanian sunflower seeds for cooking that comes out better — meal after
          meal. No middlemen, no guesswork — just order online, and we bring it straight to your kitchen.
        </p>
      </section>

      <footer className="store-footer">
        <div className="store-footer-grid">
          <div className="store-footer-col store-footer-brand">
            <img src="/brand/logo-yellow.png" alt="Nzei" className="store-footer-logo" />
            <p className="store-footer-tagline">Asili ya Ladha</p>
            <p>Pure sunflower oil, made for better everyday cooking.</p>
          </div>

          <div className="store-footer-col">
            <h3>Get in Touch</h3>
            <p>
              Call us: <a href={SUPPORT_PHONE_HREF}>{SUPPORT_PHONE}</a>
            </p>
            <button className="link-button" onClick={() => navigate('/cart')}>
              View your cart
            </button>
          </div>

          <div className="store-footer-col">
            <h3>Delivery</h3>
            <p>Free, next-day delivery.</p>
            <p>Anywhere in Dar es Salaam.</p>
          </div>

          <div className="store-footer-col">
            <h3>Payment</h3>
            <p>Cash on Delivery or Bank Transfer.</p>
            <p>Pick whichever suits you at checkout.</p>
          </div>
        </div>
        <div className="store-footer-bottom">© {new Date().getFullYear()} Nzei. All rights reserved.</div>
      </footer>
    </div>
  );
}
