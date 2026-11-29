import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cloud,
  KeyRound,
  LogOut,
  Shield,
  User,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import type { UserProfileRecord } from '../lib/firebase';

interface AccountDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  profile: UserProfileRecord;
  hasUsageStats: boolean;
  onOpenSettings: () => void;
  onOpenUsage: () => void;
  onOpenAdmin: () => void;
  onConfirmSignOut: () => void;
}

export function AccountDialog({
  open,
  onClose,
  lang,
  profile,
  hasUsageStats,
  onOpenSettings,
  onOpenUsage,
  onOpenAdmin,
  onConfirmSignOut,
}: AccountDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setConfirmingLogout(false);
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
      setConfirmingLogout(false);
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

  const initials = (profile.displayName || profile.email || 'U')
    .trim()
    .slice(0, 1)
    .toUpperCase();

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="account-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="account-dialog-title" className="dialog-title">
          <User size={20} aria-hidden="true" />
          <span>{lang === 'fa' ? 'حساب کاربری شما' : 'Your Account'}</span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-label={lang === 'fa' ? 'بستن' : 'Close'}
          onClick={() => dialogRef.current?.close()}
          autoFocus
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        <div className="account-profile-card">
          <div className="account-avatar-lg" aria-hidden="true">
            {initials}
          </div>
          <div className="account-meta">
            <div className="prompt-title-row">
              <strong>{profile.displayName || (lang === 'fa' ? 'کاربر مهمان' : 'Guest User')}</strong>
              <span className={`aud-badge ${profile.role === 'admin' ? 'aud-professor' : 'aud-student'}`}>
                {profile.role === 'admin'
                  ? lang === 'fa'
                    ? 'مدیر سیستم'
                    : 'Admin'
                  : lang === 'fa'
                    ? 'عضو'
                    : 'Member'}
              </span>
            </div>
            <span className="field-help" dir="ltr">
              {profile.email || (lang === 'fa' ? 'ورود ناشناس (مهمان ابری)' : 'Anonymous Cloud Guest')}
            </span>
          </div>
        </div>

        <div className="banner banner-success">
          <div className="banner-content">
            <Cloud size={16} aria-hidden="true" />
            <span>
              {lang === 'fa'
                ? 'همگام‌سازی ابری فعال است: کلیدهای AI (کاملاً خصوصی)، فولدرها و کتاب‌های ذخیره‌شده شما روی همه دستگاه‌ها سینک می‌شوند.'
                : 'Cloud Sync active: your private AI keys, folders, and saved books automatically sync across devices.'}
            </span>
          </div>
        </div>

        <div className="account-actions-list">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => {
              dialogRef.current?.close();
              onOpenSettings();
            }}
          >
            <KeyRound size={16} aria-hidden="true" />
            <span>{lang === 'fa' ? 'مدیریت کلیدهای هوش مصنوعی و تنظیمات' : 'Manage AI Keys & Settings'}</span>
          </button>

          {hasUsageStats && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                dialogRef.current?.close();
                onOpenUsage();
              }}
            >
              <Activity size={16} aria-hidden="true" />
              <span>{lang === 'fa' ? 'گزارش مصرف توکن و پردازش‌ها' : 'Token & Processing Usage Report'}</span>
            </button>
          )}

          {profile.role === 'admin' && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                dialogRef.current?.close();
                onOpenAdmin();
              }}
            >
              <Shield size={16} aria-hidden="true" />
              <span>{lang === 'fa' ? 'باز کردن پنل مدیریت کاربران (Admin)' : 'Open Admin User Dashboard'}</span>
            </button>
          )}
        </div>

        {/* Distinct Red Sign-Out with Confirmation */}
        <div className="logout-zone">
          {!confirmingLogout ? (
            <button
              type="button"
              className="btn btn-danger-outline"
              style={{ inlineSize: '100%' }}
              onClick={() => setConfirmingLogout(true)}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>{lang === 'fa' ? 'خروج از حساب کاربری' : 'Sign Out'}</span>
            </button>
          ) : (
            <div className="logout-confirm-box">
              <div className="banner-content" style={{ color: 'var(--danger)', fontWeight: 600, fontSize: '0.88rem' }}>
                <AlertTriangle size={16} aria-hidden="true" />
                <span>
                  {lang === 'fa'
                    ? 'آیا مطمئن هستید که می‌خواهید از حساب کاربری خود خارج شوید؟'
                    : 'Are you sure you want to sign out of your account?'}
                </span>
              </div>
              <div className="logout-confirm-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmingLogout(false)}
                >
                  {lang === 'fa' ? 'انصراف' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    dialogRef.current?.close();
                    onConfirmSignOut();
                  }}
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>{lang === 'fa' ? 'بله، خروج از حساب' : 'Yes, Sign Out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
