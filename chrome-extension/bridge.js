// Bridge content script running on Notebook Assistant web app pages.
// Announces extension availability and forwards split files to the service worker.

document.documentElement.dataset.notebookAssistantExt = '1.0.0';

window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'NA_WEB_PING') {
    window.postMessage({ type: 'NA_EXT_PONG', version: '1.0.0' }, '*');
    return;
  }

  if (msg.type === 'NA_WEB_SEND_FILES') {
    (async () => {
      try {
        const res = await chrome.runtime.sendMessage({
          type: 'NA_QUEUE_FILES',
          bookTitle: msg.bookTitle,
          files: msg.files,
        });
        window.postMessage(
          {
            type: 'NA_EXT_SEND_RESULT',
            ok: Boolean(res?.ok),
            count: res?.count || 0,
            error: res?.error,
          },
          '*'
        );
      } catch (err) {
        window.postMessage(
          {
            type: 'NA_EXT_SEND_RESULT',
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          },
          '*'
        );
      }
    })();
  }
});
