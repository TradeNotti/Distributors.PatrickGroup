import { useEffect, useState } from 'react';
import { useCart } from '../cart/CartContext';
import { fetchProducts, formatTzs } from '../lib/store-api';
import type { Product } from '../lib/store-api';

const SUPPORT_PHONE = '+255 747 071 214';
const SUPPORT_PHONE_HREF = 'tel:+255747071214';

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
          <img src={product.image_path} alt={`${product.name} - lita ${product.size_liters}`} />
        ) : (
          <div className="product-card-placeholder">
            <span>{product.size_liters}L</span>
            <small>Picha inakuja hivi karibuni</small>
          </div>
        )}
      </div>
      <div className="product-card-body">
        <div className="product-card-name">{product.name}</div>
        <div className="product-card-size">Galoni ya lita {product.size_liters}</div>
        <div className="product-card-price">{formatTzs(product.price_tzs)}</div>
        <button className="btn btn-primary" onClick={handleAdd}>
          {added ? 'Imeongezwa' : 'Ongeza kwenye Kikapu'}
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
        <h1 className="hero-title">Mafuta safi ya alizeti, kutoka Tanzania hadi jikoni kwako.</h1>
        <p className="hero-sub">
          Usafirishaji wa bure, siku inayofuata, ndani ya Dar es Salaam. Malipo yanafanyika papo hapo unapoagiza,
          kwa njia ya pesa za simu.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>
          Nunua sasa
        </button>
      </section>

      <section id="shop" className="product-section">
        <h2 className="section-title">Mafuta Yetu</h2>
        {error && <p className="notice">Imeshindwa kupakia bidhaa kwa sasa. Tafadhali jaribu tena baadaye.</p>}
        {!error && !products && <p className="notice">Inapakia…</p>}
        {products && (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="about-section">
        <h2 className="section-title">Imejengwa kwa Ubora wa Asili</h2>
        <p>
          Nzei ni chapa ya mafuta ya kupikia ya alizeti kutoka Tanzania, iliyojengwa kwa misingi ya ubora wa asili,
          upishi wenye afya, ladha ya kufurahisha, na joto la maisha ya familia.
        </p>
      </section>

      <footer className="store-footer">
        <div className="store-footer-grid">
          <div className="store-footer-col store-footer-brand">
            <img src="/brand/logo-yellow.png" alt="Nzei" className="store-footer-logo" />
            <p className="store-footer-tagline">Asili ya Ladha</p>
            <p>Mafuta safi ya kupikia ya alizeti kutoka Tanzania.</p>
          </div>

          <div className="store-footer-col">
            <h3>Huduma kwa Wateja</h3>
            <p>
              Piga simu: <a href={SUPPORT_PHONE_HREF}>{SUPPORT_PHONE}</a>
            </p>
            <button className="link-button" onClick={() => navigate('/cart')}>
              Angalia kikapu
            </button>
          </div>

          <div className="store-footer-col">
            <h3>Usafirishaji</h3>
            <p>Bure, siku inayofuata.</p>
            <p>Ndani ya Dar es Salaam pekee.</p>
          </div>

          <div className="store-footer-col">
            <h3>Malipo</h3>
            <p>M-Pesa, Tigo Pesa, Airtel Money.</p>
            <p>Yanafanyika wakati wa kuagiza.</p>
          </div>
        </div>
        <div className="store-footer-bottom">© {new Date().getFullYear()} Nzei. Haki zote zimehifadhiwa.</div>
      </footer>
    </div>
  );
}
