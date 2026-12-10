import { useEffect, useState } from 'react';
import { useCart } from '../cart/CartContext';
import { useLanguage } from '../lib/i18n';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product } from '../lib/store-api';
import QuantitySheet from './QuantitySheet';
import type { UnitType } from '../lib/store-api';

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
  const { t } = useLanguage();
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
              <small>{t('home.placeholder.comingSoon')}</small>
            </div>
          )}
        </div>
        <div className="product-card-body">
          <div className="product-card-name">{product.name}</div>
          <div className="product-card-size">{t('home.card.jerryCan', { size: product.size_liters })}</div>
          <div className="product-card-price">
            {formatTzs(product.price_tzs)} <span className="product-card-price-unit">{t('home.card.perPiece')}</span>
          </div>
          {hasCarton && (
            <div className="product-card-carton">
              {t('home.card.cartonLabel', {
                count: product.pieces_per_carton,
                price: formatTzs(product.carton_price_tzs as number),
              })}
            </div>
          )}
        </div>
      </button>
      <div className="product-card-actions">
        <button className="btn btn-primary" onClick={() => onAddToCart(product)}>
          {t('home.card.addToCart')}
        </button>
      </div>
    </div>
  );
}

export default function StoreHome({ navigate }: { navigate: (path: string) => void }) {
  const { addItem } = useCart();
  const { t } = useLanguage();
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
        <h1 className="hero-title">{t('home.hero.title')}</h1>
        <p className="hero-sub">{t('home.hero.sub')}</p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          {t('home.hero.shopNow')}
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">{t('home.products.title')}</h2>
        {error && <p className="notice">{t('home.products.loadError')}</p>}
        {!error && !products && <p className="notice">{t('home.products.loading')}</p>}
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
        <h2 className="section-title">{t('home.about.title')}</h2>
        <p>{t('home.about.body')}</p>
      </section>

      <footer className="store-footer">
        <div className="store-footer-grid">
          <div className="store-footer-col store-footer-brand">
            <img src="/brand/logo-yellow.png" alt="Nzei" className="store-footer-logo" />
            <p className="store-footer-tagline">Asili ya Ladha</p>
            <p>{t('footer.brandLine')}</p>
          </div>

          <div className="store-footer-col">
            <h3>{t('footer.getInTouch')}</h3>
            <p>{t('footer.callUs')}</p>
            <p>
              <a href={SUPPORT_PHONE_HREF} className="store-footer-phone">
                {SUPPORT_PHONE}
              </a>
            </p>
            <button className="link-button" onClick={() => navigate('/cart')}>
              {t('footer.viewCart')}
            </button>
          </div>

          <div className="store-footer-col">
            <h3>{t('footer.delivery')}</h3>
            <p>{t('footer.deliveryFree')}</p>
            <p>{t('footer.deliveryArea')}</p>
          </div>

          <div className="store-footer-col">
            <h3>{t('footer.payment')}</h3>
            <p>{t('footer.paymentMethods')}</p>
            <p>{t('footer.paymentChoice')}</p>
          </div>
        </div>
        <div className="store-footer-bottom">© {new Date().getFullYear()} Nzei. {t('footer.rights')}</div>
      </footer>
    </div>
  );
}
