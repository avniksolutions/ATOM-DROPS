import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Loader2, Plus, Star, X } from 'lucide-react';
import { Field, FormError, SelectInput, TextInput } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { sellerApi, shrinkImage } from '../../api/products';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { districts } from '../../data/bangladesh';
import { categories, conditions, type Category, type Condition, type ProductDetail, type ProductInput } from '../../types/product';

const MAX_IMAGES = 6;
const listPath = '/dashboard/seller/products';

export default function ProductFormPage() {
  const { id } = useParams();
  const { t, tx } = useLang();
  const product = useQuery({ queryKey: ['seller', 'product', id], queryFn: () => sellerApi.get(id!), enabled: !!id, staleTime: 0, gcTime: 0 });

  if (!id) return <ProductForm key="new" />;
  if (product.isLoading) return <FullPageSpinner />;
  if (!product.data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-4">
        <p>{tx(`err.${errorInfo(product.error).code}`, t('err.SERVER_ERROR'))}</p>
        <Link to={listPath} className="btn-secondary">{t('sl.products')}</Link>
      </div>
    );
  }
  return <ProductForm key={id} product={product.data} />;
}

function ProductForm({ product }: { product?: ProductDetail }) {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const passedError = (useLocation().state as { error?: string } | null)?.error;

  const [form, setForm] = useState({
    name: product?.name ?? '',
    category: (product?.category ?? '') as Category | '',
    brand: product?.brand ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price) : '',
    originalPrice: product?.originalPrice ? String(product.originalPrice) : '',
    condition: (product?.condition ?? '') as Condition | '',
    conditionNotes: product?.conditionNotes ?? '',
    warrantyMonths: String(product?.warrantyMonths ?? 0),
    stock: String(product?.stock ?? 1),
    district: product?.district ?? user?.district ?? '',
  });
  const [refurbished, setRefurbished] = useState(product?.refurbished ?? false);
  const [specs, setSpecs] = useState(product?.specs.length ? product.specs : [{ label: '', value: '' }]);
  const [images, setImages] = useState(product?.images ?? []);
  const [files, setFiles] = useState<{ blob: Blob; url: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(passedError ?? null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Free the preview images when leaving the page.
  const filesRef = useRef(files);
  filesRef.current = files;
  useEffect(() => () => filesRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  /** Editing a field removes its old error. */
  const change = (k: keyof typeof form, v: string) => {
    setForm((old) => ({ ...old, [k]: v }));
    setErrors((old) => ({ ...old, [k]: '' }));
  };
  const text = (k: keyof typeof form) => ({
    id: k,
    value: form[k],
    invalid: !!errors[k],
    onChange: (e: { target: { value: string } }) => change(k, e.target.value),
  });
  const digits = (k: keyof typeof form) => ({
    ...text(k),
    inputMode: 'numeric' as const,
    onChange: (e: { target: { value: string } }) => change(k, e.target.value.replace(/\D/g, '').slice(0, 9)),
  });
  const message = (err: unknown) => {
    const { code, message: m } = errorInfo(err);
    return tx(`err.${code}`, m);
  };

  async function addFiles(e: ChangeEvent<HTMLInputElement>) {
    const picked = [...(e.target.files ?? [])];
    e.target.value = '';
    setError(null);
    const room = MAX_IMAGES - images.length - files.length;
    if (picked.length > room) setError(t('err.TOO_MANY_IMAGES'));
    for (const file of picked.slice(0, room)) {
      try {
        const blob = await shrinkImage(file);
        setErrors((old) => ({ ...old, images: '' }));
        setFiles((old) => [...old, { blob, url: URL.createObjectURL(blob) }]);
      } catch {
        setError(t('err.IMAGE_TYPE'));
      }
    }
  }

  /** Changes to photos that are already saved take effect at once. */
  async function changeSaved(run: () => Promise<ProductDetail>) {
    setBusy(true);
    setError(null);
    try {
      setImages((await run()).images);
      refresh();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['seller'], refetchType: 'none' });
    qc.invalidateQueries({ queryKey: ['products'], refetchType: 'none' });
  };

  function validate(publish: boolean) {
    const e: Record<string, string> = {};
    for (const k of ['name', 'category', 'description', 'price', 'condition', 'stock', 'district'] as const) {
      if (!form[k].trim()) e[k] = t('val.required');
    }
    if (form.price && Number(form.price) < 1) e.price = t('val.price');
    if (form.originalPrice && Number(form.originalPrice) <= Number(form.price)) e.originalPrice = t('err.ORIGINAL_PRICE');
    if (Number(form.stock) > 100000) e.stock = t('val.tooBig');
    if (Number(form.warrantyMonths) > 60) e.warrantyMonths = t('val.warranty');
    if (specs.some((s) => !s.label.trim() !== !s.value.trim())) e.specs = t('val.specs');
    if (publish && images.length + files.length === 0) e.images = t('err.IMAGE_REQUIRED');
    setErrors(e);
    if (Object.keys(e).length) setError(t('val.check'));
    return Object.keys(e).length === 0;
  }

  async function save(publish: boolean) {
    setError(null);
    if (!validate(publish || product?.status === 'PUBLISHED')) return window.scrollTo({ top: 0, behavior: 'smooth' });
    const body: ProductInput = {
      name: form.name.trim(),
      category: form.category as Category,
      brand: form.brand.trim() || undefined,
      description: form.description.trim(),
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
      condition: form.condition as Condition,
      conditionNotes: form.conditionNotes.trim() || undefined,
      refurbished,
      warrantyMonths: Number(form.warrantyMonths || 0),
      stock: Number(form.stock),
      district: form.district,
      specs: specs.filter((s) => s.label.trim()),
    };
    setBusy(true);
    let savedId = product?.id;
    try {
      const saved = product ? await sellerApi.update(product.id, body) : await sellerApi.create(body);
      savedId = saved.id;
      for (const f of files) {
        setImages((await sellerApi.addImage(saved.id, f.blob)).images);
        URL.revokeObjectURL(f.url);
        setFiles((old) => old.filter((x) => x !== f));
      }
      if (publish) await sellerApi.setStatus(saved.id, 'PUBLISHED');
      refresh();
      navigate(listPath);
    } catch (err) {
      refresh();
      // The product was created but a later step failed: continue on its edit page instead of creating it twice.
      if (!product && savedId) navigate(`${listPath}/${savedId}/edit`, { replace: true, state: { error: message(err) } });
      else setError(message(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBusy(false);
    }
  }

  const area = (invalid?: string) =>
    `w-full rounded-[10px] border bg-white p-3.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-brand focus:ring-3 focus:ring-blue-brand/15 ${invalid ? 'border-red-400' : 'border-slate-200'}`;
  const isPublished = product?.status === 'PUBLISHED';

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(!isPublished); }} noValidate className="space-y-5">
      <div>
        <Link to={listPath} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-brand"><ArrowLeft size={15} /> {t('sl.products')}</Link>
        <h1 className="mt-1 text-2xl font-extrabold text-navy-brand">{t(product ? 'pf.editTitle' : 'sl.add')}</h1>
      </div>
      <FormError message={error} />

      <Section title={t('pf.photos')} hint={t('pf.photosHint')}>
        <div className="flex flex-wrap gap-3">
          {images.map((img, i) => (
            <Photo key={img.id} url={img.url} cover={i === 0} disabled={busy}
              onCover={() => changeSaved(() => sellerApi.makeCover(product!.id, img.id))}
              onRemove={() => changeSaved(() => sellerApi.removeImage(product!.id, img.id))} />
          ))}
          {files.map((f, i) => (
            <Photo key={f.url} url={f.url} cover={images.length === 0 && i === 0} disabled={busy}
              onCover={images.length === 0 ? () => setFiles([f, ...files.filter((x) => x !== f)]) : undefined}
              onRemove={() => { URL.revokeObjectURL(f.url); setFiles(files.filter((x) => x !== f)); }} />
          ))}
          {images.length + files.length < MAX_IMAGES && (
            <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className={`w-32 h-28 rounded-xl border-2 border-dashed grid place-items-center text-xs text-slate-500 hover:border-blue-brand hover:text-blue-brand ${errors.images ? 'border-red-400' : 'border-slate-200'}`}>
              <span className="text-center"><ImagePlus size={22} className="mx-auto mb-1" />{t('pf.addPhoto')}</span>
            </button>
          )}
          <input ref={fileInput} id="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addFiles} />
        </div>
        {errors.images && <p className="text-xs text-red-600">{errors.images}</p>}
      </Section>

      <Section title={t('pf.basics')}>
        <Field label={t('pf.name')} htmlFor="name" error={errors.name}><TextInput {...text('name')} maxLength={150} placeholder={t('pf.namePh')} /></Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('mp.category')} htmlFor="category" error={errors.category}>
            <SelectInput {...text('category')}>
              <option value="">{t('pf.select')}</option>
              {categories.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
            </SelectInput>
          </Field>
          <Field label={`${t('pf.brand')} (${t('pf.optional')})`} htmlFor="brand"><TextInput {...text('brand')} maxLength={80} /></Field>
        </div>
        <Field label={t('pd.description')} htmlFor="description" error={errors.description}>
          <textarea id="description" rows={5} maxLength={5000} value={form.description} onChange={text('description').onChange} placeholder={t('pf.descriptionPh')} className={area(errors.description)} />
        </Field>
      </Section>

      <Section title={t('mp.condition')}>
        <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('mp.condition')}>
          {conditions.map((c) => (
            <button type="button" key={c} role="radio" aria-checked={form.condition === c} onClick={() => change('condition', c)}
              className={`text-left rounded-xl border-2 p-3.5 ${form.condition === c ? 'border-blue-brand bg-bg-soft' : errors.condition ? 'border-red-300' : 'border-slate-100 hover:border-slate-300'}`}>
              <span className="font-semibold text-sm text-navy-brand">{t(`cond.${c}`)}</span>
              <span className="block mt-1 text-xs text-slate-500">{t(`cond.${c}.desc`)}</span>
            </button>
          ))}
        </div>
        {errors.condition && <p className="text-xs text-red-600">{errors.condition}</p>}
        <Field label={`${t('pf.conditionNotes')} (${t('pf.optional')})`} htmlFor="conditionNotes">
          <TextInput {...text('conditionNotes')} maxLength={500} placeholder={t('pf.conditionNotesPh')} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" checked={refurbished} onChange={(e) => setRefurbished(e.target.checked)} className="w-4 h-4 accent-blue-brand" /> {t('pf.refurbished')}
        </label>
      </Section>

      <Section title={t('pf.priceStock')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={`${t('pf.price')} (৳)`} htmlFor="price" error={errors.price}><TextInput {...digits('price')} /></Field>
          <Field label={`${t('pf.originalPrice')} (৳, ${t('pf.optional')})`} htmlFor="originalPrice" error={errors.originalPrice}><TextInput {...digits('originalPrice')} /></Field>
          <Field label={t('sp.stock')} htmlFor="stock" error={errors.stock}><TextInput {...digits('stock')} /></Field>
          <Field label={t('pf.warranty')} htmlFor="warrantyMonths" error={errors.warrantyMonths}><TextInput {...digits('warrantyMonths')} /></Field>
          <Field label={t('auth.district')} htmlFor="district" error={errors.district}>
            <SelectInput {...text('district')}>
              <option value="">{t('auth.selectDistrict')}</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </Field>
        </div>
      </Section>

      <Section title={t('pd.specs')} hint={t('pf.specsHint')}>
        {specs.map((s, i) => {
          const edit = (patch: Partial<typeof s>) => setSpecs(specs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="flex gap-2">
              <TextInput value={s.label} maxLength={60} placeholder={t('pf.specLabel')} aria-label={t('pf.specLabel')} onChange={(e) => edit({ label: e.target.value })} />
              <TextInput value={s.value} maxLength={200} placeholder={t('pf.specValue')} aria-label={t('pf.specValue')} onChange={(e) => edit({ value: e.target.value })} />
              <button type="button" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} aria-label={t('pf.remove')} className="px-2 text-slate-400 hover:text-red-600"><X size={17} /></button>
            </div>
          );
        })}
        {errors.specs && <p className="text-xs text-red-600">{errors.specs}</p>}
        {specs.length < 20 && <button type="button" onClick={() => setSpecs([...specs, { label: '', value: '' }])} className="inline-flex items-center gap-1 text-sm font-medium text-blue-brand hover:underline"><Plus size={15} /> {t('pf.addSpec')}</button>}
      </Section>

      <div className="flex flex-wrap justify-end gap-3 pb-6">
        {!isPublished && <button type="button" disabled={busy} onClick={() => save(false)} className="btn-secondary disabled:opacity-60">{t('pf.saveDraft')}</button>}
        <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
          {busy && <Loader2 size={16} className="animate-spin" />} {t(isPublished ? 'pf.saveChanges' : 'pf.publish')}
        </button>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
      <div>
        <h2 className="font-bold text-navy-brand">{title}</h2>
        {hint && <p className="text-xs text-slate-500 mt-0.5">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Photo({ url, cover, disabled, onCover, onRemove }: { url: string; cover: boolean; disabled: boolean; onCover?: () => void; onRemove: () => void }) {
  const { t } = useLang();
  return (
    <div className="relative w-32 h-28 rounded-xl overflow-hidden border border-slate-200">
      <img src={url} alt="" className="w-full h-full object-cover" />
      {cover ? (
        <span className="absolute bottom-1.5 left-1.5 badge badge-info">{t('pf.cover')}</span>
      ) : (
        onCover && <button type="button" disabled={disabled} onClick={onCover} title={t('pf.makeCover')} aria-label={t('pf.makeCover')} className="absolute bottom-1.5 left-1.5 w-7 h-7 rounded-full bg-white/90 grid place-items-center text-slate-600 hover:text-amber-600"><Star size={14} /></button>
      )}
      <button type="button" disabled={disabled} onClick={onRemove} title={t('pf.remove')} aria-label={t('pf.remove')} className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/90 grid place-items-center text-slate-600 hover:text-red-600"><X size={14} /></button>
    </div>
  );
}
