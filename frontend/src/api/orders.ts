import { api } from './client';
import type { Cart, Checkout, CheckoutInput, Order, OrderStatus } from '../types/order';

export const cartApi = {
  get: async () => (await api.get<Cart>('/customer/cart')).data,
  add: async (productId: number, quantity: number) => (await api.post<Cart>('/customer/cart/items', { productId, quantity })).data,
  setQuantity: async (productId: number, quantity: number) => (await api.put<Cart>(`/customer/cart/items/${productId}`, { quantity })).data,
  remove: async (productId: number) => (await api.delete<Cart>(`/customer/cart/items/${productId}`)).data,
};

export const orderApi = {
  place: async (body: CheckoutInput) => (await api.post<Checkout>('/customer/orders', body)).data,
  mine: async () => (await api.get<Order[]>('/customer/orders')).data,
  checkout: async (id: string) => (await api.get<Checkout>(`/customer/checkouts/${id}`)).data,
  cancel: async (id: number) => (await api.post<Order>(`/customer/orders/${id}/cancel`)).data,
};

export const sellerOrderApi = {
  list: async () => (await api.get<Order[]>('/seller/orders')).data,
  setStatus: async (id: number, status: OrderStatus) => (await api.patch<Order>(`/seller/orders/${id}/status`, { status })).data,
};
