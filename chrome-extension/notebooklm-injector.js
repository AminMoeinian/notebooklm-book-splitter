// Runs inside https://notebooklm.google.com/*
// Displays a clean floating panel when files are queued from Notebook Assistant
// and injects them directly into NotebookLM's upload input/dropzone on user click.

const PANEL_ID = 'notebook-assistant-floating-panel';

function base64ToFile(item) {
  const binary = atob(item.base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], item.name, { type: item.mimeType || 'application/octet-stream' });
}

function findFileInput() {
  const inputs = Array.from(document.querySelectorAll('input[type="file"]'));
  return inputs.find((el) => !el.disabled) || null;
}

function tryClickAddSourceButton() {
  const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
  const target = buttons.find((b) => {
    const txt = (b.textContent || '').trim().toLowerCase();
    return (
      txt.includes('add source') ||
      txt.includes('upload') ||
      txt.includes('افزودن منبع') ||
      txt.includes('بارگذاری')
    );
  });
  if (target) {
    target.click();
    return true;
  }
  return false;
}

async function injectFilesIntoNotebookLM(filesList, statusEl) {
  let fileInput = findFileInput();

  if (!fileInput) {
    statusEl.textContent = 'Opening NotebookLM upload dialog...';
    tryClickAddSourceButton();
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 350));
      fileInput = findFileInput();
      if (fileInput) break;
    }
  }

  if (!fileInput) {
    statusEl.textContent =
      'Please open a Notebook and click "Add source" first, then click Upload again.';
    return false;
  }

  const dt = new DataTransfer();
  for (const item of filesList) {
    dt.items.add(base64ToFile(item));
  }

  fileInput.files = dt.files;
  fileInput.dispatchEvent(new Event('input', { bubbles: true }));
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));

  statusEl.textContent = `Sent ${filesList.length} files to NotebookLM!`;
  return true;
}

function removePanel() {
  document.getElementById(PANEL_ID)?.remove();
}

function renderPanel(queue) {
  removePanel();
  if (!queue || !Array.isArray(queue.files) || queue.files.length === 0) return;

  const panel = document.createElement('div');
  panel.id = PANEL_ID;
  panel.style.cssText = [
    'position: fixed',
    'bottom: 20px',
    'right: 20px',
    'z-index: 2147483647',
    'width: 340px',
    'max-width: calc(100vw - 32px)',
    'background: #ffffff',
    'color: #0f172a',
    'border: 1px solid #cbd5e1',
    'border-top: 4px solid #002b49',
    'border-radius: 14px',
    'box-shadow: 0 14px 36px rgba(0, 43, 73, 0.22)',
    'padding: 14px 16px',
    'font-family: system-ui, -apple-system, sans-serif',
    'font-size: 13px',
    'line-height: 1.5',
  ].join(';');

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';

  const title = document.createElement('strong');
  title.textContent = `Notebook Assistant (${queue.files.length} files ready)`;
  title.style.color = '#002b49';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.style.cssText =
    'border:none;background:transparent;cursor:pointer;font-size:15px;color:#64748b;padding:2px 6px;';
  closeBtn.addEventListener('click', () => removePanel());

  header.append(title, closeBtn);

  const subtitle = document.createElement('div');
  subtitle.textContent = `${queue.bookTitle}`;
  subtitle.style.cssText = 'color:#475569;font-size:12px;margin-bottom:10px;word-break:break-word;';

  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'font-size:12px;color:#008278;font-weight:600;margin-bottom:10px;';
  statusEl.textContent = 'Open any Notebook, then click "Auto-Upload All" below.';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;';

  const uploadBtn = document.createElement('button');
  uploadBtn.type = 'button';
  uploadBtn.textContent = `Auto-Upload ${queue.files.length} Files`;
  uploadBtn.style.cssText =
    'flex:1;border:none;border-radius:9px;padding:9px 12px;background:#00a99d;color:#fff;font-weight:700;cursor:pointer;';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.textContent = 'Clear';
  clearBtn.style.cssText =
    'border:1px solid #cbd5e1;border-radius:9px;padding:9px 12px;background:#f8fafc;color:#334155;font-weight:600;cursor:pointer;';

  uploadBtn.addEventListener('click', async () => {
    uploadBtn.disabled = true;
    uploadBtn.style.opacity = '0.6';
    const ok = await injectFilesIntoNotebookLM(queue.files, statusEl);
    uploadBtn.disabled = false;
    uploadBtn.style.opacity = '1';
    if (ok) {
      await chrome.runtime.sendMessage({ type: 'NA_CLEAR_QUEUE' });
      setTimeout(() => removePanel(), 3500);
    }
  });

  clearBtn.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'NA_CLEAR_QUEUE' });
    removePanel();
  });

  btnRow.append(uploadBtn, clearBtn);
  panel.append(header, subtitle, statusEl, btnRow);
  document.body.appendChild(panel);
}

async function refreshPanel() {
  try {
    const res = await chrome.runtime.sendMessage({ type: 'NA_GET_QUEUE' });
    if (res?.ok && res.queue) {
      renderPanel(res.queue);
    }
  } catch {
    // Ignore
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'NA_REFRESH_PANEL') {
    void refreshPanel();
  }
});

void refreshPanel();
