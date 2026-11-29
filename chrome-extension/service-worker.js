// Notebook Assistant — Manifest V3 Service Worker
// Ephemeral by design: all pending transfer state is persisted in chrome.storage.local.

const STORAGE_QUEUE_KEY = 'notebook_assistant_pending_files';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      // Chunked transfer protocol (avoids Chrome's 64MB single-message IPC limit on large books)
      if (message?.type === 'NA_QUEUE_START') {
        await chrome.storage.local.set({
          [STORAGE_QUEUE_KEY]: {
            bookTitle: String(message.bookTitle || 'Notebook Assistant'),
            files: [],
            queuedAt: Date.now(),
          },
        });
        sendResponse({ ok: true });
        return;
      }

      if (message?.type === 'NA_QUEUE_ADD_FILE') {
        const data = await chrome.storage.local.get(STORAGE_QUEUE_KEY);
        const queue = data[STORAGE_QUEUE_KEY] || {
          bookTitle: 'Notebook Assistant',
          files: [],
          queuedAt: Date.now(),
        };
        if (message.file) {
          queue.files.push(message.file);
        }
        await chrome.storage.local.set({ [STORAGE_QUEUE_KEY]: queue });
        sendResponse({ ok: true, count: queue.files.length });
        return;
      }

      if (message?.type === 'NA_QUEUE_FINISH') {
        const data = await chrome.storage.local.get(STORAGE_QUEUE_KEY);
        const queue = data[STORAGE_QUEUE_KEY];
        const count = queue?.files?.length || 0;
        await chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
        await chrome.action.setBadgeBackgroundColor({ color: '#00A99D' });

        const tabs = await chrome.tabs.query({ url: 'https://notebooklm.google.com/*' });
        if (tabs.length > 0 && tabs[0].id !== undefined) {
          await chrome.tabs.update(tabs[0].id, { active: true });
          if (tabs[0].windowId !== undefined) {
            await chrome.windows.update(tabs[0].windowId, { focused: true });
          }
          try {
            await chrome.tabs.sendMessage(tabs[0].id, { type: 'NA_REFRESH_PANEL' });
          } catch {
            // Tab may still be loading
          }
        } else {
          await chrome.tabs.create({ url: 'https://notebooklm.google.com/' });
        }

        sendResponse({ ok: true, count });
        return;
      }

      if (message?.type === 'NA_GET_QUEUE') {
        const data = await chrome.storage.local.get(STORAGE_QUEUE_KEY);
        sendResponse({ ok: true, queue: data[STORAGE_QUEUE_KEY] || null });
        return;
      }

      if (message?.type === 'NA_CLEAR_QUEUE') {
        await chrome.storage.local.remove(STORAGE_QUEUE_KEY);
        await chrome.action.setBadgeText({ text: '' });
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, error: 'Unknown message type' });
    } catch (err) {
      sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  })();

  return true; // Keep message channel open for async response
});
