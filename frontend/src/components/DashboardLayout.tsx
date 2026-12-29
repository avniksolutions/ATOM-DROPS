import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Navbar from './Navbar';

export interface SideLink { to: string; icon: LucideIcon; label: string; badge?: number }

/** Sidebar layout shared by the seller and repairer dashboards. */
export default function DashboardLayout({ links, children }: { links: SideLink[]; children: ReactNode }) {
  const { user } = useAuth();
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
            {links.map(({ to, icon: Icon, label, badge }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `sidebar-link whitespace-nowrap ${isActive ? 'active' : ''}`}>
                <Icon size={17} /> {label}
                {!!badge && <span className="badge badge-warning ml-auto">{badge}</span>}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
