import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Folder,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { fetchAllUsersForAdmin, type UserProfileRecord } from '../lib/firebase';

interface AdminDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function AdminDialog({ open, onClose, lang }: AdminDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queryText, setQueryText] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllUsersForAdmin();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      void loadUsers();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, loadUsers]);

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

  const q = queryText.trim().toLowerCase();
  const filtered = q
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.includes(q)
      )
    : users;

  const totalBooks = users.reduce((s, u) => s + u.booksCount, 0);
  const totalFolders = users.reduce((s, u) => s + u.foldersCount, 0);
  const fmtDate = (ms: number) =>
    new Date(ms).toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-xl"
      aria-labelledby="admin-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="admin-dialog-title" className="dialog-title">
          <Shield size={20} aria-hidden="true" />
          <span>{lang === 'fa' ? 'پنل مدیریت کاربران (Admin)' : 'Admin User Dashboard'}</span>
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
        <div className="usage-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="stat-box">
            <span className="stat-label">
              <Users size={13} aria-hidden="true" />
              {lang === 'fa' ? 'کل کاربران' : 'Total Users'}
            </span>
            <strong className="stat-value">{users.length}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">
              <BookMarked size={13} aria-hidden="true" />
              {lang === 'fa' ? 'کتاب‌های ذخیره‌شده' : 'Saved Books'}
            </span>
            <strong className="stat-value">{totalBooks}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">
              <Folder size={13} aria-hidden="true" />
              {lang === 'fa' ? 'فولدرها' : 'Folders'}
            </span>
            <strong className="stat-value">{totalFolders}</strong>
          </div>
        </div>

        <div className="prompts-toolbar">
          <div className="search-input-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={lang === 'fa' ? 'جستجو بر اساس نام یا ایمیل...' : 'Search by name or email...'}
              className="text-input search-input"
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading}
            onClick={() => void loadUsers()}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} aria-hidden="true" />
            <span>{lang === 'fa' ? 'به‌روزرسانی' : 'Refresh'}</span>
          </button>
        </div>

        {error && (
          <div className="banner banner-error" role="alert">
            <div className="banner-content">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {loading && users.length === 0 ? (
          <div className="empty-library">
            <Loader2 size={24} className="spin" aria-hidden="true" />
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Users table" className="table-wrapper">
            <table className="chapters-table">
              <thead>
                <tr>
                  <th scope="col">{lang === 'fa' ? 'نام' : 'Name'}</th>
                  <th scope="col">{lang === 'fa' ? 'ایمیل' : 'Email'}</th>
                  <th scope="col">{lang === 'fa' ? 'نقش' : 'Role'}</th>
                  <th scope="col">{lang === 'fa' ? 'کتاب‌ها' : 'Books'}</th>
                  <th scope="col">{lang === 'fa' ? 'تاریخ عضویت' : 'Joined'}</th>
                  <th scope="col">{lang === 'fa' ? 'آخرین ورود' : 'Last Active'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.uid}>
                    <td>
                      <strong>{u.displayName || '—'}</strong>
                    </td>
                    <td dir="ltr">{u.email}</td>
                    <td>
                      <span className={`aud-badge ${u.role === 'admin' ? 'aud-professor' : 'aud-student'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{u.booksCount}</td>
                    <td>{fmtDate(u.createdAtMs)}</td>
                    <td>{fmtDate(u.lastLoginAtMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.close()}>
            {lang === 'fa' ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
