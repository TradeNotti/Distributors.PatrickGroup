import { useCallback, useEffect, useState } from 'react';
import { fetchDistributorStats } from './lib/api';
import type { DistributorStats } from './lib/api';
import { CartProvider, useCart } from './cart/CartContext';
import StoreHome from './store/StoreHome';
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

function NotFoundCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Nzei</div>
        <p className="notice">Ukurasa huu haupo.</p>
      </div>
    </div>
  );
}

function InvalidLinkCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Nzei</div>
        <p className="notice">
          Kiungo hiki si sahihi. Hakikisha umenakili URL nzima, au muulize Nzei akupe kiungo chako
          tena.
        </p>
      </div>
    </div>
  );
}

function ErrorCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Nzei</div>
        <p className="notice">Hitilafu imetokea wakati wa kupakia takwimu zako. Tafadhali jaribu tena baadaye.</p>
      </div>
    </div>
  );
}

function gapMessage(stats: DistributorStats): string {
  if (stats.gapAbove === null) return 'Kwa sasa upo nafasi ya #1 — hakuna aliye juu yako.';
  if (stats.gapAbove === 0) return 'Uko sawa na msambazaji aliye juu yako moja kwa moja.';
  return `Uko nyuma kwa usafirishaji ${stats.gapAbove} wa msambazaji aliye juu yako.`;
}

function DistributorPage({ token }: { token: string }) {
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
        <div className="brand">Nzei</div>
        <h1 className="dist-name">{stats.name}</h1>
        <p className="dist-sub">Nafasi ya msambazaji</p>

        <div className="stat-count">{stats.deliveryCount}</div>
        <div className="stat-count-label">usafirishaji uliorekodiwa</div>

        <div className="rank-row">
          <span className="rank-value">
            #{stats.rank} <span className="rank-total">kati ya {stats.total}</span>
          </span>
        </div>

        {stats.rank === 1 ? (
          <p className="lede-line">{gapMessage(stats)}</p>
        ) : (
          <p className="gap-line">{gapMessage(stats)}</p>
        )}
      </div>
    </div>
  );
}

function StoreHeader({ navigate }: { navigate: (path: string) => void }) {
  const { itemCount } = useCart();
  return (
    <header className="store-header">
      <button className="store-header-logo" onClick={() => navigate('/')}>
        <img src="/brand/logo-green.png" alt="Nzei" />
        <span className="store-header-tagline">Asili ya Ladha</span>
      </button>
      <button className="store-header-cart" onClick={() => navigate('/cart')}>
        Kikapu{itemCount > 0 ? ` (${itemCount})` : ''}
      </button>
    </header>
  );
}

function StoreRoutes({ path, navigate }: { path: string; navigate: (path: string) => void }) {
  const orderMatch = path.match(/^\/order\/([^/]+)\/?$/);

  return (
    <>
      <StoreHeader navigate={navigate} />
      {path === '/cart' ? (
        <Cart navigate={navigate} />
      ) : path === '/checkout' ? (
        <Checkout navigate={navigate} />
      ) : orderMatch ? (
        <OrderConfirmation orderId={decodeURIComponent(orderMatch[1])} navigate={navigate} />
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

  if (distributorMatch) {
    return <DistributorPage token={decodeURIComponent(distributorMatch[1])} />;
  }

  return (
    <CartProvider>
      <StoreRoutes path={path} navigate={navigate} />
    </CartProvider>
  );
}
