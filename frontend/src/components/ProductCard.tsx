import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Heart, ImageOff, MapPin } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { formatTaka, type Condition, type ProductSummary } from '../types/product';

const conditionBadge: Record<Condition, string> = { EXCELLENT: 'badge-purple', GOOD: 'badge-info', FAIR: 'badge-warning' };

export function ConditionBadge({ condition }: { condition: Condition }) {
  const { t } = useLang();
  return <span className={`badge ${conditionBadge[condition]}`}>{t(`cond.${condition}`)}</span>;
}

export function ProductThumb({ src, alt, className = '' }: { src: string | null; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <span className={`grid place-items-center bg-slate-100 text-slate-300 ${className}`}><ImageOff size={18} /></span>
  );
}

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { t } = useLang();
  const [liked, setLiked] = useState(false);

  return (
    <article className="relative bg-white rounded-2xl border border-slate-100 overflow-hidden card-hover">
      <div className="relative aspect-[16/10] bg-slate-100">
        <ProductThumb src={product.image} alt={product.name} className="w-full h-full" />
        {product.refurbished && <span className="badge badge-purple absolute top-2.5 left-2.5">{t('market.refurbished')}</span>}
        <button
          onClick={() => setLiked(!liked)}
          className="absolute z-10 top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm"
          aria-label={t('market.wishlist')}
          aria-pressed={liked}
        >
          <Heart size={15} className={liked ? 'fill-red-500 text-red-500' : 'text-slate-500'} />
        </button>
      </div>
      <div className="p-3.5">
        <p className="text-xs text-slate-500">{t(`cat.${product.category}`)}</p>
        <h3 className="text-sm font-semibold text-slate-800 mt-0.5 truncate">
          {/* The link covers the whole card */}
          <Link to={`/product/${product.id}`} className="after:absolute after:inset-0">{product.name}</Link>
        </h3>
        <div className="mt-2 flex items-center gap-1.5"><ConditionBadge condition={product.condition} /></div>
        <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1 min-w-0"><BadgeCheck size={13} className="text-teal-brand shrink-0" /><span className="truncate">{product.shopName}</span></span>
          <span className="flex items-center gap-1 shrink-0"><MapPin size={12} />{product.district}</span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-blue-brand">{formatTaka(product.price)}</span>
          {product.originalPrice && <s className="text-xs text-slate-400">{formatTaka(product.originalPrice)}</s>}
        </div>
      </div>
    </article>
  );
}
