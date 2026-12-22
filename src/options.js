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

  const cmdSwitcherInput = document.getElementById('cmd-switcher-input');
  const cmdSwitcherReset = document.getElementById('cmd-switcher-reset');
  const cmdSwitcherClear = document.getElementById('cmd-switcher-clear');
  const cmdLauncherInput = document.getElementById('cmd-launcher-input');
  const cmdLauncherReset = document.getElementById('cmd-launcher-reset');
  const cmdLauncherClear = document.getElementById('cmd-launcher-clear');
  const cmdStatusEl = document.getElementById('cmd-status');

  const matcher = globalThis.TabPeekMatcher;
  const isMac = /mac/i.test(
    (navigator.userAgentData && navigator.userAgentData.platform) ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  );

  let statusTimer = null;
  let cmdStatusTimer = null;

  function showStatus(text) {
    statusEl.textContent = text;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusEl.textContent = '';
      statusTimer = null;
    }, 2400);
  }

  function showCmdStatus(text, isError = false) {
    if (!cmdStatusEl) return;
    cmdStatusEl.textContent = text;
    cmdStatusEl.classList.toggle('is-error', Boolean(isError));
    if (cmdStatusTimer) clearTimeout(cmdStatusTimer);
    cmdStatusTimer = setTimeout(() => {
      cmdStatusEl.textContent = '';
      cmdStatusEl.classList.remove('is-error');
      cmdStatusTimer = null;
    }, 2800);
  }

  function loadCommands() {
    if (!browser.commands || typeof browser.commands.getAll !== 'function') {
      return Promise.resolve();
    }
    return browser.commands
      .getAll()
      .then((cmds) => {
        if (!Array.isArray(cmds)) return;
        const switcher = cmds.find((c) => c && c.name === 'open-tab-switcher');
        const launcher = cmds.find((c) => c && c.name === 'open-new-tab-launcher');
        if (cmdSwitcherInput) {
          cmdSwitcherInput.value = switcher && switcher.shortcut ? switcher.shortcut : '';
        }
        if (cmdLauncherInput) {
          cmdLauncherInput.value = launcher && launcher.shortcut ? launcher.shortcut : '';
        }
      })
      .catch(() => {});
  }

  function bindCommandRow(name, inputEl, resetBtn, clearBtn) {
    if (!inputEl || !browser.commands) return;

    inputEl.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Tab') return;
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        inputEl.blur();
        return;
      }

      if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        browser.commands
          .update({ name, shortcut: '' })
          .then(() => loadCommands())
          .then(() => {
            showCmdStatus('Shortcut cleared');
            inputEl.blur();
          })
          .catch(() => showCmdStatus('Failed to clear shortcut', true));
        return;
      }

      const shortcut = matcher && typeof matcher.eventToCommandShortcut === 'function'
        ? matcher.eventToCommandShortcut(e, isMac)
        : null;
      if (!shortcut) {
        const hint = isMac
          ? 'Use Ctrl/Alt/Command (+ Shift) + Key, or F1–F19'
          : 'Use Ctrl/Alt (+ Shift) + Key, or F1–F19';
        showCmdStatus(hint, true);
        return;
      }

      browser.commands
        .update({ name, shortcut })
        .then(() => loadCommands())
        .then(() => {
          showCmdStatus(`Updated to ${shortcut}`);
          inputEl.blur();
        })
        .catch(() => showCmdStatus(`Invalid or unavailable shortcut: ${shortcut}`, true));
    });

    if (resetBtn && typeof browser.commands.reset === 'function') {
      resetBtn.addEventListener('click', () => {
        browser.commands
          .reset(name)
          .then(() => loadCommands())
          .then(() => showCmdStatus('Reset to default shortcut'))
          .catch(() => showCmdStatus('Failed to reset shortcut', true));
      });
    }

    if (clearBtn && typeof browser.commands.update === 'function') {
      clearBtn.addEventListener('click', () => {
        browser.commands
          .update({ name, shortcut: '' })
          .then(() => loadCommands())
          .then(() => showCmdStatus('Shortcut cleared'))
          .catch(() => showCmdStatus('Failed to clear shortcut', true));
      });
    }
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

  bindCommandRow('open-tab-switcher', cmdSwitcherInput, cmdSwitcherReset, cmdSwitcherClear);
  bindCommandRow('open-new-tab-launcher', cmdLauncherInput, cmdLauncherReset, cmdLauncherClear);
  loadCommands();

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
