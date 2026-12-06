/* 공장백서 공통 스크립트: 로그인 상태, 방문 기록, 검색, 알림 */
(function () {
  'use strict';
  var FP = window.FP = window.FP || {};
  var LANG = document.documentElement.lang || 'ko';
  FP.lang = LANG;

  // ------------------------------------------------------------ helpers
  FP.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  FP.fmt = function (n) { return n == null || n === '' ? '-' : Number(n).toLocaleString('ko-KR'); };
  FP.py = function (m2) { return m2 ? (m2 / 3.3058).toFixed(1) : '-'; };
  FP.ago = function (iso) {
    if (!iso) return '';
    var d = new Date(iso.replace(' ', 'T') + (iso.length <= 19 ? 'Z' : ''));
    var s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전';
    return d.toLocaleDateString('ko-KR');
  };
  FP.qs = function (k) { return new URLSearchParams(location.search).get(k); };
  FP.$ = function (s, r) { return (r || document).querySelector(s); };
  FP.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  FP.api = function (path, opt) {
    opt = opt || {};
    var init = { method: opt.method || (opt.body ? 'POST' : 'GET'), headers: { 'Accept': 'application/json' }, credentials: 'same-origin' };
    if (opt.body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opt.body); }
    if (opt.headers) for (var k in opt.headers) init.headers[k] = opt.headers[k];
    return fetch(path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || j.ok === false) { var e = new Error(j.error || ('요청을 처리하지 못했습니다 (' + r.status + ')')); e.status = r.status; e.data = j; throw e; }
        FP.reward(j);
        return j;
      });
    });
  };

  // ------------------------------------------------------------ toast / rewards
  var toastEl, toastT;
  FP.toast = function (html, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = html; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 2600);
  };
  FP.reward = function (j) {
    if (!j) return;
    var q = [];
    (j.awarded || []).forEach(function (a) { if (a && a.pt) q.push('<span class="pt">+' + a.pt + 'P</span> ' + FP.esc(a.label)); });
    if (j.levelUp) q.push('🎉 <b>' + FP.esc(j.levelUp) + '</b> 등급으로 올라갔어요');
    (j.badges || []).forEach(function (b) { q.push(FP.esc(b.emoji || '🏅') + ' <b>' + FP.esc(b.name) + '</b> 배지를 얻었어요'); });
    q.forEach(function (h, i) { setTimeout(function () { FP.toast(h); }, i * 2300); });
    if (q.length) { try { sessionStorage.removeItem('fp_me'); } catch (e) {} refreshMe(true); }
  };

  // ------------------------------------------------------------ auth state
  var meCb = [];
  FP.onMe = function (cb) { if (FP.meLoaded) cb(FP.me); else meCb.push(cb); };
  function renderMe(me) {
    FP.me = me; FP.meLoaded = true;
    var box = document.getElementById('hd-me');
    if (box) {
      if (me) {
        var c = me.levelColor || '#123B6D';
        box.innerHTML = '<a class="me-chip" href="/mypage/" title="마이페이지"><span class="av" style="background:' + c + '">' + FP.esc((me.nickname || '?').slice(0, 1)) + '</span><span class="hide-m">' + FP.esc(me.levelName || '') + '</span><span class="pt">' + FP.fmt(me.points) + 'P</span></a>' +
          (me.unread ? '<a class="icon-btn hide-m" href="/mypage/#notices" aria-label="알림 ' + me.unread + '건" style="position:relative">🔔<i style="position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#F26B1D"></i></a>' : '');
      } else if (LANG === 'ko') {
        box.innerHTML = '<a class="btn btn-l btn-sm hide-m" href="/login/?next=' + encodeURIComponent(location.pathname + location.search) + '">로그인</a><a class="btn btn-p btn-sm" href="/signup/">회원가입</a>';
      }
    }
    var mm = document.getElementById('mnav-me');
    if (mm) mm.innerHTML = me ? '<a href="/mypage/">마이페이지 · ' + FP.fmt(me.points) + 'P</a>' : '<a href="/login/">로그인</a><a href="/signup/">회원가입</a>';
    meCb.splice(0).forEach(function (cb) { try { cb(me); } catch (e) { console.error(e); } });
  }
  function refreshMe(force) {
    if (LANG !== 'ko' && !document.getElementById('hd-me')) { renderMe(null); return; }
    try {
      if (!force) {
        var c = JSON.parse(sessionStorage.getItem('fp_me') || 'null');
        if (c && Date.now() - c.t < 60000) { renderMe(c.me); return; }
      }
    } catch (e) {}
    fetch('/api/auth/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      var me = j && j.user ? j.user : null;
      try { sessionStorage.setItem('fp_me', JSON.stringify({ t: Date.now(), me: me })); } catch (e) {}
      renderMe(me);
    }).catch(function () { renderMe(null); });
  }
  FP.refreshMe = refreshMe;
  FP.logout = function () {
    FP.api('/api/auth/logout', { method: 'POST', body: {} }).finally(function () {
      try { sessionStorage.removeItem('fp_me'); } catch (e) {}
      location.href = '/';
    });
  };

  // ------------------------------------------------------------ analytics
  function rid() { var a = new Uint8Array(10); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  var vid, sid, isNew = 0, entry = 0;
  try {
    vid = localStorage.getItem('fp_vid'); if (!vid) { vid = rid(); localStorage.setItem('fp_vid', vid); isNew = 1; }
    sid = sessionStorage.getItem('fp_sid'); if (!sid) { sid = rid(); sessionStorage.setItem('fp_sid', sid); entry = 1; }
  } catch (e) { vid = vid || rid(); sid = sid || rid(); }
  FP.vid = vid; FP.sid = sid;
  var pvId = rid(), t0 = Date.now(), dnt = navigator.doNotTrack === '1';
  function send(o) {
    if (dnt) return;
    o.vid = vid; o.sid = sid; o.lang = LANG;
    var body = JSON.stringify(o);
    if (navigator.sendBeacon) { try { if (navigator.sendBeacon('/api/t', new Blob([body], { type: 'application/json' }))) return; } catch (e) {} }
    fetch('/api/t', { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(function () {});
  }
  FP.ev = function (type, label) { send({ t: 'ev', type: type, label: String(label || '').slice(0, 120), path: location.pathname }); };
  if (!/^\/admin/.test(location.pathname)) {
    var u = new URLSearchParams(location.search);
    send({ t: 'pv', id: pvId, path: location.pathname, kind: document.body.getAttribute('data-kind') || '', ref: document.referrer || '', utm: u.get('utm_source') || '', kw: u.get('utm_term') || '', isNew: isNew, entry: entry, w: window.innerWidth });
    var sentDwell = false;
    var dwell = function () { if (sentDwell) return; sentDwell = true; send({ t: 'dwell', id: pvId, ms: Date.now() - t0 }); };
    addEventListener('pagehide', dwell);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') dwell(); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-ev]');
      if (a) FP.ev('click', a.getAttribute('data-ev'));
      var l = e.target.closest && e.target.closest('a[href^="tel:"],a[href^="mailto:"]');
      if (l) FP.ev('contact', l.getAttribute('href').split(':')[0]);
    });
  }

  // ------------------------------------------------------------ search overlay
  var sIndex = null, sLoading = null;
  function loadIndex() {
    if (sIndex) return Promise.resolve(sIndex);
    if (!sLoading) sLoading = fetch('/data/search.json').then(function (r) { return r.json(); }).then(function (j) { sIndex = j; return j; });
    return sLoading;
  }
  FP.searchIndex = loadIndex;
  var KIND = { r: '지역', i: '업종', c: '산업단지', k: '지식산업센터', g: '가이드', t: '용어', p: '메뉴' };
  FP.searchRun = function (q, lim) {
    q = (q || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!q || !sIndex) return [];
    var toks = q.split(' '), out = [];
    for (var i = 0; i < sIndex.length; i++) {
      var it = sIndex[i], hay = it[4] || (it[4] = (it[1] + ' ' + (it[3] || '')).toLowerCase()), sc = 0, ok = true;
      for (var j = 0; j < toks.length; j++) { var p = hay.indexOf(toks[j]); if (p < 0) { ok = false; break; } sc += p === 0 ? 3 : 1; }
      if (!ok) continue;
      if (it[1].toLowerCase() === q) sc += 10;
      sc += Math.min(3, Math.log10((it[5] || 1) + 1));
      out.push([sc, it]);
    }
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, lim || 12).map(function (x) { return x[1]; });
  };
  FP.kindLabel = function (k) { return KIND[k] || ''; };
  function openSearch(prefill) {
    var ov = document.getElementById('sov');
    if (!ov) return;
    ov.classList.add('on');
    var inp = ov.querySelector('input'), res = ov.querySelector('.sres');
    inp.value = prefill || ''; inp.focus();
    var sel = -1;
    function draw() {
      loadIndex().then(function () {
        var r = FP.searchRun(inp.value, 14); sel = -1;
        if (!inp.value.trim()) { res.innerHTML = '<div class="small muted" style="padding:16px 18px">지역, 업종, 산업단지, 지식산업센터 이름이나 궁금한 내용을 입력해 보세요. 예) 화성 금형, 시화 산업단지, 공장등록</div>'; return; }
        res.innerHTML = r.length ? r.map(function (it) { return '<a href="' + it[2] + '"><span>' + FP.esc(it[1]) + (it[3] ? ' <small>· ' + FP.esc(it[3]).slice(0, 40) + '</small>' : '') + '</span><small>' + KIND[it[0]] + '</small></a>'; }).join('') +
          '<a href="/search/?q=' + encodeURIComponent(inp.value) + '"><span>“' + FP.esc(inp.value) + '” 전체 결과 보기</span><small>검색</small></a>'
          : '<div class="small muted" style="padding:16px 18px">맞는 결과가 없습니다. 공장 찾기 의뢰를 남기시면 담당자가 직접 찾아 드립니다. <a class="link" href="/find/">의뢰하기</a></div>';
      });
    }
    inp.oninput = draw; draw();
    inp.onkeydown = function (e) {
      var as = res.querySelectorAll('a');
      if (e.key === 'ArrowDown') { sel = Math.min(as.length - 1, sel + 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); e.preventDefault(); }
      else if (e.key === 'Enter') { if (as[sel]) location.href = as[sel].href; else location.href = '/search/?q=' + encodeURIComponent(inp.value); return; }
      else if (e.key === 'Escape') { ov.classList.remove('on'); return; }
      as.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
    };
    ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('on'); };
  }
  FP.openSearch = openSearch;

  // ------------------------------------------------------------ boot
  document.addEventListener('DOMContentLoaded', function () {
    refreshMe(false);
    FP.$$('[data-open-search]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); FP.openSearch(b.getAttribute('data-q') || ''); }); });
    document.addEventListener('keydown', function (e) {
      if ((e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); FP.openSearch(''); }
    });
    var mb = document.getElementById('menu-btn'), mn = document.getElementById('mnav');
    if (mb && mn) mb.addEventListener('click', function () { var on = mn.classList.toggle('on'); mb.setAttribute('aria-expanded', on ? 'true' : 'false'); });
    var ls = document.getElementById('lang-sel');
    if (ls) ls.addEventListener('change', function () { var v = ls.value; if (v) location.href = v; });
    FP.$$('form[data-hero-search]').forEach(function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); var q = f.querySelector('input').value.trim(); FP.ev('search', q); location.href = '/search/?q=' + encodeURIComponent(q); });
    });
    FP.$$('[data-chip-q]').forEach(function (c) { c.addEventListener('click', function () { FP.openSearch(c.getAttribute('data-chip-q')); }); });
  });
})();
