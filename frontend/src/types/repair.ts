import type { Category } from './product';

export const repairSteps = ['OPEN', 'ACCEPTED', 'IN_REPAIR', 'READY', 'COMPLETED'] as const;
export type RepairStatus = (typeof repairSteps)[number] | 'CANCELLED';

export interface RepairShop {
  id: number;
  name: string;
  district: string | null;
  expertise: string | null;
  completed: number;
  memberSince: string;
}

export interface RepairQuote {
  id: number;
  shopId: number;
  shopName: string;
  shopDistrict: string | null;
  price: number;
  days: number;
  message: string | null;
}

export interface Repair {
  id: number;
  number: string;
  category: Category;
  device: string;
  problem: string;
  district: string;
  status: RepairStatus;
  price: number | null;
  requestedShop: string | null;
  /** The other side's name and phone; null until a quote is accepted. */
  contact: { name: string; phone: string | null } | null;
  images: string[];
  quotes: RepairQuote[];
  events: { status: RepairStatus; note: string | null; createdAt: string }[];
  createdAt: string;
}

export interface RepairInput {
  shopId?: number;
  category: Category;
  device: string;
  problem: string;
  district: string;
  phone: string;
}
