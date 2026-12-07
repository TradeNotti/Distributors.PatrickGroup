export type Product = {
  id: number;
  slug: string;
  name: string;
  size_liters: number;
  price_tzs: number;
  image_path: string | null;
};

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch('/api/products');
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}

export type PaymentProvider = 'mpesa' | 'tigopesa' | 'airtelmoney';

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  mpesa: 'M-Pesa',
  tigopesa: 'Tigo Pesa',
  airtelmoney: 'Airtel Money',
};

export type PlaceOrderInput = {
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  paymentProvider: PaymentProvider;
  items: { productId: number; quantity: number }[];
};

export type PlaceOrderResult = { id: number; totalTzs: number; createdAt: string };

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || `request failed (${res.status})`);
  }
  return res.json();
}

export function formatTzs(amount: number): string {
  return `TZS ${amount.toLocaleString('en-US')}`;
}
