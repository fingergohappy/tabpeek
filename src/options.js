(function () {
  'use strict';

  const form = document.getElementById('options-form');
  const enabledInput = document.getElementById('enabled');
  const triggerKeyInput = document.getElementById('trigger-key');
  const newTabEnabledInput = document.getElementById('new-tab-enabled');
  const newTabTriggerKeyInput = document.getElementById('new-tab-trigger-key');
  const historySuggestionsInput = document.getElementById('history-suggestions');
  const customNewTabPageInput = document.getElementById('custom-newtab-page');
  const excludedHostsInput = document.getElementById('excluded-hosts');
  const clearCacheBtn = document.getElementById('clear-cache');
  const statusEl = document.getElementById('status');

  let statusTimer = null;

  function showStatus(text) {
    statusEl.textContent = text;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusEl.textContent = '';
      statusTimer = null;
    }, 2400);
  }

  function applySettings(settings) {
    const data = settings && typeof settings === 'object' ? settings : {};
    enabledInput.checked = typeof data.enabled === 'boolean' ? data.enabled : true;
    triggerKeyInput.value = typeof data.triggerKey === 'string' && data.triggerKey ? data.triggerKey : 'T';
    newTabEnabledInput.checked = typeof data.newTabEnabled === 'boolean' ? data.newTabEnabled : true;
    newTabTriggerKeyInput.value = typeof data.newTabTriggerKey === 'string' && data.newTabTriggerKey ? data.newTabTriggerKey : 't';
    historySuggestionsInput.checked = typeof data.historySuggestionsEnabled === 'boolean' ? data.historySuggestionsEnabled : true;
    customNewTabPageInput.checked = typeof data.customNewTabEnabled === 'boolean' ? data.customNewTabEnabled : false;
    excludedHostsInput.value = Array.isArray(data.excludedHosts) ? data.excludedHosts.join('\n') : '';
  }

  browser.runtime
    .sendMessage({ type: 'GET_SETTINGS' })
    .then(applySettings)
    .catch(() => showStatus('Failed to load settings'));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const triggerKey = triggerKeyInput.value.trim() || 'T';
    const newTabTriggerKey = newTabTriggerKeyInput.value.trim() || 't';
    const excludedHosts = excludedHostsInput.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    browser.runtime
      .sendMessage({
        type: 'SAVE_SETTINGS',
        settings: {
          enabled: enabledInput.checked,
          triggerKey,
          newTabEnabled: newTabEnabledInput.checked,
          newTabTriggerKey,
          historySuggestionsEnabled: historySuggestionsInput.checked,
          customNewTabEnabled: customNewTabPageInput.checked,
          excludedHosts
        }
      })
      .then((saved) => {
        applySettings(saved);
        showStatus('Saved');
      })
      .catch(() => showStatus('Failed to save'));
  });

  clearCacheBtn.addEventListener('click', () => {
    browser.runtime
      .sendMessage({ type: 'CLEAR_CACHE' })
      .then(() => showStatus('Preview & content cache cleared'))
      .catch(() => showStatus('Failed to clear cache'));
  });
})();
