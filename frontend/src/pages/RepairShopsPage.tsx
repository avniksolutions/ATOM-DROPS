import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, MapPin, Wrench } from 'lucide-react';
import { SelectInput } from '../components/FormField';
import { errorInfo } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LanguageContext';
import { districts, handles, repairExpertise } from '../data/bangladesh';
import { useRepairShops } from '../hooks/useRepairs';

export default function RepairShopsPage() {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const shops = useRepairShops();
  const district = params.get('district') ?? '';
  const expertise = params.get('expertise') ?? '';
  const set = (k: string, v: string) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (v) next.set(k, v);
    else next.delete(k);
    return next;
  }, { replace: true });

  const list = (shops.data ?? []).filter((s) => (!district || s.district === district) && handles(s.expertise, expertise));
  const canRequest = !user || user.role === 'CUSTOMER';

  return (
    <section className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      <div className="gradient-primary rounded-2xl p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold">{t('repair.title')}</h1>
          <p className="mt-2 text-white/85 text-sm">{t('rp.how')}</p>
        </div>
        {canRequest && <Link to="/repairs/new" className="bg-white text-blue-brand rounded-[10px] px-5 py-3 text-sm font-semibold inline-flex items-center gap-2"><Wrench size={16} /> {t('repair.request')}</Link>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-navy-brand mr-auto">{t('rp.shops')}</h2>
        <div className="w-full sm:w-56">
          <SelectInput className="!text-slate-800" value={expertise} onChange={(e) => set('expertise', e.target.value)} aria-label={t('rp.allSkills')}>
            <option value="">{t('rp.allSkills')}</option>
            {repairExpertise.slice(0, -1).map((x) => <option key={x}>{x}</option>)}
          </SelectInput>
        </div>
        <div className="w-full sm:w-48">
          <SelectInput className="!text-slate-800" value={district} onChange={(e) => set('district', e.target.value)} aria-label={t('auth.district')}>
            <option value="">{t('mp.allBangladesh')}</option>
            {districts.map((d) => <option key={d}>{d}</option>)}
          </SelectInput>
        </div>
      </div>

      {shops.isLoading && <p className="py-16 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></p>}
      {shops.isError && (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-4">
          <p>{tx(`err.${errorInfo(shops.error).code}`, t('err.SERVER_ERROR'))}</p>
          <button onClick={() => shops.refetch()} className="btn-secondary">{t('mp.retry')}</button>
        </div>
      )}
      {shops.data && list.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-14 px-4 text-center">
          <Wrench size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('rp.noShops')}</p>
        </div>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((s) => (
          <article key={s.id} className="bg-white rounded-2xl border border-slate-100 p-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl gradient-primary text-white grid place-items-center shrink-0"><Wrench size={19} /></span>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-800 break-words">{s.name}</h3>
                {s.expertise && <p className="text-xs text-slate-500">{s.expertise}</p>}
              </div>
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              {s.district && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {s.district}</span>}
              <span className="inline-flex items-center gap-1"><CheckCircle2 size={13} className="text-teal-brand" /> {s.completed} {t('rp.completed')}</span>
            </p>
            {canRequest && <Link to={`/repairs/new?shop=${s.id}`} className="btn-secondary justify-center mt-auto">{t('rp.askShop')}</Link>}
          </article>
        ))}
      </div>
    </section>
  );
}
