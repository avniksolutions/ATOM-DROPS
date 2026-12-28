import { api } from './client';
import type { Category, Page, ProductDetail, ProductInput, ProductStatus, ProductSummary, SellerDashboard } from '../types/product';

export const marketApi = {
  search: async (params: Record<string, string | number | undefined>) => (await api.get<Page<ProductSummary>>('/products', { params })).data,
  get: async (id: string) => (await api.get<ProductDetail>(`/products/${id}`)).data,
  similar: async (id: string) => (await api.get<ProductSummary[]>(`/products/${id}/similar`)).data,
  categories: async () => (await api.get<Partial<Record<Category, number>>>('/products/categories')).data,
};

export const sellerApi = {
  dashboard: async () => (await api.get<SellerDashboard>('/seller/dashboard')).data,
  list: async () => (await api.get<ProductSummary[]>('/seller/products')).data,
  get: async (id: string) => (await api.get<ProductDetail>(`/seller/products/${id}`)).data,
  create: async (body: ProductInput) => (await api.post<ProductDetail>('/seller/products', body)).data,
  update: async (id: number, body: ProductInput) => (await api.put<ProductDetail>(`/seller/products/${id}`, body)).data,
  setStatus: async (id: number, status: ProductStatus) => (await api.patch<ProductDetail>(`/seller/products/${id}/status`, { status })).data,
  setStock: async (id: number, stock: number) => (await api.patch<ProductDetail>(`/seller/products/${id}/stock`, { stock })).data,
  remove: async (id: number) => { await api.delete(`/seller/products/${id}`); },
  addImage: async (id: number, file: Blob) => {
    const form = new FormData();
    form.append('file', file, 'photo.jpg');
    return (await api.post<ProductDetail>(`/seller/products/${id}/images`, form)).data;
  },
  removeImage: async (id: number, imageId: number) => (await api.delete<ProductDetail>(`/seller/products/${id}/images/${imageId}`)).data,
  makeCover: async (id: number, imageId: number) => (await api.post<ProductDetail>(`/seller/products/${id}/images/${imageId}/cover`)).data,
};

/** Shrinks a photo to at most 1600px as JPEG, so phone photos upload quickly and stay under the 5 MB limit. */
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('image'))), 'image/jpeg', 0.85));
}
