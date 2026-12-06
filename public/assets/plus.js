/* 공장백서 편의 기능: 통합 검색(회사명 포함), 관심 목록, 최근 본 페이지, 지역 비교함, 간편 상담,
   모바일 하단 메뉴, 글자 크기, 페이지 내 이동, 표 정렬, 목록 필터, 의뢰 임시 저장 */
(function () {
  'use strict';
  var FP = window.FP; if (!FP) return;
  var E = FP.esc, KO = FP.lang === 'ko';
  var KIND = (document.body && document.body.getAttribute('data-kind')) || '';
  if (KIND === 'admin') return;

  // ------------------------------------------------------------ storage
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  FP.LS = LS;
  var TYPE = { region: '지역', sgg: '지역', industry: '업종', division: '업종', complex: '산업단지', kic: '지식산업센터', factory: '공장', guide: '가이드' };
  FP.typeLabel = function (t) { return TYPE[t] || '페이지'; };

  // ------------------------------------------------------------ favorites / recent / compare
  FP.fav = {
    list: function () { return LS.get('fp_fav', []); },
    has: function (u) { return FP.fav.list().some(function (x) { return x.u === u; }); },
    toggle: function (it) {
      var l = FP.fav.list(), i = -1;
      l.forEach(function (x, k) { if (x.u === it.u) i = k; });
      if (i >= 0) l.splice(i, 1); else { it.ts = Date.now(); l.unshift(it); if (l.length > 100) l.pop(); FP.ev('fav', it.t); }
      LS.set('fp_fav', l); return i < 0;
    }
  };
  FP.recent = {
    list: function () { return LS.get('fp_recent', []); },
    push: function (it) { var l = FP.recent.list().filter(function (x) { return x.u !== it.u; }); it.ts = Date.now(); l.unshift(it); LS.set('fp_recent', l.slice(0, 24)); }
  };
  FP.cmp = {
    list: function () { return LS.get('fp_cmp', []); },
    has: function (k) { return FP.cmp.list().indexOf(k) >= 0; },
    toggle: function (k) {
      var l = FP.cmp.list(), i = l.indexOf(k);
      if (i >= 0) l.splice(i, 1); else { if (l.length >= 4) { FP.toast('비교는 4곳까지 담을 수 있어요.'); return false; } l.push(k); FP.ev('compare', 'add'); }
      LS.set('fp_cmp', l); drawCmpBar(); return i < 0;
    },
    clear: function () { LS.set('fp_cmp', []); drawCmpBar(); }
  };
  function drawCmpBar() {
    var l = FP.cmp.list(), b = document.getElementById('cmp-bar');
    if (!l.length || KIND === 'compare') { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'cmp-bar'; b.className = 'cmp-bar no-print'; document.body.appendChild(b); }
    b.innerHTML = '<span>비교함 <b>' + l.length + '</b>곳</span><a class="btn btn-o btn-sm" href="/compare/">비교하기</a><button class="btn btn-g btn-sm" type="button" aria-label="비교함 비우기">비우기</button>';
    b.querySelector('button').onclick = FP.cmp.clear;
  }

  function share() {
    var d = { title: document.title, url: location.href };
    FP.ev('share', KIND);
    if (navigator.share) { navigator.share(d).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { FP.toast('주소를 복사했어요.'); });
  }
  FP.share = share;

  function kvText(label) {
    var out = '';
    FP.$$('dl.kv dt').forEach(function (dt) { if (!out && dt.textContent.trim() === label) { var dd = dt.nextElementSibling; if (dd) out = dd.textContent.trim(); } });
    return out === '-' ? '' : out;
  }

  // 데이터·가이드 페이지 제목 아래 동작 버튼
  function pageActions() {
    if (!TYPE[KIND]) return;
    var ph = FP.$('.ph .wrap'), h1 = FP.$('.ph h1'); if (!ph || !h1) return;
    var name = h1.textContent.trim().replace(/ 공장 현황$/, ''), u = location.pathname;
    FP.recent.push({ u: u, n: name, t: KIND });
    var row = document.createElement('div'); row.className = 'acts no-print';
    var on = FP.fav.has(u);
    var h = '<button type="button" class="act' + (on ? ' on' : '') + '" id="act-fav" aria-pressed="' + on + '">' + (on ? '★ 관심 등록됨' : '☆ 관심 등록') + '</button>';
    var m = /^\/region\/([a-z0-9-]+)\/([a-z0-9-]+)\/$/.exec(u);
    if (m) { var ck = m[1] + '/' + m[2]; h += '<button type="button" class="act' + (FP.cmp.has(ck) ? ' on' : '') + '" id="act-cmp">' + (FP.cmp.has(ck) ? '✓ 비교함에 담김' : '⚖ 비교함에 담기') + '</button>'; }
    var addr = KIND === 'factory' ? (kvText('공장 주소') || kvText('지번 주소')) : KIND === 'kic' ? (kvText('도로명 주소') || kvText('지번 주소')) : KIND === 'complex' ? name : '';
    if (addr) {
      h += '<a class="act" target="_blank" rel="noopener nofollow" href="https://map.naver.com/p/search/' + encodeURIComponent(addr) + '" data-ev="map_naver">네이버 지도</a>' +
        '<a class="act" target="_blank" rel="noopener nofollow" href="https://map.kakao.com/?q=' + encodeURIComponent(addr) + '" data-ev="map_kakao">카카오맵</a>';
      if (KIND !== 'complex') h += '<a class="act" target="_blank" rel="noopener nofollow" href="https://www.eum.go.kr/" title="토지이음에서 주소로 용도지역을 확인하세요" data-ev="eum">토지이음(용도지역)</a>';
    }
    h += '<button type="button" class="act" id="act-share">↗ 공유</button><button type="button" class="act" onclick="print()">🖨 인쇄</button>';
    row.innerHTML = h; ph.appendChild(row);
    document.getElementById('act-fav').onclick = function () { var now = FP.fav.toggle({ u: u, n: name, t: KIND }); this.classList.toggle('on', now); this.textContent = now ? '★ 관심 등록됨' : '☆ 관심 등록'; this.setAttribute('aria-pressed', now); FP.toast(now ? '관심 목록에 담았어요. <a href="/saved/" style="color:#FFB98A">보기</a>' : '관심 목록에서 뺐어요.'); };
    document.getElementById('act-share').onclick = share;
    var cb = document.getElementById('act-cmp');
    if (cb) cb.onclick = function () { var now = FP.cmp.toggle(ck); this.classList.toggle('on', FP.cmp.has(ck)); this.textContent = FP.cmp.has(ck) ? '✓ 비교함에 담김' : '⚖ 비교함에 담기'; if (now) FP.toast('비교함에 담았어요. 최대 4곳까지 비교할 수 있습니다.'); };
  }

  // 긴 데이터 페이지: 이 페이지에서 바로가기
  function sectionNav() {
    if (['region', 'sgg', 'industry', 'division', 'complex', 'kic', 'data'].indexOf(KIND) < 0) return;
    var hs = FP.$$('main > section.sec h2'); if (hs.length < 3) return;
    var nav = document.createElement('nav'); nav.className = 'secnav no-print'; nav.setAttribute('aria-label', '이 페이지에서');
    nav.innerHTML = '<div class="wrap">' + hs.map(function (h, i) { if (!h.id) h.id = 'sec' + i; var t = h.childNodes[0] ? h.childNodes[0].textContent.trim() : h.textContent.trim(); return '<a href="#' + h.id + '">' + E(t.slice(0, 22)) + '</a>'; }).join('') + '</div>';
    var ph = FP.$('.ph'); if (ph) ph.insertAdjacentElement('afterend', nav);
  }

  // 표 머리글을 눌러 정렬
  function sortable() {
    FP.$$('.tbl-wrap > table.tbl').forEach(function (t) {
      var th = t.tHead && t.tHead.rows[0], tb = t.tBodies[0];
      if (!th || !tb || tb.rows.length < 6 || tb.id === 'fx-body') return;
      Array.prototype.forEach.call(th.cells, function (c, ci) {
        c.classList.add('sortable'); c.setAttribute('role', 'button'); c.tabIndex = 0; c.title = '눌러서 정렬';
        var go = function () {
          var dir = c.getAttribute('data-dir') === 'desc' ? 'asc' : 'desc';
          Array.prototype.forEach.call(th.cells, function (x) { x.removeAttribute('data-dir'); }); c.setAttribute('data-dir', dir);
          var rows = Array.prototype.slice.call(tb.rows);
          var val = function (r) { var s = (r.cells[ci] ? r.cells[ci].textContent : '').trim(), n = parseFloat(s.replace(/[,%㎡평개사곳]/g, '')); return isNaN(n) || /^[^\d\-]/.test(s) ? s : n; };
          rows.sort(function (a, b) { var x = val(a), y = val(b), r; if (typeof x === 'number' && typeof y === 'number') r = x - y; else if (typeof x === 'number') r = 1; else if (typeof y === 'number') r = -1; else r = String(x).localeCompare(String(y), 'ko'); return dir === 'asc' ? r : -r; });
          rows.forEach(function (r) { tb.appendChild(r); });
        };
        c.addEventListener('click', go); c.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      });
    });
  }

  // 산업단지·지식산업센터 목록 필터
  function hubFilter() {
    if (KIND !== 'complex-hub' && KIND !== 'kic-hub') return;
    var wrap = FP.$('main section.sec .wrap'), first = wrap && wrap.querySelector('h2'); if (!first) return;
    var cx = KIND === 'complex-hub';
    var bar = document.createElement('div'); bar.className = 'hub-filter box no-print';
    bar.innerHTML = '<div class="filter"><input class="in" type="search" id="hf-q" placeholder="' + (cx ? '단지명·시군 검색' : '센터명·시군구 검색') + '" aria-label="목록 검색">' +
      (cx ? '<select class="sel" id="hf-a"><option value="">유형 전체</option><option>국가</option><option>일반</option><option>도시첨단</option><option>농공</option></select><select class="sel" id="hf-b"><option value="">상태 전체</option><option>완료</option><option>조성중</option><option>미개발</option></select><label class="opt"><input type="checkbox" id="hf-c"><span>미분양 용지 있는 곳만</span></label>'
        : '<select class="sel" id="hf-a"><option value="">구분 전체</option><option>등록</option><option>승인</option></select><select class="sel" id="hf-b"><option value="">입지 전체</option><option>산업단지</option><option>개별입지</option></select><label class="opt"><input type="checkbox" id="hf-c"><span>임대 가능 표기만</span></label>') +
      '</div><p class="small muted mb0 mt1" id="hf-n"></p>';
    first.parentNode.insertBefore(bar, first);
    var rows = FP.$$('table.tbl tbody tr', wrap), q = document.getElementById('hf-q'), a = document.getElementById('hf-a'), b = document.getElementById('hf-b'), c = document.getElementById('hf-c'), t;
    function tx(r, i) { return r.cells[i] ? r.cells[i].textContent.trim() : ''; }
    function run() {
      var s = q.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (r) {
        var ok = !s || (tx(r, 0) + ' ' + tx(r, cx ? 2 : 1)).toLowerCase().indexOf(s) >= 0;
        if (ok && a.value) ok = tx(r, cx ? 1 : 2) === a.value;
        if (ok && b.value) ok = cx ? tx(r, 3).indexOf(b.value) >= 0 : (b.value === '산업단지' ? /단지|자유무역/.test(tx(r, 5)) : !/단지|자유무역/.test(tx(r, 5)));
        if (ok && c.checked) ok = cx ? (function () { var v = parseFloat(tx(r, 7)); return !isNaN(v) && v < 100; })() : /임대/.test(tx(r, 3));
        r.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      FP.$$('.tbl-wrap', wrap).forEach(function (w) {
        var vis = Array.prototype.some.call(w.querySelectorAll('tbody tr'), function (r) { return r.style.display !== 'none'; });
        w.style.display = vis ? '' : 'none'; var h = w.previousElementSibling; if (h && h.tagName === 'H2') h.style.display = vis ? '' : 'none';
      });
      document.getElementById('hf-n').textContent = '조건에 맞는 ' + (cx ? '산업단지 ' : '지식산업센터 ') + FP.fmt(n) + '곳' + (n ? ' · 표 머리글을 누르면 정렬됩니다.' : '');
    }
    q.oninput = function () { clearTimeout(t); t = setTimeout(function () { run(); if (q.value.length > 1) FP.ev('search', (cx ? 'complex:' : 'kic:') + q.value); }, 200); };
    a.onchange = b.onchange = c.onchange = run; run();
  }

  // FAQ·용어사전 안에서 찾기
  function textFilter() {
    if (KIND !== 'faq' && KIND !== 'glossary') return;
    var wrap = FP.$('main section.sec .wrap'); if (!wrap) return;
    var items = KIND === 'faq' ? FP.$$('.faq details', wrap) : FP.$$('.box[id]', wrap);
    var inp = document.createElement('input'); inp.className = 'in no-print'; inp.type = 'search'; inp.placeholder = KIND === 'faq' ? '궁금한 말을 입력하세요 (예: 비용, 삭제, 포인트)' : '용어 찾기 (예: 층고, 입주계약)'; inp.style.marginBottom = '14px'; inp.setAttribute('aria-label', '페이지 안에서 찾기');
    wrap.insertBefore(inp, wrap.firstChild);
    inp.oninput = function () { var s = inp.value.trim().toLowerCase(); items.forEach(function (d) { d.style.display = !s || d.textContent.toLowerCase().indexOf(s) >= 0 ? '' : 'none'; }); };
  }

  // ------------------------------------------------------------ company name search
  var CORP = /\(주\)|㈜|주식회사|\(유\)|유한회사|유한책임회사|\(합\)|합자회사|합명회사|농업회사법인|영농조합법인|어업회사법인|\(사\)|사단법인|\(재\)|재단법인|\(자\)/g;
  function nn(s) { return String(s || '').replace(CORP, '').replace(/[^0-9a-zA-Z가-힣]/g, '').toLowerCase(); }
  var NS = {}, NM = null;
  FP.nameSearch = function (q, lim) {
    var k = nn(q); if (k.length < 2) return Promise.resolve({ items: [], total: 0 });
    var key = k.charCodeAt(0).toString(16);
    var pm = NM ? Promise.resolve(NM) : fetch('/data/n/_m.json').then(function (r) { return r.json(); }).then(function (m) { NM = m; return m; });
    var ps = NS[key] ? Promise.resolve(NS[key]) : fetch('/data/n/' + key + '.json').then(function (r) { return r.ok ? r.json() : []; }).then(function (d) { NS[key] = d; return d; }).catch(function () { return []; });
    return Promise.all([pm, ps]).then(function (a) {
      var pre = [], inc = [];
      a[1].forEach(function (e) { var p = nn(e[0]).indexOf(k); if (p === 0) pre.push(e); else if (p > 0) inc.push(e); });
      var all = pre.concat(inc);
      return { total: all.length, items: all.slice(0, lim || 8).map(function (e) { return { name: e[0], url: '/factory/' + a[0][e[1]][0] + '/' + e[2] + '/', where: a[0][e[1]][1], code: e[3] }; }) };
    });
  };

  // ------------------------------------------------------------ search overlay v2
  var POP = ['화성시', '김포시', '시화', '금형', '식료품', '지식산업센터', '공장등록', '전력', '층고', '산업단지 임대'];
  function recentQ() { return LS.get('fp_q', []); }
  function saveQ(q) { q = q.trim(); if (q.length < 2) return; var l = recentQ().filter(function (x) { return x !== q; }); l.unshift(q); LS.set('fp_q', l.slice(0, 8)); }
  FP.saveQ = saveQ;
  FP.openSearch = function (prefill) {
    var ov = document.getElementById('sov'); if (!ov) return;
    ov.classList.add('on');
    var inp = ov.querySelector('input'), res = ov.querySelector('.sres'), sel = -1, seq = 0, t;
    inp.placeholder = '지역·업종·산업단지·회사명·궁금한 말'; inp.value = prefill || ''; inp.focus();
    function chip(q) { return '<button type="button" class="chip" data-sq="' + E(q) + '">' + E(q) + '</button>'; }
    function empty() {
      var rq = recentQ(), rv = FP.recent.list().slice(0, 5);
      res.innerHTML = (rq.length ? '<div class="sgrp">최근 검색 <button type="button" class="link xs" id="sq-clear" style="float:right;background:none;border:0;cursor:pointer">지우기</button></div><div class="chips" style="padding:0 18px 12px;margin:0">' + rq.map(chip).join('') + '</div>' : '') +
        '<div class="sgrp">많이 찾는 검색어</div><div class="chips" style="padding:0 18px 12px;margin:0">' + POP.map(chip).join('') + '</div>' +
        (rv.length ? '<div class="sgrp">최근 본 페이지</div>' + rv.map(function (x) { return '<a href="' + E(x.u) + '"><span>' + E(x.n) + '</span><small>' + FP.typeLabel(x.t) + '</small></a>'; }).join('') : '') +
        '<div class="sgrp">조건으로 찾기</div><a href="/explore/"><span>입지 탐색기 <small>· 업종과 지역으로 공장이 모인 곳 찾기</small></span><small>도구</small></a><a href="/start/"><span>상황별 길잡이 <small>· 무엇부터 해야 할지 모르겠다면</small></span><small>안내</small></a>';
      FP.$$('[data-sq]', res).forEach(function (b) { b.onclick = function () { inp.value = b.getAttribute('data-sq'); draw(); inp.focus(); }; });
      var c = document.getElementById('sq-clear'); if (c) c.onclick = function () { LS.del('fp_q'); empty(); };
    }
    function draw() {
      var q = inp.value.trim(); sel = -1;
      if (!q) { empty(); return; }
      var my = ++seq;
      FP.searchIndex().then(function () {
        if (my !== seq) return;
        var r = FP.searchRun(q, 8);
        res.innerHTML = (r.length ? '<div class="sgrp">바로가기</div>' + r.map(function (it) { return '<a href="' + it[2] + '"><span>' + E(it[1]) + (it[3] ? ' <small>· ' + E(it[3]).slice(0, 40) + '</small>' : '') + '</span><small>' + FP.kindLabel(it[0]) + '</small></a>'; }).join('') : '') +
          '<div id="sco"></div><a href="/search/?q=' + encodeURIComponent(q) + '"><span>“' + E(q) + '” 전체 결과 보기</span><small>Enter</small></a>' +
          (r.length ? '' : '<div class="small muted" id="sno" style="padding:12px 18px">메뉴·지역·업종에서는 찾지 못했어요. 조건을 남기면 담당자가 직접 찾아 드립니다. <a class="link" href="/find/" style="display:inline;padding:0;border:0">공장 찾기 의뢰</a></div>');
        FP.nameSearch(q, 6).then(function (j) {
          if (my !== seq) return; var box = document.getElementById('sco'); if (!box || !j.items.length) return; var no = document.getElementById('sno'); if (no) no.remove();
          box.innerHTML = '<div class="sgrp">회사(공장) ' + FP.fmt(j.total) + '곳</div>' + j.items.map(function (x) { return '<a href="' + x.url + '"><span>' + E(x.name) + ' <small>· ' + E(x.where) + '</small></span><small>공장</small></a>'; }).join('');
        });
      });
    }
    inp.oninput = function () { clearTimeout(t); t = setTimeout(draw, 140); }; draw();
    res.onclick = function (e) { var a = e.target.closest('a'); if (a && inp.value.trim()) saveQ(inp.value); };
    inp.onkeydown = function (e) {
      var as = res.querySelectorAll('a');
      if (e.key === 'ArrowDown') { sel = Math.min(as.length - 1, sel + 1); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); e.preventDefault(); }
      else if (e.key === 'Enter') { saveQ(inp.value); if (as[sel]) location.href = as[sel].href; else if (inp.value.trim()) location.href = '/search/?q=' + encodeURIComponent(inp.value.trim()); return; }
      else if (e.key === 'Escape') { ov.classList.remove('on'); return; }
      else return;
      Array.prototype.forEach.call(as, function (a, i) { a.classList.toggle('sel', i === sel); if (i === sel) a.scrollIntoView({ block: 'nearest' }); });
    };
    ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('on'); };
  };

  // ------------------------------------------------------------ quick consult
  function modal(html) {
    var m = document.getElementById('fp-modal');
    if (!m) { m = document.createElement('div'); m.id = 'fp-modal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = '<div class="in-box"></div>'; document.body.appendChild(m); m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) m.classList.remove('on'); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') m.classList.remove('on'); }); }
    m.querySelector('.in-box').innerHTML = html; m.classList.add('on'); return m;
  }
  FP.modal = modal;
  FP.quick = function () {
    FP.ev('quick', 'open');
    var m = modal('<div class="dl-head"><h2 style="margin:0;font-size:22px">간편 상담 요청</h2><button class="btn btn-g btn-sm" type="button" data-close>닫기</button></div><p class="small muted">이름과 연락처만 남기셔도 됩니다. 담당자가 영업일 기준 1~2일 안에 전화드려 조건을 함께 정리합니다.</p>' +
      '<form class="form" id="qf"><div class="row2"><div class="field"><label for="q-name">이름<span class="req">*</span></label><input class="in" id="q-name" name="name" required maxlength="40" autocomplete="name"></div><div class="field"><label for="q-phone">연락처<span class="req">*</span></label><input class="in" id="q-phone" name="phone" required inputmode="tel" maxlength="20" placeholder="010-0000-0000" autocomplete="tel"></div></div>' +
      '<div class="field"><span class="lb">무엇을 도와드릴까요?</span><div class="opts">' + ['공장을 찾고 있어요', '봐 둔 공장을 확인하고 싶어요', '공장을 내놓고 싶어요', '그냥 물어볼 게 있어요'].map(function (x, i) { return '<label class="opt"><input type="radio" name="topic" value="' + x + '"' + (i === 0 ? ' checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="q-memo">한 줄 메모 (선택)</label><input class="in" id="q-memo" name="memo" maxlength="200" placeholder="예) 화성 근처 100평 금속가공 임대"></div>' +
      '<label class="agree"><input type="checkbox" name="agree" required><span><b>[필수]</b> 상담을 위한 개인정보(이름·연락처·메모) 수집·이용에 동의합니다. 처리 완료 후 3년 보관. <a class="link" href="/privacy/" target="_blank">자세히</a></span></label>' +
      '<button class="btn btn-o btn-block" type="submit">상담 요청 보내기</button><div class="msg err hide" data-err></div><p class="xs muted center mb0">조건을 자세히 남기고 싶다면 <a class="link" href="/find/">공장 찾기 의뢰(3분)</a>를 이용하세요.</p></form>');
    var f = m.querySelector('#qf'), err = f.querySelector('[data-err]');
    setTimeout(function () { f.name.focus(); }, 50);
    f.onsubmit = function (e) {
      e.preventDefault(); err.classList.add('hide');
      var topic = (f.querySelector('input[name=topic]:checked') || {}).value || '';
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      FP.api('/api/requests', { body: { kind: 'find', purpose: '간편 상담', name: f.name.value.trim(), phone: f.phone.value.trim(), agree: f.agree.checked ? 1 : 0, memo: '[간편 상담] ' + topic + (f.memo.value ? '\n' + f.memo.value.trim() : ''), src: location.pathname + ' (quick)', website: '' } })
        .then(function (j) { FP.ev('quick', 'done'); m.querySelector('.in-box').innerHTML = '<div class="done-card"><div style="font-size:42px">✅</div><h2>상담 요청이 접수됐습니다</h2><p class="muted">담당자가 확인한 뒤 전화드리겠습니다.</p><div class="code">' + E(j.code) + '</div><p class="small muted">접수번호와 연락처 뒤 4자리로 <a class="link" href="/track/">진행 조회</a>를 할 수 있습니다.</p><button class="btn btn-l" type="button" data-close>닫기</button></div>'; })
        .catch(function (er) { err.textContent = er.message; err.classList.remove('hide'); btn.disabled = false; });
    };
  };

  // ------------------------------------------------------------ chrome: tab bar, floating buttons, font size
  var IC = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    data: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  function chrome() {
    if (!KO) return;
    var p = location.pathname, on = function (re) { return re.test(p) ? ' class="on"' : ''; };
    var bar = document.createElement('nav'); bar.className = 'tabbar no-print'; bar.setAttribute('aria-label', '빠른 메뉴');
    bar.innerHTML = '<a href="/"' + on(/^\/$/) + '>' + svg('home') + '<span>홈</span></a><a href="/data/"' + on(/^\/(data|region|industry|complex|kic|factory|explore|compare)\//) + '>' + svg('data') + '<span>공장 데이터</span></a>' +
      '<a href="/find/" class="mid" data-ev="tab_find">' + svg('plus') + '<span>공장 의뢰</span></a><a href="/community/"' + on(/^\/(community|ranking|quiz|levels)\//) + '>' + svg('chat') + '<span>커뮤니티</span></a><a href="/mypage/" id="tab-my"' + on(/^\/(mypage|saved|login|signup)\//) + '>' + svg('user') + '<span>MY</span></a>';
    document.body.appendChild(bar); document.body.classList.add('has-tabbar');
    FP.onMe(function (me) { if (!me) { var a = document.getElementById('tab-my'); if (a) a.href = '/saved/'; } });
    if (!/^\/(find|verify|login|signup|community\/write)\//.test(p)) {
      var fl = document.createElement('div'); fl.className = 'floaters no-print';
      fl.innerHTML = '<button type="button" class="fl-top" id="fl-top" aria-label="맨 위로">↑</button><button type="button" class="fl-quick" id="fl-quick"><b>상담 요청</b><span>1분이면 돼요</span></button>';
      document.body.appendChild(fl);
      document.getElementById('fl-quick').onclick = FP.quick;
      var top = document.getElementById('fl-top'); top.onclick = function () { scrollTo({ top: 0, behavior: 'smooth' }); };
      addEventListener('scroll', function () { top.classList.toggle('on', scrollY > 900); }, { passive: true });
    }
    FP.$$('[data-quick]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); FP.quick(); }); });
    // 글자 크기
    var big = LS.get('fp_fs', 0); if (big) document.documentElement.classList.add('fs-l');
    FP.$$('[data-fs]').forEach(function (b) {
      b.textContent = big ? '글자 보통으로' : '글자 크게'; b.setAttribute('aria-pressed', !!big);
      b.addEventListener('click', function () { big = big ? 0 : 1; LS.set('fp_fs', big); document.documentElement.classList.toggle('fs-l', !!big); FP.$$('[data-fs]').forEach(function (x) { x.textContent = big ? '글자 보통으로' : '글자 크게'; x.setAttribute('aria-pressed', !!big); }); FP.ev('fontsize', big ? 'large' : 'normal'); });
    });
  }

  // ------------------------------------------------------------ find form: prefill + draft
  function findDraft() {
    var f = document.getElementById('find-form'); if (!f) return;
    var KEY = 'fp_draft_find', skip = { agree: 1, agree_third: 1, marketing: 1, website: 1 };
    function setv(name, val) {
      var els = f.querySelectorAll('[name="' + name + '"]'); if (!els.length) return;
      Array.prototype.forEach.call(els, function (el) {
        if (el.type === 'radio') el.checked = el.value === val; else if (el.type === 'checkbox') el.checked = [].concat(val).indexOf(el.value) >= 0; else el.value = val;
      });
    }
    var d = LS.get(KEY, null), used = false;
    if (d && d.v && Date.now() - d.t < 14 * 86400e3) { Object.keys(d.v).forEach(function (k) { setv(k, d.v[k]); }); used = true; }
    var u = new URLSearchParams(location.search);
    ['industry', 'deal', 'purpose', 'product', 'ksic', 'region_memo', 'memo'].forEach(function (k) { if (u.get(k)) setv(k, u.get(k)); });
    if (u.get('regions')) setv('regions', u.get('regions').split('|'));
    if (used) {
      var n = document.createElement('div'); n.className = 'note'; n.style.margin = '0 0 14px';
      n.innerHTML = '지난번에 쓰던 내용을 불러왔어요. <button type="button" class="link" style="background:none;border:0;cursor:pointer;padding:0">처음부터 다시 쓰기</button>';
      f.querySelector('.wz-body').insertBefore(n, f.querySelector('.wz-body').firstChild);
      n.querySelector('button').onclick = function () { LS.del(KEY); location.href = location.pathname; };
    }
    var t;
    f.addEventListener('input', function () {
      clearTimeout(t); t = setTimeout(function () {
        var v = {};
        Array.prototype.forEach.call(f.querySelectorAll('input,select,textarea'), function (el) {
          if (!el.name || skip[el.name]) return;
          if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; } else if (el.type === 'checkbox') { if (el.checked) (v[el.name] = v[el.name] || []).push(el.value); } else if (el.value) v[el.name] = el.value;
        });
        LS.set(KEY, { t: Date.now(), v: v });
      }, 500);
    });
    var ev0 = FP.ev; FP.ev = function (type, label) { if (type === 'form' && label === 'find:done') LS.del(KEY); return ev0(type, label); };
  }

  // ------------------------------------------------------------ home: 이어 보기
  function homeRecent() {
    var box = document.getElementById('home-recent'); if (!box) return;
    var rv = FP.recent.list().slice(0, 6), fv = FP.fav.list().slice(0, 6);
    if (!rv.length && !fv.length) return;
    function tiles(l) { return '<div class="tiles">' + l.map(function (x) { return '<a class="tile" href="' + E(x.u) + '"><b style="font-weight:600;font-size:14.5px">' + E(x.n) + '</b><span>' + FP.typeLabel(x.t) + '</span></a>'; }).join('') + '</div>'; }
    box.innerHTML = '<div class="wrap">' + (rv.length ? '<div class="sec-hd" style="margin-bottom:12px"><h2 style="font-size:20px;margin:0">이어서 보기</h2><a class="link small" href="/saved/">관심 목록·최근 본 페이지 →</a></div>' + tiles(rv) : '') + (fv.length ? '<h2 style="font-size:20px" class="mt3">관심 등록한 곳</h2>' + tiles(fv) : '') + '</div>';
    box.classList.remove('hide');
  }

  document.addEventListener('DOMContentLoaded', function () {
    chrome(); pageActions(); sectionNav(); sortable(); hubFilter(); textFilter(); findDraft(); homeRecent(); drawCmpBar();
  });
})();
