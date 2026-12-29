import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Construction, ShoppingBag, Store, Wrench } from 'lucide-react';
import { orderApi } from '../../api/orders';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka } from '../../types/product';

/** Temporary landing page for each role until the full dashboards are built. */
export default function DashboardHomePage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  if (!user) return null;

  const Icon = user.role === 'SELLER' ? Store : user.role === 'REPAIRER' ? Wrench : ShoppingBag;
  const roleKey = user.role === 'SELLER' ? 'auth.seller' : user.role === 'REPAIRER' ? 'auth.repairer' : 'auth.customer';
  const rows: [string, string | null][] = [
    [t('auth.email'), user.email],
    [t('auth.phone'), user.phone],
    [t('dash.role'), t(roleKey)],
    [t('status.business'), user.businessName],
    [t('auth.district'), user.district],
    [t('dash.joined'), new Date(user.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')],
  ];

  return (
    <section className="max-w-5xl mx-auto px-4 py-12 space-y-6">
      <div className="gradient-primary rounded-2xl p-8 text-white flex items-center gap-5">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-16 h-16 rounded-2xl object-cover border-2 border-white/40" />
        ) : (
          <span className="w-16 h-16 rounded-2xl bg-white/15 grid place-items-center"><Icon size={30} /></span>
        )}
        <div>
          <p className="text-white/70 text-sm">{t('dash.welcome')},</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{user.fullName}</h1>
          <span className="inline-block mt-2 text-xs font-semibold bg-white/20 rounded-full px-3 py-1">{t(roleKey)}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-[2fr_3fr] gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h2 className="font-bold text-navy-brand mb-4">{t('dash.profile')}</h2>
          <dl className="space-y-3 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-50 pb-2">
                <dt className="text-slate-400">{k}</dt>
                <dd className="font-medium text-slate-700 text-right break-all">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {user.role === 'CUSTOMER' ? <RecentOrders /> : <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-6 grid place-items-center text-center">
          <div className="space-y-3">
            <Construction size={36} className="mx-auto text-blue-brand" />
            <p className="text-slate-500 text-sm max-w-xs">{t('dash.soon')}</p>
            <Link to="/marketplace" className="btn-secondary">{t('status.browse')}</Link>
          </div>
        </div>}
      </div>
    </section>
  );
}

function RecentOrders() {
  const { t } = useLang();
  const { data, isError } = useQuery({ queryKey: ['orders'], queryFn: orderApi.mine });
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-navy-brand">{t('ord.recent')}</h2>
        <Link to="/orders" className="text-sm font-semibold text-blue-brand">{t('ord.viewAll')}</Link>
      </div>
      {isError && <p className="mt-4 text-sm text-red-600">{t('err.SERVER_ERROR')}</p>}
      {data?.length === 0 && (
        <div className="py-8 text-center space-y-4">
          <p className="text-sm text-slate-500">{t('ord.empty')}</p>
          <Link to="/marketplace" className="btn-secondary">{t('status.browse')}</Link>
        </div>
      )}
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {data?.slice(0, 5).map((o) => (
          <li key={o.id} className="flex items-center gap-3 py-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-800">{o.number}</p>
              <p className="text-xs text-slate-500 truncate">{o.items.map((i) => i.name).join(', ')}</p>
            </div>
            <span className="text-xs text-slate-600">{t(`os.${o.status}`)}</span>
            <span className="font-bold text-blue-brand">{formatTaka(o.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
