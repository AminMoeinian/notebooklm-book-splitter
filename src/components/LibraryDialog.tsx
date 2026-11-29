import { useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Cloud,
  Folder,
  FolderPlus,
  HardDrive,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, LibraryFolder, SavedBookEntry } from '../types';

interface LibraryDialogProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  isSignedIn: boolean;
  folders: LibraryFolder[];
  savedBooks: SavedBookEntry[];
  hasLoadedPdf: boolean;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onApplySavedChapters: (entry: SavedBookEntry) => void;
  onDeleteBook: (id: string) => void;
}

export function LibraryDialog({
  open,
  onClose,
  lang,
  isSignedIn,
  folders,
  savedBooks,
  hasLoadedPdf,
  onCreateFolder,
  onDeleteFolder,
  onApplySavedChapters,
  onDeleteBook,
}: LibraryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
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

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed);
    setNewFolderName('');
  };

  const filteredBooks =
    selectedFolder === 'all'
      ? savedBooks
      : savedBooks.filter((b) => b.folderId === selectedFolder);

  const folderNameById = (id: string) =>
    folders.find((f) => f.id === id)?.name || (lang === 'fa' ? 'عمومی' : 'General');

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-xl"
      aria-labelledby="library-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id="library-dialog-title" className="dialog-title">
          <BookMarked size={20} aria-hidden="true" />
          <span>{lang === 'fa' ? 'کتابخانه و فولدرهای من' : 'My Library & Folders'}</span>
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
        <div className={`banner ${isSignedIn ? 'banner-success' : 'banner-info'}`}>
          <div className="banner-content">
            {isSignedIn ? <Cloud size={16} aria-hidden="true" /> : <HardDrive size={16} aria-hidden="true" />}
            <span>
              {isSignedIn
                ? lang === 'fa'
                  ? 'همگام‌سازی ابری فعال است — فولدرها، فصل‌بندی‌ها و متن کتاب‌های ذخیره‌شده به‌صورت خصوصی در حساب کاربری شما و روی همه دستگاه‌ها در دسترس هستند.'
                  : 'Cloud sync is active — your folders, chapters, and saved book Markdown sync privately across all your devices.'
                : lang === 'fa'
                  ? 'حالت مهمان: کتابخانه روی این مرورگر ذخیره می‌شود. با ورود رایگان به حساب کاربری، روی همه دستگاه‌ها همگام می‌شود.'
                  : 'Guest mode: saved in this browser. Sign in for free to sync your library across all devices.'}
            </span>
          </div>
        </div>

        {/* Folder pills + Create new folder */}
        <div className="folder-bar">
          <div className="prompt-tabs" role="tablist" aria-label="Folders">
            <button
              type="button"
              role="tab"
              aria-selected={selectedFolder === 'all'}
              className={`prompt-tab ${selectedFolder === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedFolder('all')}
            >
              <Folder size={14} aria-hidden="true" />
              <span>{lang === 'fa' ? 'همه کتاب‌ها' : 'All Books'}</span>
              <span className="tab-count">{savedBooks.length}</span>
            </button>

            {folders.map((folder) => {
              const count = savedBooks.filter((b) => b.folderId === folder.id).length;
              return (
                <div key={folder.id} className="folder-tab-wrap">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedFolder === folder.id}
                    className={`prompt-tab ${selectedFolder === folder.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedFolder(folder.id)}
                  >
                    <Folder size={14} aria-hidden="true" />
                    <span>{folder.name}</span>
                    <span className="tab-count">{count}</span>
                  </button>
                  {folders.length > 1 && (
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      style={{ inlineSize: 24, blockSize: 24 }}
                      title={lang === 'fa' ? 'حذف فولدر' : 'Delete folder'}
                      aria-label={lang === 'fa' ? 'حذف فولدر' : 'Delete folder'}
                      onClick={() => {
                        if (selectedFolder === folder.id) setSelectedFolder('all');
                        onDeleteFolder(folder.id);
                      }}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddFolder} className="input-with-actions">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder={
                lang === 'fa' ? 'نام فولدر جدید (مثلاً: ترم بهار ۱۴۰۵)...' : 'New folder name (e.g. Spring Course)...'
              }
              className="text-input"
            />
            <button type="submit" className="btn btn-secondary btn-sm" disabled={!newFolderName.trim()}>
              <FolderPlus size={15} aria-hidden="true" />
              <span>{lang === 'fa' ? 'ساخت فولدر' : 'Add Folder'}</span>
            </button>
          </form>
        </div>

        {/* Saved Books List */}
        {filteredBooks.length === 0 ? (
          <div className="empty-library">
            <BookMarked size={32} aria-hidden="true" />
            <p>
              {lang === 'fa'
                ? 'هنوز کتابی در این فولدر ذخیره نشده است. پس از باز کردن فایل، روی دکمه «ذخیره در کتابخانه» کلیک کنید.'
                : 'No books saved in this folder yet. After opening a document, click "Save to Library" to keep its chapter map.'}
            </p>
          </div>
        ) : (
          <div className="prompt-cards">
            {filteredBooks.map((entry) => (
              <div key={entry.id} className="prompt-card">
                <div className="prompt-card-header">
                  <div>
                    <div className="prompt-title-row">
                      <h2>{entry.fileName}</h2>
                      <span className="aud-badge aud-student">{folderNameById(entry.folderId)}</span>
                    </div>
                    <p className="prompt-sub">
                      {entry.chapters.length} {lang === 'fa' ? 'فصل' : 'sections'} • {entry.pageCount}{' '}
                      {lang === 'fa' ? 'صفحه' : 'pages'} •{' '}
                      {new Date(entry.savedAt).toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US')}
                    </p>
                  </div>

                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      disabled={!hasLoadedPdf && !entry.chapters.some((c) => Boolean(c.markdownContent))}
                      title={
                        hasLoadedPdf
                          ? lang === 'fa'
                            ? 'اعمال این فصل‌بندی روی فایل فعلی'
                            : 'Apply these chapters to current file'
                          : entry.chapters.some((c) => Boolean(c.markdownContent))
                            ? lang === 'fa'
                              ? 'باز کردن مستقیم متن‌های ذخیره‌شده بدون نیاز به آپلود مجدد'
                              : 'Open saved Markdown chapters directly without re-uploading'
                            : lang === 'fa'
                              ? 'برای فایل‌های PDF ابتدا فایل اصلی را انتخاب کنید'
                              : 'Open the original PDF first'
                      }
                      onClick={() => {
                        onApplySavedChapters(entry);
                        dialogRef.current?.close();
                      }}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>
                        {!hasLoadedPdf && entry.chapters.some((c) => Boolean(c.markdownContent))
                          ? lang === 'fa'
                            ? 'باز کردن مستقیم'
                            : 'Open Saved'
                          : lang === 'fa'
                            ? 'بارگذاری فصل‌ها'
                            : 'Load Chapters'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      aria-label={lang === 'fa' ? 'حذف' : 'Delete'}
                      onClick={() => onDeleteBook(entry.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
