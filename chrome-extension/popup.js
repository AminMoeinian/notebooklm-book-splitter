async function init() {
  const statusEl = document.getElementById('queue-status');
  const clearBtn = document.getElementById('clear-queue');
  const openAppBtn = document.getElementById('open-app');
  const openNlmBtn = document.getElementById('open-nlm');

  const res = await chrome.runtime.sendMessage({ type: 'NA_GET_QUEUE' });
  const count = res?.queue?.files?.length || 0;

  if (count > 0) {
    statusEl.textContent = `${count} files ready for NotebookLM (${res.queue.bookTitle})`;
    clearBtn.hidden = false;
  } else {
    statusEl.textContent = 'Connected & ready! Split a book on Notebook Assistant.';
  }

  openAppBtn.addEventListener('click', async () => {
    await chrome.tabs.create({ url: 'https://aminmoeinian.github.io/notebooklm-book-splitter/' });
  });

  openNlmBtn.addEventListener('click', async () => {
    await chrome.tabs.create({ url: 'https://notebooklm.google.com/' });
  });

  clearBtn.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'NA_CLEAR_QUEUE' });
    statusEl.textContent = 'Queue cleared.';
    clearBtn.hidden = true;
  });
}

void init();
