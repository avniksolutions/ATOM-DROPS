import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useLang } from '../contexts/LanguageContext';

interface GsiButtonOptions {
  theme?: string;
  size?: string;
  text?: string;
  shape?: string;
  width?: number;
  locale?: string;
}
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, o: GsiButtonOptions) => void;
        };
      };
    };
  }
}

// Fetched once: the backend decides whether Google sign-in is configured.
let clientIdPromise: Promise<string | null> | null = null;
const getClientId = () =>
  (clientIdPromise ??= api
    .get<{ googleClientId: string | null }>('/auth/config')
    .then((r) => r.data.googleClientId)
    .catch(() => {
      clientIdPromise = null;
      return null;
    }));

let scriptPromise: Promise<void> | null = null;
const loadScript = () =>
  (scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('gsi'));
    };
    document.head.appendChild(s);
  }));

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

interface Props {
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
}

/** Google Identity Services button (free). Shows a disabled look-alike when Google is not configured. */
export default function GoogleSignInButton({ onCredential, text = 'continue_with' }: Props) {
  const { lang, t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [state, setState] = useState<'loading' | 'ready' | 'off'>('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const clientId = await getClientId();
      if (!clientId) return !cancelled && setState('off');
      try {
        await loadScript();
      } catch {
        return !cancelled && setState('off');
      }
      if (cancelled || !ref.current || !window.google) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => callback.current(r.credential) });
      ref.current.innerHTML = '';
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text,
        width: Math.min(ref.current.offsetWidth || 360, 400),
        locale: lang,
      });
      setState('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [lang, text]);

  if (state === 'off') {
    return (
      <div title={t('auth.googleOff')}>
        <button type="button" disabled className="w-full h-11 rounded-[10px] border border-slate-200 bg-slate-50 text-slate-400 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-not-allowed">
          <span className="opacity-60"><GoogleG /></span> {t('auth.google')}
        </button>
        <p className="text-[11px] text-slate-400 text-center mt-1">{t('auth.googleOff')}</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-11 flex justify-center">
      {state === 'loading' && <div className="absolute inset-0 rounded-[10px] bg-slate-100 animate-pulse" />}
      <div ref={ref} className="w-full flex justify-center" />
    </div>
  );
}
