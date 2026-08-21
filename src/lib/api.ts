export type DistributorStats = {
  name: string;
  deliveryCount: number;
  rank: number;
  total: number;
  /** Deliveries behind the distributor ranked just above; null if already #1. */
  gapAbove: number | null;
};

/** Returns null for a missing/invalid token (404) — never throws for that case. */
export async function fetchDistributorStats(token: string): Promise<DistributorStats | null> {
  const res = await fetch(`/api/distributor?token=${encodeURIComponent(token)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}
