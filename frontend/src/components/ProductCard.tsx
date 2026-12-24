import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Heart, MapPin, Star } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import { formatTaka, type Product } from '../data/sampleData';

export default function ProductCard({ product }: { product: Product }) {
  const { t } = useLang();
  const [liked, setLiked] = useState(false);
  const condClass = product.condition === 'Excellent' ? 'badge-purple' : 'badge-info';

  return (
    <article className="bg-white rounded-2xl border border-slate-100 overflow-hidden card-hover">
      <div className="relative aspect-[16/9] bg-slate-100">
        <img src={product.image} alt={product.name} loading="lazy" className="w-full h-full object-cover" />
        {product.refurbished && (
          <span className="badge badge-purple absolute top-2.5 left-2.5">{t('market.refurbished')}</span>
        )}
        <button
          onClick={() => setLiked(!liked)}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm"
          aria-label="Add to wishlist"
        >
          <Heart size={15} className={liked ? 'fill-red-500 text-red-500' : 'text-slate-500'} />
        </button>
      </div>
      <div className="p-3.5">
        <p className="text-xs text-slate-400">{product.category}</p>
        <h3 className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{product.name}</h3>
        <div className="mt-2 flex items-center gap-1.5">
          <span className={`badge ${condClass}`}>{t(`cond.${product.condition}`)}</span>
          {product.verified && <BadgeCheck size={15} className="text-cyan-brand" aria-label="Verified seller" />}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
          <span className="flex items-center gap-1"><MapPin size={12} />{product.location}</span>
          <span>·</span>
          <span className="flex items-center gap-1"><Star size={12} className="fill-amber-400 text-amber-400" />{product.rating}</span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-lg font-bold text-blue-brand">{formatTaka(product.price)}</span>
          <Link to={`/product/${product.id}`} className="text-xs font-medium text-blue-brand hover:underline">
            {t('market.viewDetails')}
          </Link>
        </div>
      </div>
    </article>
  );
}
