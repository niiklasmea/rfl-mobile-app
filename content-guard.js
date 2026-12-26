// Prevent ordinary copying without interfering with typing, paste or autofill.
(() => {
  const prevent = event => event.preventDefault();
  const field = event => event.target?.matches?.('input, textarea');
  for (const type of ['copy', 'cut', 'dragstart']) {
    document.addEventListener(type, prevent, true);
  }
  for (const type of ['selectstart', 'contextmenu']) {
    document.addEventListener(type, event => {
      if (!field(event)) prevent(event);
    }, true);
  }
  document.addEventListener('keydown', event => {
    if (event.altKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    const shortcut = event.ctrlKey || event.metaKey;
    if ((shortcut && (key === 'c' || key === 'x' || key === 'insert')) ||
        (shortcut && key === 'a' && !field(event)) ||
        (event.shiftKey && key === 'delete')) prevent(event);
  }, true);
})();
