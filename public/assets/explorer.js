/* 시군구 공장 목록 탐색, 검색 결과 페이지 */
(function () {
  'use strict';
  var FP = window.FP;
  function explorer() {
    var box = document.getElementById('fx'); if (!box) return;
    var sd = box.getAttribute('data-sido'), sg = box.getAttribute('data-sgg');
    var body = document.getElementById('fx-body'), pager = document.getElementById('fx-pager'), count = document.getElementById('fx-count');
    var q = document.getElementById('fx-q'), plan = document.getElementById('fx-plan'), own = document.getElementById('fx-own'), sort = document.getElementById('fx-sort');
    var rows = null, kn = {}, page = 1, per = 30, t;
    fetch('/data/fi/' + sd + '/' + sg + '.json').then(function (r) { return r.json(); }).then(function (d) {
      rows = d.map(function (x, i) { x.i = i; return x; });
      return FP.searchIndex();
    }).then(function (idx) { idx.forEach(function (it) { if (it[0] === 'i') { var m = /KSIC (\d{5})/.exec(it[3]); if (m) kn[m[1]] = it[1]; } }); draw(); })
      .catch(function () { body.innerHTML = '<tr><td colspan="4" class="muted">목록을 불러오지 못했습니다.</td></tr>'; });
    function draw() {
      if (!rows) return;
      var s = q.value.trim().toLowerCase(), pl = plan.value, ow = own.value;
      var f = rows.filter(function (x) { return (!s || (x[0] + ' ' + x[2] + ' ' + (kn[x[1]] || '')).toLowerCase().indexOf(s) >= 0) && (pl === '' || String(x[3]) === pl) && (ow === '' || String(x[4]) === ow); });
      if (sort.value === 'area') f.sort(function (a, b) { return b[5] - a[5]; }); else if (sort.value === 'name') f.sort(function (a, b) { return a[0].localeCompare(b[0], 'ko'); });
      count.textContent = FP.fmt(f.length) + '곳';
      var pages = Math.max(1, Math.ceil(f.length / per)); if (page > pages) page = 1;
      body.innerHTML = f.slice((page - 1) * per, page * per).map(function (x) {
        return '<tr><td><a class="link" href="/factory/' + sd + '/' + sg + '/' + x.i + '/"' + (x[6] ? ' rel="nofollow"' : '') + '>' + FP.esc(x[0]) + '</a> ' + (x[3] ? '<span class="badge navy">계획</span>' : '') + (x[4] === 2 ? ' <span class="badge">임대</span>' : '') + '</td><td class="small">' + FP.esc(kn[x[1]] || x[1] || '') + '</td><td class="small muted">' + FP.esc(x[2]) + '</td><td class="r">' + (x[5] ? FP.fmt(x[5]) + '㎡' : '-') + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted">조건에 맞는 공장이 없습니다.</td></tr>';
      var h = '';
      if (pages > 1) {
        var a = Math.max(1, page - 4), b = Math.min(pages, a + 8);
        if (page > 1) h += '<button data-p="' + (page - 1) + '">‹</button>';
        for (var i = a; i <= b; i++) h += '<button class="' + (i === page ? 'on' : '') + '" data-p="' + i + '">' + i + '</button>';
        if (page < pages) h += '<button data-p="' + (page + 1) + '">›</button>';
      }
      pager.innerHTML = h;
      FP.$$('button', pager).forEach(function (bt) { bt.onclick = function () { page = +bt.getAttribute('data-p'); draw(); box.scrollIntoView({ behavior: 'smooth' }); }; });
    }
    q.oninput = function () { clearTimeout(t); t = setTimeout(function () { page = 1; draw(); if (q.value.length > 1) FP.ev('search', 'sgg:' + q.value); }, 250); };
    plan.onchange = own.onchange = sort.onchange = function () { page = 1; draw(); };
  }
  function searchPage() {
    var f = document.getElementById('search-page-form'); if (!f) return;
    var inp = document.getElementById('sp-q'), res = document.getElementById('sp-res');
    function run() {
      var q = inp.value.trim();
      history.replaceState(null, '', '/search/?q=' + encodeURIComponent(q));
      FP.searchIndex().then(function () {
        var r = FP.searchRun(q, 120), groups = {};
        r.forEach(function (it) { (groups[it[0]] = groups[it[0]] || []).push(it); });
        var order = ['p', 'r', 'i', 'c', 'k', 'g', 't'];
        res.innerHTML = q ? (r.length ? order.filter(function (k) { return groups[k]; }).map(function (k) {
          return '<h2 class="mt3" style="font-size:20px">' + FP.kindLabel(k) + ' <span class="muted small">' + groups[k].length + '</span></h2><div class="tiles">' + groups[k].slice(0, 40).map(function (it) { return '<a class="tile" href="' + it[2] + '"><b style="font-weight:600;font-size:14.5px">' + FP.esc(it[1]) + '</b><span>' + FP.esc((it[3] || '').slice(0, 26)) + '</span></a>'; }).join('') + '</div>';
        }).join('') : '<div class="box"><p>“' + FP.esc(q) + '”에 맞는 결과가 없습니다.</p><p class="small muted">회사 이름은 지역 페이지의 공장 목록에서 찾을 수 있어요. 시군구 이름으로 먼저 검색해 보세요.</p><a class="btn btn-o" href="/find/">공장 찾기 의뢰</a></div>') : '<p class="muted">검색어를 입력하세요.</p>';
        if (q) FP.ev('search', q);
        if (q && FP.saveQ) FP.saveQ(q);
        if (q && FP.nameSearch) FP.nameSearch(q, 60).then(function (j) {
          if (!j.items.length) return;
          var none = res.querySelector('.box'); if (none && !r.length) none.remove();
          res.insertAdjacentHTML('beforeend', '<h2 class="mt3" style="font-size:20px">회사(공장) <span class="muted small">' + FP.fmt(j.total) + '</span></h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>회사명</th><th>지역</th></tr></thead><tbody>' + j.items.map(function (x) { return '<tr><td><a class="link" href="' + x.url + '">' + FP.esc(x.name) + '</a></td><td>' + FP.esc(x.where) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (j.total > j.items.length ? '<p class="small muted mt1">회사명을 더 길게 입력하면 결과가 좁혀집니다.</p>' : ''));
        });
      });
    }
    f.onsubmit = function (e) { e.preventDefault(); run(); };
    inp.value = FP.qs('q') || ''; run();
  }
  document.addEventListener('DOMContentLoaded', function () { explorer(); searchPage(); });
})();
