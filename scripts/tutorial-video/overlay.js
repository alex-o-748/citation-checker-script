// Injected into every page: a visible cursor with a click ring, a caption
// bar, and full-screen title cards. Nothing here touches the script under test.
(() => {
  if (window.__demo) return;
  const css = `
  #demo-cursor{position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:opacity .2s}
  #demo-ring{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid rgba(108,43,217,.85);z-index:2147483646;pointer-events:none;opacity:0}
  #demo-ring.go{animation:demoRing .5s ease-out}
  @keyframes demoRing{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.25)}}
  #demo-caption{position:fixed;left:24px;bottom:26px;max-width:var(--demo-cap-w,780px);z-index:2147483645;pointer-events:none;
    background:rgba(20,20,28,.88);color:#fff;font:500 19px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
    padding:12px 18px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.25);opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}
  #demo-caption.show{opacity:1;transform:none}
  #demo-caption b{color:#ffd27a;font-weight:600}
  #demo-caption small{display:block;font-size:14px;opacity:.75;margin-top:4px;font-weight:400}
  #demo-card{position:fixed;inset:0;z-index:2147483644;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
    background:linear-gradient(135deg,#4a1fa8,#6c2bd9 55%,#7d3cf0);color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
    opacity:0;transition:opacity .6s;pointer-events:none;text-align:center;padding:40px}
  #demo-card.show{opacity:1}
  #demo-card h1{font:700 52px/1.15 inherit;margin:0;border:0;color:#fff;font-family:inherit}
  #demo-card h2{font:400 26px/1.4 inherit;margin:0;border:0;color:#efe6ff;font-family:inherit;max-width:980px}
  #demo-card .demo-list{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:1000px;margin-top:6px}
  #demo-card .demo-list span{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:7px 16px;font-size:19px}
  #demo-card .demo-foot{font-size:17px;color:#d9c8ff;margin-top:14px}
  #demo-card code{font:16px/1.4 ui-monospace,Menlo,Consolas,monospace;background:rgba(0,0,0,.25);padding:6px 12px;border-radius:6px;color:#fff}
  #demo-card svg{width:120px;height:92px}`;
  const LOGO = `<svg viewBox="2 0 65 50"><path d="M 38,47 L 38,32 L 24,3 L 13,3 Z" fill="#fff"/><path d="M 63,3 L 52,3 L 38,32 L 38,47 Z" fill="#fff"/><path d="M 25.456,6.351 A 13,13 0 1 0 25.456,27.649 L 21.728,22.324 A 6.5,6.5 0 1 1 21.728,11.676 Z" fill="#1abea0"/><path d="M 17.544,43.649 A 13,13 0 1 0 17.544,22.351 L 21.272,27.676 A 6.5,6.5 0 1 1 21.272,38.324 Z" fill="#1abea0"/><path d="M 63.479,10.678 A 6.5,6.5 0 1 0 53.176,10.228 L 56.862,7.647 A 2,2 0 1 1 60.032,7.786 Z" fill="#e6a23c"/><path d="M 53.5,17 L 58,17 L 63.5,9.5 L 59,9.5 Z" fill="#e6a23c"/><path d="M 52,20 L 65,20 L 65,15.5 L 52,15.5 Z" fill="#e6a23c"/></svg>`;
  function mount() {
    if (document.getElementById('demo-cursor')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'demo-cursor';
    c.innerHTML = '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M3 2 L3 21 L8.2 16.4 L11.6 24 L15 22.5 L11.7 15 L18.5 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const ring = document.createElement('div'); ring.id = 'demo-ring';
    const cap = document.createElement('div'); cap.id = 'demo-caption';
    const card = document.createElement('div'); card.id = 'demo-card';
    document.body.append(card, cap, ring, c);
    const pos = window.__demoPos || { x: 640, y: 360 };
    c.style.left = pos.x + 'px'; c.style.top = pos.y + 'px';
    document.addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    document.addEventListener('mousedown', e => { ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); }, true);
  }
  window.__demo = {
    mount,
    caption(html, width) {
      mount(); const el = document.getElementById('demo-caption');
      if (width) el.style.setProperty('--demo-cap-w', width + 'px');
      if (!html) { el.classList.remove('show'); return; }
      if (el.classList.contains('show')) {
        el.classList.remove('show');
        setTimeout(() => { el.innerHTML = html; el.classList.add('show'); }, 300);
      } else { el.innerHTML = html; el.classList.add('show'); }
    },
    card(html) {
      mount(); const el = document.getElementById('demo-card');
      if (!html) { el.classList.remove('show'); return; }
      el.innerHTML = html.replace('{logo}', LOGO); el.classList.add('show');
    },
    cursor(show) { mount(); document.getElementById('demo-cursor').style.opacity = show ? 1 : 0; },
  };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
