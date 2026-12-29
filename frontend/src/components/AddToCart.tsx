import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, ShoppingCart } from 'lucide-react';
import { FormError } from './FormField';
import QuantityPicker from './QuantityPicker';
import { cartApi } from '../api/orders';
import { errorInfo } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LanguageContext';
import { MAX_QUANTITY } from '../types/order';

export default function AddToCart({ productId, stock }: { productId: number; stock: number }) {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [quantity, setQuantity] = useState(1);
  const add = useMutation({ mutationFn: () => cartApi.add(productId, quantity), onSuccess: (cart) => qc.setQueryData(['cart'], cart) });

  if (user && user.role !== 'CUSTOMER') {
    return <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">{t('cart.customersOnly')}</p>;
  }
  const info = add.error && errorInfo(add.error);
  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        {stock > 0 && <QuantityPicker value={quantity} max={Math.min(stock, MAX_QUANTITY)} onChange={setQuantity} />}
        <button
          disabled={stock === 0 || add.isPending}
          onClick={() => (user ? add.mutate() : navigate('/login', { state: { from: pathname } }))}
          className="btn-primary flex-1 justify-center h-12 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {add.isPending ? <Loader2 size={17} className="animate-spin" /> : <ShoppingCart size={17} />} {t('pd.addToCart')}
        </button>
      </div>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      {add.isSuccess && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 size={17} /> {t('cart.added')} <Link to="/cart" className="ml-auto font-semibold underline">{t('cart.view')}</Link>
        </p>
      )}
    </div>
  );
}
