export const categories = [
  'SMARTPHONES', 'LAPTOPS', 'TABLETS', 'CAMERAS', 'GAMING', 'ELECTRONICS', 'HOME_APPLIANCES', 'FURNITURE', 'MOTORCYCLES', 'OTHER',
] as const;
export const conditions = ['EXCELLENT', 'GOOD', 'FAIR'] as const;

export type Category = (typeof categories)[number];
export type Condition = (typeof conditions)[number];
export type ProductStatus = 'DRAFT' | 'PUBLISHED';

export interface ProductSummary {
  id: number;
  name: string;
  category: Category;
  price: number;
  originalPrice: number | null;
  condition: Condition;
  refurbished: boolean;
  stock: number;
  district: string;
  status: ProductStatus;
  /** Hidden from the marketplace by an admin. */
  hidden: boolean;
  image: string | null;
  shopName: string;
  createdAt: string;
}

export interface ProductImage { id: number; url: string }
export interface Spec { label: string; value: string }

export interface ProductDetail extends Omit<ProductSummary, 'image' | 'shopName' | 'hidden'> {
  brand: string | null;
  description: string;
  conditionNotes: string | null;
  warrantyMonths: number;
  specs: Spec[];
  images: ProductImage[];
  shop: { id: number; name: string; memberSince: string };
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  category: Category;
  brand?: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: Condition;
  conditionNotes?: string;
  refurbished: boolean;
  warrantyMonths: number;
  stock: number;
  district: string;
  specs: Spec[];
}

export interface Page<T> { items: T[]; page: number; totalPages: number; total: number }

export interface SellerDashboard {
  published: number;
  drafts: number;
  units: number;
  inventoryValue: number;
  lowStock: number;
  outOfStock: number;
  categories: { category: Category; products: number; units: number }[];
  lowStockItems: ProductSummary[];
  recent: ProductSummary[];
}

export const formatTaka = (n: number) => '৳' + n.toLocaleString('en-IN');
