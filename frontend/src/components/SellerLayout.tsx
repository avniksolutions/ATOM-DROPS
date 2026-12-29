import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, LayoutDashboard, Package, PlusCircle } from 'lucide-react';
import { sellerOrderApi } from '../api/orders';
import { useLang } from '../contexts/LanguageContext';
import DashboardLayout from './DashboardLayout';

export default function SellerLayout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const orders = useQuery({ queryKey: ['seller', 'orders'], queryFn: sellerOrderApi.list });
  return (
    <DashboardLayout links={[
      { to: '/dashboard/seller', icon: LayoutDashboard, label: t('sl.dashboard') },
      { to: '/dashboard/seller/orders', icon: ClipboardList, label: t('sl.orders'), badge: orders.data?.filter((o) => o.status === 'PENDING').length },
      { to: '/dashboard/seller/products', icon: Package, label: t('sl.products') },
      { to: '/dashboard/seller/products/new', icon: PlusCircle, label: t('sl.add') },
    ]}>
      {children}
    </DashboardLayout>
  );
}
