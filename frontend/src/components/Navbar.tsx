import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, Globe, LayoutDashboard, LogOut, Menu, Package, ShoppingBag, ShoppingCart, Wrench, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLang } from '../contexts/LanguageContext';
import { useCart } from '../hooks/useCart';
import { homePathFor, type User } from '../types/auth';
import Logo from './Logo';

const links = [
  { to: '/', key: 'nav.home' },
  { to: '/marketplace', key: 'nav.marketplace' },
  { to: '/#how-it-works', key: 'nav.howItWorks' },
  { to: '/repair-marketplace', key: 'nav.repair' },
  { to: '/about', key: 'nav.about' },
] as const;

export default function Navbar() {
  const { lang, setLang, t } = useLang();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const doLogout = () => logout().then(() => navigate('/'));

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-lg text-sm transition-colors ${
      isActive ? 'bg-bg-soft text-blue-brand font-semibold' : 'text-slate-600 hover:text-blue-brand'
    }`;

  const LangButton = (
    <button
      onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:border-blue-brand"
      aria-label="Switch language"
    >
      <Globe size={14} /> {lang === 'en' ? 'বাংলা' : 'English'}
    </button>
  );

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
        <Link to="/" aria-label="ATOM DROPS home">
          <Logo />
        </Link>

        <nav className="hidden lg:flex items-center gap-1 mx-auto">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end className={(s) => linkClass({ isActive: s.isActive && !l.to.includes('#') })}>
              {t(l.key)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          {LangButton}
          <CartLink />
          {user ? (
            <UserMenu user={user} onLogout={doLogout} />
          ) : (
            <>
              <Link to="/login" className="btn-secondary !py-1.5 !px-4">{t('nav.login')}</Link>
              <Link to="/signup" className="btn-primary !py-1.5 !px-4">{t('nav.signup')}</Link>
            </>
          )}
          <Link to="/marketplace" className="gradient-accent text-white rounded-[10px] px-4 py-1.5 text-sm font-semibold inline-flex items-center gap-1.5">
            <ShoppingBag size={15} /> {t('nav.marketplace')}
          </Link>
        </div>

        <div className="lg:hidden ml-auto"><CartLink /></div>
        <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end className={(s) => `block ${linkClass({ isActive: s.isActive && !l.to.includes('#') })}`} onClick={() => setOpen(false)}>
              {t(l.key)}
            </NavLink>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            {LangButton}
            {user ? (
              <>
                <Link to={homePathFor(user)} onClick={() => setOpen(false)} className="btn-secondary !py-1.5"><LayoutDashboard size={15} /> {t('user.dashboard')}</Link>
                {user.role === 'CUSTOMER' && <Link to="/orders" onClick={() => setOpen(false)} className="btn-secondary !py-1.5"><Package size={15} /> {t('ord.mine')}</Link>}
                {user.role === 'CUSTOMER' && <Link to="/repairs" onClick={() => setOpen(false)} className="btn-secondary !py-1.5"><Wrench size={15} /> {t('rp.mine')}</Link>}
                <button onClick={() => { setOpen(false); doLogout(); }} className="btn-secondary !py-1.5 !text-red-600"><LogOut size={15} /> {t('user.logout')}</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary !py-1.5">{t('nav.login')}</Link>
                <Link to="/signup" className="btn-primary !py-1.5">{t('nav.signup')}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/** Hidden for sellers, repairers and admins: only customers can order. */
function CartLink() {
  const { t } = useLang();
  const { user } = useAuth();
  const count = useCart().data?.count ?? 0;
  if (user && user.role !== 'CUSTOMER') return null;
  return (
    <Link to="/cart" className="relative w-9 h-9 rounded-lg grid place-items-center text-slate-600 hover:text-blue-brand hover:bg-bg-soft" aria-label={`${t('cart.title')} (${count})`} title={t('cart.title')}>
      <ShoppingCart size={19} />
      {count > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-bold grid place-items-center">{count}</span>}
    </Link>
  );
}

export function Avatar({ user, size = 32 }: { user: User; size?: number }) {
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" style={{ width: size, height: size }} className="rounded-full object-cover" />;
  }
  return (
    <span style={{ width: size, height: size }} className="rounded-full gradient-primary text-white grid place-items-center text-xs font-bold">
      {user.fullName.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function UserMenu({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full border border-slate-200 pl-1 pr-2.5 py-1 hover:border-blue-brand" aria-expanded={open}>
        <Avatar user={user} size={28} />
        <span className="text-sm font-medium text-slate-700 max-w-[120px] truncate">{user.fullName.split(' ')[0]}</span>
        <ChevronDown size={14} className="text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-100 shadow-[0_10px_30px_rgba(13,44,110,0.12)] py-2 z-50">
          <div className="px-4 py-2 border-b border-slate-100 mb-1">
            <p className="text-sm font-semibold text-slate-800 truncate">{user.fullName}</p>
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
          </div>
          <Link to={homePathFor(user)} onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-bg-soft">
            <LayoutDashboard size={16} /> {t('user.dashboard')}
          </Link>
          {user.role === 'CUSTOMER' && (
            <>
              <Link to="/orders" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-bg-soft">
                <Package size={16} /> {t('ord.mine')}
              </Link>
              <Link to="/repairs" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-bg-soft">
                <Wrench size={16} /> {t('rp.mine')}
              </Link>
            </>
          )}
          <button onClick={() => { setOpen(false); onLogout(); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
            <LogOut size={16} /> {t('user.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
