// Bridge content script running on Notebook Assistant web app pages.
// Uses chunked per-file messages to bypass Chrome's 64MB single-message IPC limit.

document.documentElement.dataset.notebookAssistantExt = '1.1.0';

window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'NA_WEB_PING') {
    window.postMessage({ type: 'NA_EXT_PONG', version: '1.1.0' }, '*');
    return;
  }

  if (msg.type === 'NA_WEB_SEND_FILES') {
    (async () => {
      try {
        const files = Array.isArray(msg.files) ? msg.files : [];
        const startRes = await chrome.runtime.sendMessage({
          type: 'NA_QUEUE_START',
          bookTitle: msg.bookTitle,
        });
        if (!startRes?.ok) throw new Error(startRes?.error || 'Failed to start transfer');

        for (let i = 0; i < files.length; i++) {
          const addRes = await chrome.runtime.sendMessage({
            type: 'NA_QUEUE_ADD_FILE',
            file: files[i],
          });
          if (!addRes?.ok) throw new Error(addRes?.error || `Failed transferring file ${i + 1}`);
        }

        const finishRes = await chrome.runtime.sendMessage({
          type: 'NA_QUEUE_FINISH',
        });

        window.postMessage(
          {
            type: 'NA_EXT_SEND_RESULT',
            ok: Boolean(finishRes?.ok),
            count: finishRes?.count || files.length,
            error: finishRes?.error,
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
