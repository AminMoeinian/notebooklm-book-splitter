// Notebook Assistant — Manifest V3 Service Worker
// Ephemeral by design: all pending transfer state is persisted in chrome.storage.local.

const STORAGE_QUEUE_KEY = 'notebook_assistant_pending_files';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === 'NA_QUEUE_FILES') {
        const payload = {
          bookTitle: String(message.bookTitle || 'Notebook Assistant'),
          files: Array.isArray(message.files) ? message.files : [],
          queuedAt: Date.now(),
        };

        await chrome.storage.local.set({ [STORAGE_QUEUE_KEY]: payload });
        await chrome.action.setBadgeText({ text: String(payload.files.length) });
        await chrome.action.setBadgeBackgroundColor({ color: '#00A99D' });

        // Focus an existing NotebookLM tab or open a new one
        const tabs = await chrome.tabs.query({ url: 'https://notebooklm.google.com/*' });
        if (tabs.length > 0 && tabs[0].id !== undefined) {
          await chrome.tabs.update(tabs[0].id, { active: true });
          if (tabs[0].windowId !== undefined) {
            await chrome.windows.update(tabs[0].windowId, { focused: true });
          }
          try {
            await chrome.tabs.sendMessage(tabs[0].id, { type: 'NA_REFRESH_PANEL' });
          } catch {
            // Tab may still be loading; injector reads storage on load
          }
        } else {
          await chrome.tabs.create({ url: 'https://notebooklm.google.com/' });
        }

        sendResponse({ ok: true, count: payload.files.length });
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
