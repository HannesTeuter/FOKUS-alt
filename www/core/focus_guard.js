/**
 * focus_guard.js – Verhindert den Windows/Electron-Fokusverlust bei Eingabefeldern
 * (nach alert/confirm, Seitenwechseln oder iFrame-Klicks)
 */
(function() {
  if (window.__FOKUS_FOCUS_GUARD__) return;
  window.__FOKUS_FOCUS_GUARD__ = true;

  function restoreWindowAndInputFocus(targetEl) {
    try {
      window.focus();
      if (window.electronAPI && typeof window.electronAPI.refocusWindow === 'function') {
        window.electronAPI.refocusWindow();
      } else if (window.parent && window.parent !== window && window.parent.electronAPI && typeof window.parent.electronAPI.refocusWindow === 'function') {
        window.parent.electronAPI.refocusWindow();
      }
      if (targetEl && typeof targetEl.focus === 'function' && !targetEl.disabled && !targetEl.readOnly) {
        targetEl.focus();
      }
    } catch (e) {}
  }

  const origAlert = window.alert.bind(window);
  window.alert = function(msg) {
    const prevEl = document.activeElement;
    const res = origAlert(msg);
    setTimeout(() => restoreWindowAndInputFocus(prevEl), 20);
    return res;
  };

  const origConfirm = window.confirm.bind(window);
  window.confirm = function(msg) {
    const prevEl = document.activeElement;
    const res = origConfirm(msg);
    setTimeout(() => restoreWindowAndInputFocus(prevEl), 20);
    return res;
  };

  document.addEventListener('pointerdown', (e) => {
    const el = e.target && e.target.closest('input, textarea, select, [contenteditable="true"]');
    if (!el || el.disabled || el.readOnly) return;
    if (!document.hasFocus()) {
      restoreWindowAndInputFocus(el);
    }
  }, true);
})();
