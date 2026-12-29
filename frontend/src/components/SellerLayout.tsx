import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, LayoutDashboard, Package, PlusCircle } from 'lucide-react';
import { sellerOrderApi } from '../api/orders';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LanguageContext';
import Navbar from './Navbar';

const links = [
  { to: '/dashboard/seller', icon: LayoutDashboard, key: 'sl.dashboard' },
  { to: '/dashboard/seller/orders', icon: ClipboardList, key: 'sl.orders' },
  { to: '/dashboard/seller/products', icon: Package, key: 'sl.products' },
  { to: '/dashboard/seller/products/new', icon: PlusCircle, key: 'sl.add' },
] as const;

export default function SellerLayout({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const { user } = useAuth();
  const orders = useQuery({ queryKey: ['seller', 'orders'], queryFn: sellerOrderApi.list });
  const waiting = orders.data?.filter((o) => o.status === 'PENDING').length ?? 0;
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)] gap-6 items-start content-start">
        <aside className="lg:sticky lg:top-22 bg-white rounded-2xl border border-slate-100 p-3">
          <div className="hidden lg:block px-3 pt-2 pb-3 mb-2 border-b border-slate-100">
            <p className="font-bold text-navy-brand truncate">{user?.businessName}</p>
            <p className="text-xs text-slate-500">{user?.district}</p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto">
            {links.map(({ to, icon: Icon, key }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `sidebar-link whitespace-nowrap ${isActive ? 'active' : ''}`}>
                <Icon size={17} /> {t(key)}
                {key === 'sl.orders' && waiting > 0 && <span className="badge badge-warning ml-auto">{waiting}</span>}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
