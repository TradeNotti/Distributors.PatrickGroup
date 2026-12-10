import { useEffect, useState } from 'react';
import { useCart } from '../cart/CartContext';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product, UnitType } from '../lib/store-api';
import QuantitySheet from './QuantitySheet';

const SUPPORT_PHONE = '+255 747 071 214';
const SUPPORT_PHONE_HREF = 'tel:+255747071214';

function ProductCard({
  product,
  navigate,
  onAddToCart,
}: {
  product: Product;
  navigate: (path: string) => void;
  onAddToCart: (product: Product) => void;
}) {
  const hasCarton = product.carton_price_tzs != null && product.pieces_per_carton > 1;

  return (
    <div className="product-card">
      <button className="product-card-link" onClick={() => navigate(`/product/${product.slug}`)}>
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
      <div className="product-card-actions">
        <button className="btn btn-primary" onClick={() => onAddToCart(product)}>
          Add to Cart
        </button>
      </div>
    </div>
  );
}

export default function StoreHome({ navigate }: { navigate: (path: string) => void }) {
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [sheetProduct, setSheetProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  function handleAdd(unitType: UnitType, quantity: number) {
    if (sheetProduct) addItem(sheetProduct, unitType, quantity);
  }

  return (
    <div className="store-page">
      <section className="hero">
        <h1 className="hero-title">Pure sunflower oil, better cooking. Everyday.</h1>
        <p className="hero-sub">
          Great meals start with great oil. Order online and we'll deliver it free, the very next day, anywhere in
          Dar es Salaam. Pay cash on delivery or by bank transfer, whichever suits you.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          Shop Now
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">Our Products</h2>
        {error && <p className="notice">We couldn't load our products just now. Please try again in a moment.</p>}
        {!error && !products && <p className="notice">Loading our oils…</p>}
        {products && (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} navigate={navigate} onAddToCart={setSheetProduct} />
            ))}
          </div>
        )}
      </section>

      {sheetProduct && <QuantitySheet product={sheetProduct} onClose={() => setSheetProduct(null)} onAdd={handleAdd} />}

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
            <p>Call us:</p>
            <p>
              <a href={SUPPORT_PHONE_HREF} className="store-footer-phone">
                {SUPPORT_PHONE}
              </a>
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
