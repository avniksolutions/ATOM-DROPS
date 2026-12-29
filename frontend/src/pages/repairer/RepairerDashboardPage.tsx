import { Link } from 'react-router-dom';
import { CheckCircle2, Inbox, PackageCheck, Wallet, Wrench, type LucideIcon } from 'lucide-react';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { RepairBadge } from '../../components/RepairCard';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { useOpenRepairs, useRepairJobs } from '../../hooks/useRepairs';
import { formatTaka } from '../../types/product';
import type { Repair, RepairStatus } from '../../types/repair';

export default function RepairerDashboardPage() {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const open = useOpenRepairs();
  const jobs = useRepairJobs();

  if (open.isLoading || jobs.isLoading) return <FullPageSpinner />;
  if (!open.data || !jobs.data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-4">
        <p>{tx(`err.${errorInfo(open.error ?? jobs.error).code}`, t('err.SERVER_ERROR'))}</p>
        <button onClick={() => { open.refetch(); jobs.refetch(); }} className="btn-secondary">{t('mp.retry')}</button>
      </div>
    );
  }

  const count = (...s: RepairStatus[]) => jobs.data.filter((r) => s.includes(r.status)).length;
  const value = jobs.data.filter((r) => r.status === 'COMPLETED').reduce((sum, r) => sum + (r.price ?? 0), 0);
  const cards: { label: string; value: string | number; icon: LucideIcon; tone: string }[] = [
    { label: t('rr.requests'), value: open.data.length, icon: Inbox, tone: 'bg-amber-50 text-amber-600' },
    { label: t('rr.active'), value: count('ACCEPTED', 'IN_REPAIR'), icon: Wrench, tone: 'bg-blue-50 text-blue-brand' },
    { label: t('rs.READY'), value: count('READY'), icon: PackageCheck, tone: 'bg-cyan-50 text-cyan-700' },
    { label: t('rs.COMPLETED'), value: count('COMPLETED'), icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: t('rr.value'), value: formatTaka(value), icon: Wallet, tone: 'bg-slate-100 text-slate-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="gradient-primary rounded-2xl p-6 text-white">
        <p className="text-white/80 text-sm">{t('dash.welcome')}, {user?.fullName}</p>
        <h1 className="text-2xl font-extrabold break-words">{user?.businessName}</h1>
        {user?.expertise && <p className="mt-1 text-sm text-white/80">{user.expertise}</p>}
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map(({ label, value: v, icon: Icon, tone }) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
            <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${tone}`}><Icon size={20} /></span>
            <div className="min-w-0"><p className="text-lg sm:text-xl font-extrabold text-navy-brand leading-tight break-words">{v}</p><p className="text-xs text-slate-500">{label}</p></div>
          </div>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <Latest title={t('rr.requests')} to="/dashboard/repairer/requests" items={open.data} empty={t('rr.noRequests')} />
        <Latest title={t('rr.jobs')} to="/dashboard/repairer/jobs" items={jobs.data} empty={t('rr.noJobs')} />
      </div>
    </div>
  );
}

function Latest({ title, to, items, empty }: { title: string; to: string; items: Repair[]; empty: string }) {
  const { t } = useLang();
  return (
    <section className="bg-white rounded-2xl border border-slate-100 p-5">
      <div className="flex items-center justify-between"><h2 className="font-bold text-navy-brand">{title}</h2><Link to={to} className="text-sm font-semibold text-blue-brand">{t('ord.viewAll')}</Link></div>
      {items.length === 0 && <p className="mt-3 text-sm text-slate-500">{empty}</p>}
      <ul className="mt-2 divide-y divide-slate-100">
        {items.slice(0, 5).map((r) => (
          <li key={r.id}>
            <Link to={to} className="flex items-center gap-3 py-2.5 group">
              <span className="flex-1 min-w-0"><span className="block truncate text-sm font-medium text-slate-700 group-hover:text-blue-brand">{r.device}</span><span className="text-xs text-slate-500">{r.district}</span></span>
              <RepairBadge status={r.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
