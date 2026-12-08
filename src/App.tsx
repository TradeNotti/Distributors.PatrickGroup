import { useCallback, useEffect, useState } from 'react';
import { fetchDistributorStats } from './lib/api';
import type { DistributorStats } from './lib/api';
import { CartProvider, useCart } from './cart/CartContext';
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

function NotFoundCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Nzei</div>
        <p className="notice">This page doesn't exist.</p>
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
          This link isn't valid. Make sure you copied the full URL, or ask Nzei to send you your link again.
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
        <p className="notice">Something went wrong while loading your stats. Please try again later.</p>
      </div>
    </div>
  );
}

function gapMessage(stats: DistributorStats): string {
  if (stats.gapAbove === null) return "You're currently ranked #1 — no one is ahead of you.";
  if (stats.gapAbove === 0) return "You're tied with the distributor right above you.";
  return `You're behind by ${stats.gapAbove} ${stats.gapAbove === 1 ? 'delivery' : 'deliveries'} from the distributor above you.`;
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
        <p className="dist-sub">Distributor Ranking</p>

        <div className="stat-count">{stats.deliveryCount}</div>
        <div className="stat-count-label">deliveries recorded</div>

        <div className="rank-row">
          <span className="rank-value">
            #{stats.rank} <span className="rank-total">of {stats.total}</span>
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
        Cart{itemCount > 0 ? ` (${itemCount})` : ''}
      </button>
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

  if (distributorMatch) {
    return <DistributorPage token={decodeURIComponent(distributorMatch[1])} />;
  }

  return (
    <CartProvider>
      <StoreRoutes path={path} navigate={navigate} />
    </CartProvider>
  );
}
