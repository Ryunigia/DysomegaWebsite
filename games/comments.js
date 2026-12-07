/* Dysomega game comments: a side panel that shows the game's Discord channel.
   Add to any game page:  <script src="comments.js" data-game="garage-wars" defer></script>
   (data-game must match a key in the worker's CHANNELS setting) */
(function () {
  'use strict';
  var API = 'https://comments.dysomega.workers.dev';
  var DISCORD_INVITE = 'https://discord.gg/CXse5P7Wj';

  API = API.replace(/\/+$/, ''); if (API && !/^https?:\/\//.test(API)) API = 'https://' + API; // tolerate a missing https://
  var me = document.currentScript;
  var game = (me && me.dataset.game) || location.pathname.split('/').pop().replace(/\.html?$/, '');
  if (window.__dysComments) return;
  window.__dysComments = true;

  var css = [
    '.dysc-btn{display:inline-flex;align-items:center;gap:6px;background:none;border:1px solid rgba(232,160,48,.3);color:#e8a030;font:600 12px Syne,system-ui,sans-serif;letter-spacing:.08em;padding:4px 10px;border-radius:2px;cursor:pointer;transition:background .2s}',
    '.dysc-btn:hover{background:rgba(232,160,48,.08)}',
    '.dysc-btn b{font:11px "Share Tech Mono",monospace;color:#8a8880;font-weight:400}',
    '.dysc-float{position:fixed;right:12px;bottom:12px;z-index:99998;background:#0e0e15;box-shadow:0 4px 18px rgba(0,0,0,.5);padding:8px 12px;border-radius:20px}',
    '@media(max-width:600px){.dysc-float{padding:7px 10px}.dysc-float .dysc-lbl{display:none}}',
    '.dysc-shade{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99998;opacity:0;pointer-events:none;transition:opacity .2s}',
    '.dysc-shade.open{opacity:1;pointer-events:auto}',
    '.dysc-panel{position:fixed;top:0;right:0;bottom:0;width:min(380px,100vw);z-index:99999;background:#0b0b0f;border-left:1px solid rgba(232,160,48,.3);color:#e8e6df;font:14px/1.5 Syne,system-ui,sans-serif;display:flex;flex-direction:column;transform:translateX(100%);transition:transform .25s ease}',
    '.dysc-panel.open{transform:none}',
    '.dysc-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.07)}',
    '.dysc-head h2{margin:0;font:700 15px Syne,system-ui,sans-serif;letter-spacing:.04em}',
    '.dysc-head small{display:block;font:11px "Share Tech Mono",monospace;color:#8a8880;letter-spacing:.06em}',
    '.dysc-x{background:none;border:0;color:#8a8880;font-size:24px;line-height:1;cursor:pointer;padding:2px 6px}',
    '.dysc-x:hover{color:#e8e6df}',
    '.dysc-list{flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:10px}',
    '.dysc-c{background:#111118;border:1px solid rgba(255,255,255,.07);border-radius:4px;padding:9px 12px}',
    '.dysc-c.mine{border-color:rgba(232,160,48,.35)}',
    '.dysc-meta{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}',
    '.dysc-name{font-weight:700;font-size:13px;color:#e8a030;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.dysc-c.dc .dysc-name{color:#8fa0ff}',
    '.dysc-tag{font:10px "Share Tech Mono",monospace;color:#8fa0ff;border:1px solid rgba(143,160,255,.35);border-radius:2px;padding:0 5px}',
    '.dysc-time{margin-left:auto;font:11px "Share Tech Mono",monospace;color:#4a4845;white-space:nowrap}',
    '.dysc-text{font-size:13px;color:#cfccc4;white-space:pre-wrap;word-wrap:break-word}',
    '.dysc-empty{color:#8a8880;font-size:13px;text-align:center;margin:auto 0;padding:24px 8px}',
    '.dysc-form{border-top:1px solid rgba(255,255,255,.07);padding:12px 16px 14px;display:flex;flex-direction:column;gap:8px}',
    '.dysc-form input,.dysc-form textarea{width:100%;box-sizing:border-box;background:#111118;border:1px solid rgba(255,255,255,.1);border-radius:3px;color:#e8e6df;font:13px Syne,system-ui,sans-serif;padding:8px 10px}',
    '.dysc-form textarea{min-height:70px;resize:vertical}',
    '.dysc-form input:focus,.dysc-form textarea:focus{outline:none;border-color:rgba(232,160,48,.6)}',
    '.dysc-row{display:flex;align-items:center;gap:10px}',
    '.dysc-count{font:11px "Share Tech Mono",monospace;color:#4a4845}',
    '.dysc-send{margin-left:auto;background:#e8a030;color:#0b0b0f;border:0;border-radius:2px;font:700 12px Syne,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:8px 16px;cursor:pointer}',
    '.dysc-send:disabled{opacity:.5;cursor:default}',
    '.dysc-msg{font-size:12px;min-height:1em;color:#8a8880}',
    '.dysc-msg.err{color:#ff8a7f}',
    '.dysc-note{font-size:11px;color:#4a4845;line-height:1.4}',
    '.dysc-note a{color:#8a8880}',
    '.dysc-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}'
  ].join('\n');

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + 'd ago';
    return new Date(iso).toLocaleDateString();
  }

  function init() {
    var style = el('style'); style.textContent = css; document.head.appendChild(style);

    var btn = el('button', 'dysc-btn', '💬 <span class="dysc-lbl">Comments</span> <b></b>');
    btn.setAttribute('aria-label', 'Comments');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    // sit next to the "All Games" link in the Dysomega nav when there is one
    var back = document.querySelector('nav a[href*="index.html#play"], .nav-back');
    if (back && back.parentNode) { back.parentNode.insertBefore(btn, back); btn.style.marginRight = '1rem'; if (back.parentNode.tagName === 'NAV') btn.style.marginLeft = 'auto'; }
    else { btn.classList.add('dysc-float'); document.body.appendChild(btn); }

    var shade = el('div', 'dysc-shade');
    var panel = el('aside', 'dysc-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Comments');
    panel.innerHTML =
      '<div class="dysc-head"><div><h2>Comments</h2><small>Live from the Dysomega Discord</small></div><button type="button" class="dysc-x" aria-label="Close comments">×</button></div>' +
      '<div class="dysc-list" aria-live="polite"></div>' +
      '<form class="dysc-form" novalidate>' +
        '<input class="dysc-name-in" maxlength="24" placeholder="Your name" autocomplete="nickname" aria-label="Your name">' +
        '<textarea class="dysc-text-in" maxlength="500" placeholder="Say something about the game…" aria-label="Comment"></textarea>' +
        '<input class="dysc-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<div class="dysc-row"><span class="dysc-count">0 / 500</span><button class="dysc-send" type="submit">Post</button></div>' +
        '<div class="dysc-msg" role="status"></div>' +
        '<div class="dysc-note">Comments appear in our Discord and here for everyone. Be kind; no links.' + (DISCORD_INVITE ? ' <a href="' + DISCORD_INVITE + '" target="_blank" rel="noopener">Join the Discord</a>' : '') + '</div>' +
      '</form>';
    document.body.appendChild(shade);
    document.body.appendChild(panel);

    var list = panel.querySelector('.dysc-list'), form = panel.querySelector('form'),
        nameIn = panel.querySelector('.dysc-name-in'), textIn = panel.querySelector('.dysc-text-in'),
        hp = panel.querySelector('.dysc-hp'), send = panel.querySelector('.dysc-send'),
        msg = panel.querySelector('.dysc-msg'), count = panel.querySelector('.dysc-count'),
        badge = btn.querySelector('b');
    nameIn.value = store('dysc-name') || '';
    var mine = JSON.parse(store('dysc-mine') || '[]'), timer = null, open = false, last = '';

    function setMsg(t, err) { msg.textContent = t || ''; msg.classList.toggle('err', !!err); }
    function render(items) {
      var key = items.map(function (c) { return c.id; }).join();
      badge.textContent = items.length ? String(items.length) : '';
      if (key === last && list.childElementCount) return;
      last = key;
      var atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
      list.innerHTML = '';
      if (!items.length) { list.appendChild(el('div', 'dysc-empty', 'No comments yet. Be the first!')); return; }
      items.forEach(function (c) {
        var d = el('div', 'dysc-c' + (c.src === 'discord' ? ' dc' : '') + (mine.indexOf(c.id) >= 0 ? ' mine' : ''));
        var meta = el('div', 'dysc-meta');
        var n = el('span', 'dysc-name'); n.textContent = c.name; meta.appendChild(n);
        if (c.src === 'discord') meta.appendChild(el('span', 'dysc-tag', 'DISCORD'));
        var t = el('span', 'dysc-time'); t.textContent = ago(c.time); t.title = new Date(c.time).toLocaleString(); meta.appendChild(t);
        var p = el('div', 'dysc-text'); p.textContent = c.text;
        d.appendChild(meta); d.appendChild(p); list.appendChild(d);
      });
      if (atBottom || !open) list.scrollTop = list.scrollHeight;
    }
    function load() {
      if (!API) { list.innerHTML = ''; list.appendChild(el('div', 'dysc-empty', 'Comments are coming soon.')); form.style.display = 'none'; return; }
      fetch(API + '/comments?game=' + encodeURIComponent(game)).then(function (r) { return r.json(); }).then(function (d) {
        if (d.enabled === false) { list.innerHTML = ''; list.appendChild(el('div', 'dysc-empty', 'Comments are not open for this game yet.')); form.style.display = 'none'; return; }
        form.style.display = '';
        render(d.comments || []);
      }).catch(function () { if (!list.childElementCount) list.appendChild(el('div', 'dysc-empty', 'Could not load comments. Try again later.')); });
    }
    function show(v) {
      open = v;
      panel.classList.toggle('open', v); shade.classList.toggle('open', v);
      clearInterval(timer);
      if (v) { load(); timer = setInterval(load, 25000); setTimeout(function () { (nameIn.value ? textIn : nameIn).focus(); }, 260); }
      else btn.focus();
    }
    btn.addEventListener('click', function () { show(!open); });
    shade.addEventListener('click', function () { show(false); });
    panel.querySelector('.dysc-x').addEventListener('click', function () { show(false); });
    document.addEventListener('keydown', function (e) { if (open && e.key === 'Escape') show(false); });
    // keep game keyboard controls from firing while typing
    panel.addEventListener('keydown', function (e) { e.stopPropagation(); });
    panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
    textIn.addEventListener('input', function () { count.textContent = textIn.value.length + ' / 500'; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameIn.value.trim(), text = textIn.value.trim();
      if (name.length < 2) { setMsg('Add your name first.', true); nameIn.focus(); return; }
      if (text.length < 2) { setMsg('Write a comment first.', true); textIn.focus(); return; }
      send.disabled = true; setMsg('Posting…');
      fetch(API + '/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: game, name: name, text: text, website: hp.value }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (r) {
          send.disabled = false;
          if (!r.ok) { setMsg(r.d.error || 'Could not post. Try again.', true); return; }
          store('dysc-name', name);
          if (r.d.comment) { mine.push(r.d.comment.id); mine = mine.slice(-50); store('dysc-mine', JSON.stringify(mine)); }
          textIn.value = ''; count.textContent = '0 / 500'; setMsg('Posted!');
          setTimeout(function () { setMsg(''); }, 2500);
          last = ''; load();
        })
        .catch(function () { send.disabled = false; setMsg('Could not reach the comment server.', true); });
    });

    // count badge without opening
    if (API) fetch(API + '/comments?game=' + encodeURIComponent(game)).then(function (r) { return r.json(); }).then(function (d) {
      if (d.enabled !== false) badge.textContent = (d.comments || []).length || '';
    }).catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
