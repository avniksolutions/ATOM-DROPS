import { api } from './client';
import type { Repair, RepairInput, RepairShop, RepairStatus } from '../types/repair';

export const repairApi = {
  shops: async () => (await api.get<RepairShop[]>('/repair-shops')).data,
  mine: async () => (await api.get<Repair[]>('/customer/repairs')).data,
  create: async (body: RepairInput) => (await api.post<Repair>('/customer/repairs', body)).data,
  addImage: async (id: number, file: Blob) => {
    const form = new FormData();
    form.append('file', file, 'photo.jpg');
    return (await api.post<Repair>(`/customer/repairs/${id}/images`, form)).data;
  },
  accept: async (id: number, quoteId: number, expectedPrice: number) => (await api.post<Repair>(`/customer/repairs/${id}/accept`, { quoteId, expectedPrice })).data,
  cancel: async (id: number) => (await api.post<Repair>(`/customer/repairs/${id}/cancel`)).data,
};

export const repairerApi = {
  open: async () => (await api.get<Repair[]>('/repairer/repairs/open')).data,
  jobs: async () => (await api.get<Repair[]>('/repairer/repairs')).data,
  quote: async (id: number, body: { price: number; days: number; message?: string }) => (await api.put<Repair>(`/repairer/repairs/${id}/quote`, body)).data,
  setStatus: async (id: number, status: RepairStatus, note?: string) => (await api.patch<Repair>(`/repairer/repairs/${id}/status`, { status, note })).data,
};
