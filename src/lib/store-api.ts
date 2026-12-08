export type Product = {
  id: number;
  slug: string;
  name: string;
  size_liters: number;
  price_tzs: number;
  pieces_per_carton: number;
  carton_price_tzs: number | null;
  image_path: string | null;
};

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch('/api/products');
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}

export type UnitType = 'piece' | 'carton';

export type PaymentMethod = 'cash' | 'bank_transfer';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash on Delivery',
  bank_transfer: 'Bank Transfer',
};

// Real Patrick Agro bank account — shown to the customer at checkout and on
// their order page whenever they choose Bank Transfer. Never invent or
// change these details.
export const BANK_DETAILS = {
  accountName: 'PATRICK AGRO',
  bankName: 'CRDB Bank',
  accountNumber: '0150515179800',
};

export type PlaceOrderItem = { productId: number; quantity: number; unitType: UnitType };

export type PlaceOrderInput = {
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
  items: PlaceOrderItem[];
};

export type PlaceOrderResult = { accessToken: string; totalTzs: number; createdAt: string };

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

export type OrderStatus = 'placed' | 'confirmed' | 'loaded' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid';

export type OrderItemDetail = {
  productName: string;
  sizeLiters: number;
  unitType: UnitType;
  unitPriceTzs: number;
  quantity: number;
  totalPieces: number;
  subtotalTzs: number;
};

export type OrderDetail = {
  accessToken: string;
  customerName: string;
  phone: string;
  address: string;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  totalTzs: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemDetail[];
};

export async function fetchOrder(token: string): Promise<OrderDetail> {
  const res = await fetch(`/api/order?token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(`request failed (${res.status})`);
  return res.json();
}

export async function cancelOrder(token: string): Promise<void> {
  const res = await fetch('/api/order-cancel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || `request failed (${res.status})`);
  }
}

export function formatTzs(amount: number): string {
  return `TZS ${amount.toLocaleString('en-US')}`;
}
