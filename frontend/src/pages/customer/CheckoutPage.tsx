import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Field, FormError, SelectInput, TextInput } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { orderApi } from '../../api/orders';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { districts, PHONE_REGEX } from '../../data/bangladesh';
import { useCart } from '../../hooks/useCart';
import { blocked } from '../../types/order';
import { formatTaka } from '../../types/product';

type FieldName = 'recipientName' | 'phone' | 'address' | 'district';

export default function CheckoutPage() {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const cart = useCart();
  const [form, setForm] = useState({ recipientName: user?.fullName ?? '', phone: user?.phone ?? '', address: '', district: user?.district ?? '', note: '' });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});

  const place = useMutation({
    mutationFn: orderApi.place,
    onSuccess: (done) => {
      qc.setQueryData(['checkout', done.checkoutId], done);
      navigate(`/payment/${done.checkoutId}`, { replace: true });
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
    onError: () => qc.invalidateQueries({ queryKey: ['cart'] }), // show the new price or stock
  });

  if (cart.isLoading) return <FullPageSpinner />;
  if (cart.data && !place.isSuccess && !place.isError && (cart.data.items.length === 0 || cart.data.items.some(blocked))) return <Navigate to="/cart" replace />;

  const set = (name: keyof typeof form, value: string) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    (['recipientName', 'phone', 'address', 'district'] as const).forEach((k) => { if (!form[k].trim()) next[k] = t('val.required'); });
    if (!next.phone && !PHONE_REGEX.test(form.phone.trim())) next.phone = t('val.phone');
    setErrors(next);
    if (Object.keys(next).length || !cart.data) return;
    place.mutate({ ...form, phone: form.phone.trim(), note: form.note.trim() || undefined, expectedTotal: cart.data.total });
  }

  const failure = place.error ?? cart.error;
  const info = failure && errorInfo(failure);
  const items = cart.data?.items ?? [];

  return (
    <section className="max-w-5xl mx-auto px-4 py-8 space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('co.title')}</h1>
      <form onSubmit={submit} noValidate className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
          <h2 className="font-bold text-navy-brand">{t('co.address')}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('co.name')} htmlFor="co-name" error={errors.recipientName}>
              <TextInput id="co-name" autoComplete="name" maxLength={120} value={form.recipientName} invalid={!!errors.recipientName} onChange={(e) => set('recipientName', e.target.value)} />
            </Field>
            <Field label={t('auth.phone')} htmlFor="co-phone" error={errors.phone}>
              <TextInput id="co-phone" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={form.phone} invalid={!!errors.phone} onChange={(e) => set('phone', e.target.value)} />
            </Field>
          </div>
          <Field label={t('auth.district')} htmlFor="co-district" error={errors.district}>
            <SelectInput id="co-district" value={form.district} invalid={!!errors.district} onChange={(e) => set('district', e.target.value)}>
              <option value="">{t('pf.select')}</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </Field>
          <Field label={t('co.street')} htmlFor="co-address" error={errors.address}>
            <TextInput id="co-address" autoComplete="street-address" maxLength={300} placeholder={t('co.streetPh')} value={form.address} invalid={!!errors.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
          <Field label={`${t('co.note')} (${t('pf.optional')})`} htmlFor="co-note">
            <TextInput id="co-note" maxLength={300} value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>

        <aside className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4 lg:sticky lg:top-22">
          <h2 className="font-bold text-navy-brand">{t('co.summary')}</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-4">
                <span className="text-slate-600 min-w-0 break-words">{i.name} × {i.quantity}</span>
                <span className="font-medium text-slate-800">{formatTaka(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
            <span className="text-slate-600">{t('cart.total')}</span>
            <span className="text-xl font-extrabold text-blue-brand">{formatTaka(cart.data?.total ?? 0)}</span>
          </div>
          <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
          <button disabled={place.isPending || items.length === 0 || items.some(blocked)} className="btn-primary w-full justify-center h-12 disabled:opacity-50">
            {place.isPending && <Loader2 size={17} className="animate-spin" />} {t('co.place')}
          </button>
          <Link to="/cart" className="block text-center text-sm text-slate-500 hover:text-blue-brand">{t('co.back')}</Link>
        </aside>
      </form>
    </section>
  );
}
