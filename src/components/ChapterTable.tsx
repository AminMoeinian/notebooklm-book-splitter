import { AlertTriangle, Download, Merge, Scissors, Trash2 } from 'lucide-react';
import type { ChapterItem, Language } from '../types';
import { translations } from '../i18n';

interface ChapterTableProps {
  chapters: ChapterItem[];
  totalPages: number;
  lang: Language;
  onUpdate: (id: string, patch: Partial<ChapterItem>) => void;
  onSplitHalf: (id: string) => void;
  onMergeNext: (id: string) => void;
  onDownloadSingle: (chapter: ChapterItem, indexNumber: number) => void;
  onDelete: (id: string) => void;
}

export function ChapterTable({
  chapters,
  totalPages,
  lang,
  onUpdate,
  onSplitHalf,
  onMergeNext,
  onDownloadSingle,
  onDelete,
}: ChapterTableProps) {
  const t = translations[lang];

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="chapters-table-heading"
      className="table-wrapper"
      style={
        {
          '--label-select': `"${t.colSelect}"`,
          '--label-title': `"${t.colTitle}"`,
          '--label-start': `"${t.colStart}"`,
          '--label-end': `"${t.colEnd}"`,
          '--label-pages': `"${t.colPages}"`,
          '--label-actions': `"${t.colActions}"`,
        } as React.CSSProperties
      }
    >
      <table className="chapters-table">
        <thead>
          <tr>
            <th scope="col" className="col-index">
              {t.colIndex}
            </th>
            <th scope="col" className="col-select">
              {t.colSelect}
            </th>
            <th scope="col" className="col-title">
              {t.colTitle}
            </th>
            <th scope="col" className="col-num">
              {t.colStart}
            </th>
            <th scope="col" className="col-num">
              {t.colEnd}
            </th>
            <th scope="col" className="col-pages">
              {t.colPages}
            </th>
            <th scope="col" className="col-actions">
              {t.colActions}
            </th>
          </tr>
        </thead>
        <tbody>
          {chapters.map((ch, idx) => {
            const pageCount = Math.max(0, ch.endPage - ch.startPage + 1);
            const isLong = pageCount > 40;
            const num = String(idx + 1).padStart(2, '0');

            return (
              <tr key={ch.id} className={!ch.selected ? 'is-unselected' : ''}>
                <th scope="row" className="row-index">
                  {num}
                </th>
                <td className="cell-select">
                  <input
                    type="checkbox"
                    checked={ch.selected}
                    aria-label={`${t.colSelect} ${ch.title}`}
                    onChange={(e) => onUpdate(ch.id, { selected: e.target.checked })}
                  />
                </td>
                <td className="cell-title">
                  <input
                    type="text"
                    dir="auto"
                    value={ch.title}
                    aria-label={t.colTitle}
                    onChange={(e) => onUpdate(ch.id, { title: e.target.value })}
                    className="table-input title-input"
                  />
                </td>
                <td className="cell-start">
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={ch.startPage}
                    aria-label={t.colStart}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(totalPages, Number(e.target.value) || 1));
                      onUpdate(ch.id, {
                        startPage: val,
                        endPage: Math.max(val, ch.endPage),
                      });
                    }}
                    className="table-input num-input"
                  />
                </td>
                <td className="cell-end">
                  <input
                    type="number"
                    min={ch.startPage}
                    max={totalPages}
                    value={ch.endPage}
                    aria-label={t.colEnd}
                    onChange={(e) => {
                      const val = Math.max(ch.startPage, Math.min(totalPages, Number(e.target.value) || ch.startPage));
                      onUpdate(ch.id, { endPage: val });
                    }}
                    className="table-input num-input"
                  />
                </td>
                <td className="cell-pages">
                  <span className={`page-badge ${isLong ? 'is-warn' : ''}`} title={isLong ? t.longChapterTip : undefined}>
                    {isLong && <AlertTriangle size={13} aria-hidden="true" />}
                    <span>{pageCount}</span>
                  </span>
                </td>
                <td className="cell-actions">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title={t.splitInHalfTitle}
                      aria-label={t.splitInHalfTitle}
                      disabled={pageCount < 2}
                      onClick={() => onSplitHalf(ch.id)}
                    >
                      <Scissors size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title={lang === 'fa' ? 'ادغام با فصل بعدی' : 'Merge with next section'}
                      aria-label={lang === 'fa' ? 'ادغام با فصل بعدی' : 'Merge with next section'}
                      disabled={idx === chapters.length - 1}
                      onClick={() => onMergeNext(ch.id)}
                    >
                      <Merge size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title={t.downloadSingleTitle}
                      aria-label={t.downloadSingleTitle}
                      onClick={() => onDownloadSingle(ch, idx + 1)}
                    >
                      <Download size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      title={t.deleteChapterTitle}
                      aria-label={t.deleteChapterTitle}
                      onClick={() => onDelete(ch.id)}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
