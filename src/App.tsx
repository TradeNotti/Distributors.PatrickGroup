import { useCallback, useEffect, useState } from 'react';
import { fetchDistributorStats } from './lib/api';
import type { DistributorStats } from './lib/api';
import { CartProvider, useCart } from './cart/CartContext';
import { LanguageProvider, useLanguage } from './lib/i18n';
import type { Lang } from './lib/i18n';
import StoreHome from './store/StoreHome';
import ProductDetail from './store/ProductDetail';
import Cart from './store/Cart';
import Checkout from './store/Checkout';
import OrderConfirmation from './store/OrderConfirmation';

function useRouter(): [string, (path: string) => void] {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: string) => {
    window.history.pushState(null, '', next);
    setPath(next);
    window.scrollTo(0, 0);
  }, []);

  return [path, navigate];
}

function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  const options: Lang[] = ['en', 'sw'];
  return (
    <div className="lang-toggle">
      {options.map((l) => (
        <button
          key={l}
          type="button"
          className={`lang-toggle-option${lang === l ? ' lang-toggle-selected' : ''}`}
          onClick={() => setLang(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function NotFoundCard() {
  const { t } = useLanguage();
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Nzei</div>
        <p className="notice">{t('ranking.notFoundPage')}</p>
      </div>
    </div>
  );
}

function InvalidLinkCard() {
  const { t } = useLanguage();
  return (
    <div className="page">
      <div className="card">
        <LanguageToggle />
        <div className="brand">Nzei</div>
        <p className="notice">{t('ranking.invalidLink')}</p>
      </div>
    </div>
  );
}

function ErrorCard() {
  const { t } = useLanguage();
  return (
    <div className="page">
      <div className="card">
        <LanguageToggle />
        <div className="brand">Nzei</div>
        <p className="notice">{t('ranking.loadError')}</p>
      </div>
    </div>
  );
}

function gapMessage(stats: DistributorStats, t: (key: string, vars?: Record<string, string | number>) => string): string {
  if (stats.gapAbove === null) return t('ranking.rank1');
  if (stats.gapAbove === 0) return t('ranking.tied');
  if (stats.gapAbove === 1) return t('ranking.behindOne');
  return t('ranking.behindMany', { count: stats.gapAbove });
}

function DistributorPage({ token }: { token: string }) {
  const { t } = useLanguage();
  const [state, setState] = useState<
    { status: 'loading' } | { status: 'not-found' } | { status: 'error' } | { status: 'ready'; stats: DistributorStats }
  >({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    fetchDistributorStats(token)
      .then((stats) => {
        if (cancelled) return;
        setState(stats ? { status: 'ready', stats } : { status: 'not-found' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state.status === 'loading') return null;
  if (state.status === 'not-found') return <InvalidLinkCard />;
  if (state.status === 'error') return <ErrorCard />;

  const { stats } = state;
  return (
    <div className="page">
      <div className="card">
        <LanguageToggle />
        <div className="brand">Nzei</div>
        <h1 className="dist-name">{stats.name}</h1>
        <p className="dist-sub">{t('ranking.subtitle')}</p>

        <div className="stat-count">{stats.deliveryCount}</div>
        <div className="stat-count-label">{t('ranking.deliveriesRecorded')}</div>

        <div className="rank-row">
          <span className="rank-value">
            #{stats.rank} <span className="rank-total">{t('ranking.of')} {stats.total}</span>
          </span>
        </div>

        {stats.rank === 1 ? (
          <p className="lede-line">{gapMessage(stats, t)}</p>
        ) : (
          <p className="gap-line">{gapMessage(stats, t)}</p>
        )}
      </div>
    </div>
  );
}

function StoreHeader({ navigate }: { navigate: (path: string) => void }) {
  const { itemCount } = useCart();
  const { t } = useLanguage();
  return (
    <header className="store-header">
      <button className="store-header-logo" onClick={() => navigate('/')}>
        <img src="/brand/logo-green.png" alt="Nzei" />
        <span className="store-header-tagline">Asili ya Ladha</span>
      </button>
      <div className="store-header-actions">
        <LanguageToggle />
        <button className="store-header-cart" onClick={() => navigate('/cart')}>
          {t('header.cart')}{itemCount > 0 ? ` (${itemCount})` : ''}
        </button>
      </div>
    </header>
  );
}

function StoreRoutes({ path, navigate }: { path: string; navigate: (path: string) => void }) {
  const orderMatch = path.match(/^\/order\/([^/]+)\/?$/);
  const productMatch = path.match(/^\/product\/([^/]+)\/?$/);

  return (
    <>
      <StoreHeader navigate={navigate} />
      {path === '/cart' ? (
        <Cart navigate={navigate} />
      ) : path === '/checkout' ? (
        <Checkout navigate={navigate} />
      ) : orderMatch ? (
        <OrderConfirmation token={decodeURIComponent(orderMatch[1])} navigate={navigate} />
      ) : productMatch ? (
        <ProductDetail slug={decodeURIComponent(productMatch[1])} navigate={navigate} />
      ) : path === '/' ? (
        <StoreHome navigate={navigate} />
      ) : (
        <NotFoundCard />
      )}
    </>
  );
}

export default function App() {
  const [path, navigate] = useRouter();
  const distributorMatch = path.match(/^\/d\/([^/]+)\/?$/);

  return (
    <LanguageProvider>
      {distributorMatch ? (
        <DistributorPage token={decodeURIComponent(distributorMatch[1])} />
      ) : (
        <CartProvider>
          <StoreRoutes path={path} navigate={navigate} />
        </CartProvider>
      )}
    </LanguageProvider>
  );
}
