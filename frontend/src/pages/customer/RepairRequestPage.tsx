import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { Field, FormError, SelectInput, TextInput } from '../../components/FormField';
import TextArea from '../../components/TextArea';
import { shrinkImage } from '../../api/products';
import { repairApi } from '../../api/repairs';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { districts, PHONE_REGEX } from '../../data/bangladesh';
import { useRepairShops } from '../../hooks/useRepairs';
import { categories, type Category } from '../../types/product';

const MAX_IMAGES = 3;
const required = ['category', 'device', 'problem', 'district', 'phone'] as const;

export default function RepairRequestPage() {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const shops = useRepairShops();
  const shop = params.get('shop') ?? '';
  const [form, setForm] = useState({ category: '', device: '', problem: '', district: user?.district ?? '', phone: user?.phone ?? '' });
  const [files, setFiles] = useState<{ blob: Blob; url: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Free the preview images when leaving the page.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const field = (k: keyof typeof form) => ({
    id: k,
    value: form[k],
    invalid: !!errors[k],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setForm((old) => ({ ...old, [k]: value }));
      setErrors((old) => ({ ...old, [k]: '' }));
    },
  });

  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const picked = [...(e.target.files ?? [])];
    e.target.value = '';
    setError(null);
    const room = MAX_IMAGES - files.length;
    if (picked.length > room) setError(t('err.TOO_MANY_REPAIR_IMAGES'));
    for (const file of picked.slice(0, room)) {
      try {
        const blob = await shrinkImage(file);
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        setFiles((old) => [...old, { blob, url }]);
      } catch {
        setError(t('err.IMAGE_TYPE'));
      }
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const next: Record<string, string> = {};
    required.forEach((k) => { if (!form[k].trim()) next[k] = t('val.required'); });
    if (!next.phone && !PHONE_REGEX.test(form.phone.trim())) next.phone = t('val.phone');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const created = await repairApi.create({ ...form, phone: form.phone.trim(), category: form.category as Category, shopId: shop ? Number(shop) : undefined });
      let photoError: string | undefined;
      try {
        for (const f of files) await repairApi.addImage(created.id, f.blob);
      } catch {
        photoError = t('rp.photoFailed'); // the request itself is saved, so do not let them send it twice
      }
      qc.invalidateQueries({ queryKey: ['repairs'] });
      navigate('/repairs', { state: { created: true, photoError } });
    } catch (err) {
      const { code, message } = errorInfo(err);
      setError(tx(`err.${code}`, message));
      setBusy(false);
    }
  }

  return (
    <section className="max-w-2xl mx-auto px-4 py-8 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-brand">{t('repair.request')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('rp.how')}</p>
      </div>
      <form onSubmit={submit} noValidate className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 space-y-4">
        <Field label={t('rp.who')} htmlFor="shop">
          <SelectInput id="shop" className="!text-slate-800" value={shop} onChange={(e) => setParams(e.target.value ? { shop: e.target.value } : {}, { replace: true })}>
            <option value="">{t('rp.everyone')}</option>
            {shops.data?.map((s) => <option key={s.id} value={s.id}>{s.name}{s.district ? ` (${s.district})` : ''}</option>)}
          </SelectInput>
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('mp.category')} htmlFor="category" error={errors.category}>
            <SelectInput {...field('category')}>
              <option value="">{t('pf.select')}</option>
              {categories.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
            </SelectInput>
          </Field>
          <Field label={t('rp.device')} htmlFor="device" error={errors.device}>
            <TextInput {...field('device')} maxLength={150} placeholder={t('rp.devicePh')} />
          </Field>
        </div>
        <Field label={t('rp.problem')} htmlFor="problem" error={errors.problem}>
          <TextArea {...field('problem')} maxLength={2000} placeholder={t('rp.problemPh')} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('auth.district')} htmlFor="district" error={errors.district}>
            <SelectInput {...field('district')}>
              <option value="">{t('pf.select')}</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </Field>
          <Field label={t('auth.phone')} htmlFor="phone" error={errors.phone} hint={t('rp.phoneHint')}>
            <TextInput {...field('phone')} type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
          </Field>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700">{t('rp.photos')} ({t('pf.optional')})</p>
          <div className="flex flex-wrap gap-3">
            {files.map((f, i) => (
              <div key={f.url} className="relative">
                <img src={f.url} alt="" className="w-24 h-20 rounded-lg object-cover" />
                <button type="button" onClick={() => setFiles(files.filter((x) => x !== f))} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-800 text-white grid place-items-center" aria-label={`${t('pf.remove')} ${i + 1}`}><X size={13} /></button>
              </div>
            ))}
            {files.length < MAX_IMAGES && (
              <button type="button" onClick={() => input.current?.click()} className="w-24 h-20 rounded-lg border-2 border-dashed border-slate-200 text-slate-500 hover:border-blue-brand hover:text-blue-brand grid place-items-center text-xs">
                <span className="grid place-items-center gap-1"><ImagePlus size={18} /> {t('pf.addPhoto')}</span>
              </button>
            )}
          </div>
          <input ref={input} id="repair-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addFiles} />
        </div>
        <FormError message={error} />
        <button disabled={busy} className="btn-primary w-full justify-center h-12 disabled:opacity-50">{busy && <Loader2 size={17} className="animate-spin" />} {t('rp.send')}</button>
      </form>
    </section>
  );
}
