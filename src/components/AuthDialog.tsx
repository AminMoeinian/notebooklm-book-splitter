import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import {
  sendPasswordReset,
  signInAsGuest,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

type AuthMode = 'login' | 'signup' | 'reset';

function mapFirebaseError(err: unknown, lang: Language): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return lang === 'fa' ? 'ایمیل یا رمز عبور اشتباه است.' : 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'fa'
      ? 'این ایمیل قبلاً ثبت‌نام شده است. از تب «ورود» وارد شوید.'
      : 'This email is already registered. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'fa'
      ? 'رمز عبور باید حداقل ۶ کاراکتر باشد.'
      : 'Password must be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'fa' ? 'فرمت ایمیل معتبر نیست.' : 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'fa'
      ? 'تعداد تلاش‌ها زیاد بوده است. چند دقیقه بعد دوباره امتحان کنید.'
      : 'Too many attempts. Please try again in a few minutes.';
  }
  return err instanceof Error ? err.message : String(err);
}

export function AuthDialog({ open, onClose, lang }: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError(null);
      setInfo(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      dialogRef.current?.close();
    } catch (err) {
      setError(mapFirebaseError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signInAsGuest();
      dialogRef.current?.close();
    } catch (err) {
      setError(mapFirebaseError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        dialogRef.current?.close();
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password, name);
        dialogRef.current?.close();
      } else {
        await sendPasswordReset(email);
        setInfo(
          lang === 'fa'
            ? 'لینک بازیابی رمز عبور به ایمیل شما ارسال شد! (پوشه Spam را هم چک کنید.)'
            : 'Password reset link sent to your email! (Check Spam if needed.)'
        );
      }
    } catch (err) {
      setError(mapFirebaseError(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="auth-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="auth-dialog-title" className="dialog-title">
          <Cloud size={20} aria-hidden="true" />
          <span>
            {lang === 'fa'
              ? 'حساب کاربری و همگام‌سازی ابری (رایگان)'
              : 'Account & Free Cloud Sync'}
          </span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={lang === 'fa' ? 'بستن' : 'Close'}
          onClick={() => dialogRef.current?.close()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="dialog-body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
          >
            <LogIn size={16} aria-hidden="true" />
            <span>
              {lang === 'fa' ? 'ورود سریع با حساب گوگل (Google)' : 'Continue with Google'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => void handleAnonymousSignIn()}
          >
            <UserCheck size={16} aria-hidden="true" />
            <span>
              {lang === 'fa' ? 'ورود ناشناس بدون ایمیل (مهمان ابری)' : 'Continue Anonymously (Guest Account)'}
            </span>
          </button>
        </div>

        <hr style={{ border: 'none', borderBlockStart: '1px solid var(--border)', margin: '0.1rem 0' }} />

        <div className="prompt-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`prompt-tab ${mode === 'login' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
              setInfo(null);
            }}
          >
            <LogIn size={14} aria-hidden="true" />
            <span>{lang === 'fa' ? 'ورود' : 'Sign In'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`prompt-tab ${mode === 'signup' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError(null);
              setInfo(null);
            }}
          >
            <UserPlus size={14} aria-hidden="true" />
            <span>{lang === 'fa' ? 'ثبت‌نام جدید' : 'Create Account'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'reset'}
            className={`prompt-tab ${mode === 'reset' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('reset');
              setError(null);
              setInfo(null);
            }}
          >
            <KeyRound size={14} aria-hidden="true" />
            <span>{lang === 'fa' ? 'فراموشی رمز' : 'Reset Password'}</span>
          </button>
        </div>

        <p className="field-help">
          {lang === 'fa'
            ? 'با ساخت حساب رایگان، فولدرها و ساختار فصل‌بندی کتاب‌هایتان بین مک، ویندوز و موبایل همگام‌سازی می‌شود. (استفاده به عنوان مهمان بدون ثبت‌نام هم همیشه آزاد است.)'
            : 'Sync your folders and saved book chapter maps across Mac, Windows, and mobile for free. (Guest local-only mode is always available too.)'}
        </p>

        {mode === 'signup' && (
          <div className="field-group">
            <label htmlFor="auth-name" className="field-label">
              {lang === 'fa' ? 'نام و نام خانوادگی' : 'Full Name'}
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'fa' ? 'مثلاً: دکتر علی رضایی' : 'e.g., Dr. Sarah Lee'}
              className="text-input"
            />
          </div>
        )}

        <div className="field-group">
          <label htmlFor="auth-email" className="field-label">
            {lang === 'fa' ? 'ایمیل' : 'Email Address'}
          </label>
          <input
            id="auth-email"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university.edu"
            className="text-input"
            autoFocus
          />
        </div>

        {mode !== 'reset' && (
          <div className="field-group">
            <label htmlFor="auth-password" className="field-label">
              {lang === 'fa' ? 'رمز عبور' : 'Password'}
            </label>
            <input
              id="auth-password"
              type="password"
              dir="ltr"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="text-input"
            />
          </div>
        )}

        {error && (
          <div className="banner banner-error" role="alert">
            <div className="banner-content">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {info && (
          <div className="banner banner-success" role="status">
            <div className="banner-content">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{info}</span>
            </div>
          </div>
        )}

        <button type="submit" className="btn btn-teal btn-lg" disabled={busy}>
          {busy ? (
            <Loader2 size={17} className="spin" aria-hidden="true" />
          ) : mode === 'reset' ? (
            <Mail size={17} aria-hidden="true" />
          ) : (
            <LogIn size={17} aria-hidden="true" />
          )}
          <span>
            {mode === 'login'
              ? lang === 'fa'
                ? 'ورود به حساب'
                : 'Sign In'
              : mode === 'signup'
                ? lang === 'fa'
                  ? 'ثبت‌نام رایگان'
                  : 'Create Free Account'
                : lang === 'fa'
                  ? 'ارسال ایمیل بازیابی رمز عبور'
                  : 'Send Password Reset Email'}
          </span>
        </button>

        <div className="dialog-footer dialog-footer-spread">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => dialogRef.current?.close()}
          >
            {lang === 'fa' ? 'ادامه به عنوان مهمان (بدون ثبت‌نام)' : 'Continue as Guest (Local Only)'}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setMode('reset');
                setError(null);
              }}
            >
              {lang === 'fa' ? 'رمزم را فراموش کردم' : 'Forgot password?'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
