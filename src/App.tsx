import { useEffect, useState } from 'react';
import { fetchDistributorStats } from './lib/api';
import type { DistributorStats } from './lib/api';

function useTokenFromPath(): string | null {
  const match = window.location.pathname.match(/^\/d\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function PublicHome() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Patrick Group</div>
        <p className="notice">
          This page is private. If you're a <strong>Patrick Group</strong> distributor, use the
          personal link you were given to view your delivery ranking.
        </p>
      </div>
    </div>
  );
}

function NotFoundCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Patrick Group</div>
        <p className="notice">
          This link isn't valid. Check that you copied the full URL, or ask Patrick Group for
          your link again.
        </p>
      </div>
    </div>
  );
}

function ErrorCard() {
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Patrick Group</div>
        <p className="notice">Something went wrong loading your stats. Please try again shortly.</p>
      </div>
    </div>
  );
}

function gapMessage(stats: DistributorStats): string {
  if (stats.gapAbove === null) return "You're currently #1 — no one ranks above you.";
  if (stats.gapAbove === 0) return "You're tied with the distributor ranked just above you.";
  const deliveries = stats.gapAbove === 1 ? 'delivery' : 'deliveries';
  return `${stats.gapAbove} ${deliveries} behind the distributor ranked just above you.`;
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
  if (state.status === 'not-found') return <NotFoundCard />;
  if (state.status === 'error') return <ErrorCard />;

  const { stats } = state;
  return (
    <div className="page">
      <div className="card">
        <div className="brand">Patrick Group</div>
        <h1 className="dist-name">{stats.name}</h1>
        <p className="dist-sub">Distributor ranking</p>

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

export default function App() {
  const token = useTokenFromPath();
  if (!token) return <PublicHome />;
  return <DistributorPage token={token} />;
}
