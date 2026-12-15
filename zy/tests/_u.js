(async () => {
  const mk = (v, col) => {
    const d = document.createElement('div');
    d.className = 'unC ' + col;
    const s = document.createElement('span');
    s.className = 'unBig' + (/^[0-9]$/.test(v) ? '' : ' sym');
    s.textContent = v;
    d.appendChild(s);
    return d;
  };
  const host = document.getElementById('ogBoard') || document.body;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;padding:14px;background:#16301f;';
  ['r', 'y', 'g', 'b', 'wild'].forEach(c => ['🚫', '❐', '⇆', '⎗', '💠', '🌀', '7'].forEach(v => wrap.appendChild(mk(v, c))));
  host.prepend(wrap);
  const dl = document.createElement('div');
  dl.style.cssText = 'position:fixed;left:0;bottom:0;background:#fff;color:#000;font:14px monospace;padding:6px;z-index:99';
  dl.textContent = 'glyph preview';
  document.body.appendChild(dl);
  return 'ok';
})()
