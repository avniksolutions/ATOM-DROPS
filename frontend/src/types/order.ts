export const orderSteps = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED'] as const;
export type OrderStatus = (typeof orderSteps)[number] | 'CANCELLED';

/** The most of one product a customer can order; the backend enforces the same limit. */
export const MAX_QUANTITY = 10;

export interface CartLine {
  productId: number;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  /** 0 when the product can no longer be bought. */
  maxQuantity: number;
  shopId: number;
  shopName: string;
}

export interface Cart { items: CartLine[]; count: number; total: number }

export interface Order {
  id: number;
  number: string;
  checkoutId: string;
  status: OrderStatus;
  paymentStatus: 'PROCESSING' | 'PAID';
  total: number;
  shopName: string;
  recipientName: string;
  phone: string;
  address: string;
  district: string;
  note: string | null;
  items: { productId: number | null; name: string; image: string | null; unitPrice: number; quantity: number }[];
  createdAt: string;
}

export interface Checkout { checkoutId: string; total: number; orders: Order[] }

export interface CheckoutInput {
  recipientName: string;
  phone: string;
  address: string;
  district: string;
  note?: string;
  expectedTotal: number;
}

/** Lines that must be changed before the cart can be ordered. */
export const blocked = (l: CartLine) => l.quantity > l.maxQuantity;
