import { useEffect, useState } from 'react';
import { useCart } from '../cart/CartContext';
import { useLanguage } from '../lib/i18n';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product, UnitType } from '../lib/store-api';
import QuantitySheet from './QuantitySheet';

export default function ProductDetail({ slug, navigate }: { slug: string; navigate: (path: string) => void }) {
  const { addItem } = useCart();
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">{t('pdp.loadError')}</p>
        </div>
      </div>
    );
  }
  if (!products) return null;

  const product = products.find((p) => p.slug === slug);
  if (!product) {
    return (
      <div className="store-page">
        <div className="cart-page">
          <p className="notice">{t('pdp.notFound')}</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            {t('pdp.backToShop')}
          </button>
        </div>
      </div>
    );
  }

  const siblings = products.filter((p) => p.name === product.name).sort((a, b) => a.size_liters - b.size_liters);
  const hasCarton = product.carton_price_tzs != null && product.pieces_per_carton > 1;

  function handleAdd(unitType: UnitType, quantity: number) {
    addItem(product!, unitType, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="store-page">
      <div className="pdp-page">
        <button className="back-link" onClick={() => navigate('/')}>
          ← {t('pdp.backToShop')}
        </button>

        <div className="pdp-image">
          {product.image_path ? (
            <img src={product.image_path} alt={`${product.name} - ${product.size_liters}L`} />
          ) : (
            <div className="product-card-placeholder">
              <span>{product.size_liters}L</span>
              <small>{t('home.placeholder.comingSoon')}</small>
            </div>
          )}
        </div>

        <h1 className="pdp-name">{product.name}</h1>

        {siblings.length > 1 && (
          <div className="size-pills">
            {siblings.map((s) => (
              <button
                key={s.slug}
                type="button"
                className={`size-pill${s.slug === product.slug ? ' size-pill-selected' : ''}`}
                onClick={() => navigate(`/product/${s.slug}`)}
              >
                {s.size_liters}L
              </button>
            ))}
          </div>
        )}

        <div className="pdp-pricing">
          <div className="pdp-price-piece">
            {formatTzs(product.price_tzs)} <span className="pdp-price-unit">{t('home.card.perPiece')}</span>
          </div>
          {hasCarton && (
            <div className="pdp-price-carton">
              {t('pdp.stockingUp', {
                count: product.pieces_per_carton,
                price: formatTzs(product.carton_price_tzs as number),
              })}
            </div>
          )}
        </div>

        <button className="btn btn-primary btn-lg" onClick={() => setSheetOpen(true)}>
          {added ? t('pdp.addedToCart') : t('pdp.addToCart')}
        </button>

        <section className="pdp-section">
          <h2 className="section-title-sm">{t('pdp.description')}</h2>
          <p>{t('pdp.descriptionBody')}</p>
        </section>

        <section className="pdp-section">
          <h2 className="section-title-sm">{t('pdp.technicalDetails')}</h2>
          <table className="tech-table">
            <tbody>
              <tr>
                <td>{t('pdp.size')}</td>
                <td>{product.size_liters}L</td>
              </tr>
              <tr>
                <td>{t('pdp.piecesPerCarton')}</td>
                <td>{product.pieces_per_carton}</td>
              </tr>
              <tr>
                <td>{t('pdp.pricePerPiece')}</td>
                <td>{formatTzs(product.price_tzs)}</td>
              </tr>
              {hasCarton && (
                <tr>
                  <td>{t('pdp.pricePerCarton')}</td>
                  <td>{formatTzs(product.carton_price_tzs as number)}</td>
                </tr>
              )}
              <tr>
                <td>{t('pdp.minimumOrder')}</td>
                <td>
                  {product.pieces_per_carton === 1
                    ? t('pdp.minimumOrderOne')
                    : t('pdp.minimumOrderMany', { count: product.pieces_per_carton })}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {sheetOpen && <QuantitySheet product={product} onClose={() => setSheetOpen(false)} onAdd={handleAdd} />}
    </div>
  );
}
