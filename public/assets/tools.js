/* 길잡이 진단, 입지 탐색기, 지역 비교, 관심 목록 */
(function () {
  'use strict';
  var FP = window.FP, E = FP.esc, F = FP.fmt;
  var pct = function (a, b) { return b ? (a * 100 / b).toFixed(1) + '%' : '-'; };
  var py = function (m) { return m ? Math.round(m / 3.3058) : 0; };
  var SG = null;
  function loadSgg() { return SG ? Promise.resolve(SG) : fetch('/data/sgg.json').then(function (r) { return r.json(); }).then(function (j) { SG = j; return j; }); }
  function jsonEl(id) { try { return JSON.parse(document.getElementById(id).textContent); } catch (e) { return null; } }

  // ------------------------------------------------------------ 상황 진단
  var IND = [
    ['식품', '10', 'food-factory'], ['화장품', '20', 'cosmetics-factory'], ['금속·기계 가공', '25', 'metal-processing-factory'], ['플라스틱·고무', '22', 'plastic-injection-factory'],
    ['전자·전기 조립', '26', 'knowledge-industry-center'], ['봉제·의류', '14', ''], ['인쇄', '18', ''], ['목공·가구', '32', 'environmental-permits'], ['기타', '', '']
  ];
  var WORRY = {
    region: ['어느 지역이 좋을지', [['입지 탐색기로 업종이 모인 지역 보기', '/explore/'], ['계획입지와 개별입지 차이', '/guide/planned-vs-individual-site/']]],
    zoning: ['내 업종이 들어갈 수 있는지', [['용도지역별 공장 입지', '/guide/zoning-for-factories/'], ['공장등록 500㎡ 기준', '/guide/factory-registration/'], ['제조업소와 공장의 차이', '/guide/manufacturing-shop-vs-factory/']]],
    power: ['전력·층고·설비 반입', [['공장 전력 용량 확인법', '/guide/factory-power-capacity/'], ['층고·바닥하중·호이스트', '/guide/ceiling-height-floor-load/']]],
    cost: ['비용과 임대 조건', [['공장 매매 vs 임대', '/guide/buy-vs-lease/'], ['중개보수 계산법', '/guide/brokerage-fee/'], ['공장 관리비 항목', '/guide/factory-maintenance-fees/']]],
    contract: ['계약과 권리관계', [['계약 전 꼭 확인할 12가지', '/guide/factory-lease-checklist/'], ['원상복구 특약 쓰는 법', '/guide/restoration-clause/'], ['공장과 상가임대차보호법', '/guide/commercial-lease-act-factory/']]]
  };
  function diag() {
    var box = document.getElementById('diag'); if (!box) return;
    var st = { s: FP.qs('s') || '', ind: null, w: '' };
    function head(step, total, q) { return '<p class="small muted mb0">질문 ' + step + ' / ' + total + '</p><h2 style="font-size:22px;margin:4px 0 14px">' + q + '</h2>'; }
    function opts(list) { return '<div class="quiz-opt">' + list.map(function (o) { return '<button type="button" data-v="' + E(o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    function back(fn) { var b = document.createElement('p'); b.className = 'mt2 mb0'; b.innerHTML = '<button type="button" class="link" style="background:none;border:0;cursor:pointer;padding:0">← 이전 질문</button>'; b.querySelector('button').onclick = fn; box.appendChild(b); }
    function bind(fn) { FP.$$('[data-v]', box).forEach(function (b) { b.onclick = function () { fn(b.getAttribute('data-v')); }; }); }
    function q1() {
      box.innerHTML = head(1, 3, '지금 어떤 상황이신가요?') + opts([['first', '🌱 첫 공장을 구하고 있어요'], ['move', '🚚 이전하거나 넓히려고 해요'], ['found', '🔎 봐 둔 공장이 있어요'], ['owner', '🏭 공장을 내놓고 싶어요'], ['learn', '📚 아직은 알아보는 중이에요']]);
      bind(function (v) { st.s = v; if (v === 'first' || v === 'move') q2(); else result(); });
    }
    function q2() {
      box.innerHTML = head(2, 3, '무엇을 만드시나요?') + opts(IND.map(function (x, i) { return [String(i), x[0]]; }));
      bind(function (v) { st.ind = IND[+v]; q3(); }); back(q1);
    }
    function q3() {
      box.innerHTML = head(3, 3, '가장 걱정되는 점은 무엇인가요?') + opts(Object.keys(WORRY).map(function (k) { return [k, WORRY[k][0]]; }));
      bind(function (v) { st.w = v; result(); }); back(q2);
    }
    function step(t, d, links) { return '<div class="stepc"><h3>' + t + '</h3><p>' + d + '</p>' + links.map(function (l) { return '<a class="btn ' + (l[2] || 'btn-l') + ' btn-sm" href="' + l[1] + '" style="margin:0 6px 6px 0">' + l[0] + '</a>'; }).join('') + '</div>'; }
    function result() {
      var h = '', title = '';
      if (st.s === 'owner') {
        title = '공장을 내놓으시는 경우';
        h = step('공실 정보 남기기', '주소와 면적, 전력, 층고를 남기면 제휴 중개법인이 확인한 뒤 조건이 맞는 의뢰와 연결합니다. 사이트에 그대로 게시하지 않습니다.', [['공실 등록하기', '/owners/', 'btn-o']]) +
          step('우리 지역 수요 살펴보기', '같은 시군구에 어떤 업종의 공장이 많은지 보면 어떤 임차인이 올지 가늠할 수 있습니다.', [['지역별 공장 현황', '/region/'], ['입지 탐색기', '/explore/']]) +
          step('임대 전 정리할 것', '원상복구 범위와 관리비 항목을 미리 정해 두면 계약이 빨라집니다.', [['원상복구 특약', '/guide/restoration-clause/'], ['공장 관리비 항목', '/guide/factory-maintenance-fees/']]);
      } else if (st.s === 'found') {
        title = '봐 둔 공장이 있는 경우';
        h = step('체크리스트로 직접 확인', '답사 때 인쇄해 들고 가세요. 서류, 실측, 주변, 특약 25항목입니다.', [['계약 전 체크리스트', '/tools/checklist/'], ['답사 30분 순서', '/guide/site-visit-30min/']]) +
          step('검증 리포트 결과물 미리 보기', '12가지 항목을 어떻게 판정하고 어떤 근거를 붙이는지 예시로 확인하세요.', [['리포트 예시 보기', '/verify/sample/']]) +
          step('검증 신청', '가계약 전이 가장 좋습니다. 주소와 업종, 걱정되는 점을 남겨 주세요.', [['계약 전 검증 신청', '/verify/', 'btn-o']]);
      } else if (st.s === 'learn') {
        title = '알아보는 단계라면';
        h = step('기본기 잡기', '공장 계약에서 자주 나오는 말과 순서를 먼저 익혀 두세요.', [['첫 공장 구하는 순서', '/guide/first-factory-guide/'], ['용어사전', '/glossary/'], ['가이드 전체', '/guide/']]) +
          step('데이터로 감 잡기', '어느 지역에 어떤 공장이 얼마나 있는지 살펴보세요.', [['전국 공장 데이터', '/data/'], ['입지 탐색기', '/explore/']]) +
          step('사람들에게 물어보기', '먼저 겪은 분들의 이야기가 가장 빠릅니다.', [['공장 Q&A', '/community/qna/'], ['오늘의 퀴즈', '/quiz/']]);
      } else {
        var ind = st.ind || IND[8], w = WORRY[st.w] || WORRY.region, first = st.s === 'first';
        title = (first ? '첫 공장' : '이전·확장') + ' · ' + ind[0];
        var q = '?industry=' + encodeURIComponent(ind[0]) + '&purpose=' + encodeURIComponent(first ? '첫 공장 마련' : '확장 이전');
        h = step('조건을 숫자로 정리', (first ? '업종과 설비로 필요한 전력, 층고, 하중, 차량을 먼저 가늠합니다.' : '지금 공장에서 부족한 점(전력, 층고, 동선)을 기준으로 새 조건을 잡습니다.'), [['업종 조건 계산기', '/tools/calculator/']].concat(ind[2] ? [[ind[0] + ' 공장 가이드', '/guide/' + ind[2] + '/']] : [])) +
          step('지역 좁히기', ind[1] ? '같은 업종 공장이 모인 지역은 협력업체와 인력을 구하기 쉽습니다.' : '거래처, 출퇴근, 물류를 기준으로 후보 지역을 2~3곳으로 줄입니다.', [['입지 탐색기' + (ind[1] ? '에서 ' + ind[0] + ' 보기' : ''), '/explore/' + (ind[1] ? '?d=' + ind[1] : '')], ['지역 비교', '/compare/']]) +
          step('걱정되는 부분 먼저 풀기: ' + w[0], '아래 글을 읽어 두면 답사와 상담이 훨씬 빨라집니다.', w[1]) +
          step('조건 남기고 후보 받기', '정리한 조건을 남기면 맞는 후보를 찾아 같은 기준의 비교표로 보내 드립니다. 무료입니다.', [['공장 찾기 의뢰', '/find/' + q, 'btn-o'], ['간편 상담 요청', '#quick']]) +
          step('계약 전 12가지 확인', '마음에 드는 곳이 생기면 도장 찍기 전에 확인합니다.', [['검증 리포트 예시', '/verify/sample/'], ['계약 전 체크리스트', '/tools/checklist/']]);
      }
      box.innerHTML = '<span class="badge orange">' + E(title) + '</span><h2 style="font-size:22px;margin:8px 0 14px">이 순서로 진행해 보세요</h2><div class="road">' + h + '</div><p class="mt2 mb0"><button type="button" class="btn btn-g btn-sm" id="diag-re">처음부터 다시</button> <button type="button" class="btn btn-g btn-sm" onclick="print()">인쇄</button></p>';
      document.getElementById('diag-re').onclick = function () { st = { s: '', ind: null, w: '' }; q1(); };
      FP.$$('a[href="#quick"]', box).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); FP.quick(); }; });
      FP.ev('start', st.s + (st.ind ? ':' + st.ind[0] : '') + (st.w ? ':' + st.w : ''));
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (st.s === 'first' || st.s === 'move') q2(); else if (st.s) result(); else q1();
  }

  // ------------------------------------------------------------ 입지 탐색기
  function explore() {
    var out = document.getElementById('ex-out'); if (!out) return;
    var DIV = jsonEl('ex-divs') || {}, fd = document.getElementById('ex-d'), fs = document.getElementById('ex-s'), fo = document.getElementById('ex-o'), fm = document.getElementById('ex-m');
    if (FP.qs('d')) fd.value = FP.qs('d'); if (FP.qs('s')) fs.value = FP.qs('s');
    loadSgg().then(function (S) {
      function run(track) {
        var d = fd.value, sd = fs.value, sort = fo.value, min = +fm.value;
        var N = 0, Nd = 0; S.forEach(function (x) { N += x.n; if (d && x.d[d]) Nd += x.d[d][0]; });
        var rows = S.filter(function (x) { return !sd || x.s === sd; }).map(function (x) {
          var v = d ? (x.d[d] || [0, 0, 0]) : [x.n, x.rt, x.m];
          return { x: x, c: v[0], share: d ? v[0] / x.n : 1, lq: d && Nd ? (v[0] / x.n) / (Nd / N) : 0, rent: v[0] ? v[1] / v[0] : 0, m: v[2], nw: x.nw / x.n };
        }).filter(function (r) { return r.c >= Math.max(1, min); });
        var key = { n: 'c', lq: 'lq', rent: 'rent', nw: 'nw', small: 'm' }[sort] || 'c';
        if (!d && sort === 'lq') key = 'c';
        rows.sort(function (a, b) { return sort === 'small' ? (a.m || 1e9) - (b.m || 1e9) : b[key] - a[key]; });
        var mx = Math.max.apply(null, [1].concat(rows.map(function (r) { return r.c; })));
        var dn = d ? DIV[d] + ' 제조' : '전체', top = rows[0];
        history.replaceState(null, '', '/explore/' + (d || sd ? '?' + (d ? 'd=' + d : '') + (d && sd ? '&' : '') + (sd ? 's=' + encodeURIComponent(sd) : '') : ''));
        var lqTop = d ? rows.slice().sort(function (a, b) { return b.lq - a.lq; })[0] : null;
        out.innerHTML = (top ? '<div class="answer"><b>결과 요약</b><p>' + E(dn) + ' 공장은 ' + (sd ? E(sd) + '에서 ' : '전국에서 ') + '조건에 맞는 시군구 ' + rows.length + '곳에 있습니다. 가장 많은 곳은 <b style="display:inline;color:inherit;font-size:inherit">' + E(top.x.s + ' ' + top.x.g) + '</b>(' + F(top.c) + '곳)' +
          (lqTop && lqTop.lq > 1 ? ', 전국 평균과 비교해 가장 몰려 있는 곳은 ' + E(lqTop.x.s + ' ' + lqTop.x.g) + '(' + lqTop.lq.toFixed(1) + '배)' : '') + '입니다.</p></div>' : '<div class="box"><p class="mb0">조건에 맞는 지역이 없습니다. 최소 공장 수를 낮추거나 지역을 넓혀 보세요.</p></div>') +
          (rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>순위</th><th>지역</th><th>' + (d ? '해당 업종 공장' : '등록공장') + '</th>' + (d ? '<th class="r">지역 내 비중</th><th class="r" title="전국 평균 비중 대비 몇 배 모여 있는지">특화도</th>' : '') + '<th class="r">임대 비율</th><th class="r">제조면적 중앙값</th><th class="r">최근 5년 신규</th><th></th></tr></thead><tbody>' +
            rows.slice(0, 60).map(function (r, i) {
              var k = r.x.k, on = FP.cmp.has(k);
              return '<tr><td>' + (i + 1) + '</td><td><a class="link" href="/region/' + k + '/">' + E(r.x.s + ' ' + r.x.g) + '</a></td><td><div class="bar" style="grid-template-columns:1fr 64px;min-width:160px"><span class="b"><i style="width:' + (r.c * 100 / mx).toFixed(1) + '%"></i></span><span class="v">' + F(r.c) + '</span></div></td>' +
                (d ? '<td class="r">' + (r.share * 100).toFixed(1) + '%</td><td class="r">' + (r.lq >= 1.5 ? '<b style="color:#D9570D">' + r.lq.toFixed(1) + '배</b>' : r.lq.toFixed(1) + '배') + '</td>' : '') +
                '<td class="r">' + (r.rent * 100).toFixed(0) + '%</td><td class="r">' + (r.m ? F(py(r.m)) + '평' : '-') + '</td><td class="r">' + (r.nw * 100).toFixed(0) + '%</td><td class="r" style="white-space:nowrap"><button type="button" class="act' + (on ? ' on' : '') + '" data-cmp="' + k + '" style="height:30px;padding:0 10px">' + (on ? '✓ 담김' : '비교') + '</button></td></tr>';
            }).join('') + '</tbody></table></div><p class="small muted mt1">특화도는 그 지역 공장 중 해당 업종의 비중이 전국 평균의 몇 배인지를 뜻합니다. 1.5배 이상이면 그 업종이 눈에 띄게 모인 곳입니다. 임대 비율·면적은 ' + (d ? '해당 업종' : '지역 전체') + ' 기준이며, 최근 5년 신규는 지역 전체 기준입니다.</p>' +
            '<div class="box cta-box mt3"><h3>이 조건으로 공장을 찾아볼까요?</h3><p>상위 지역을 중심으로 후보를 찾아 비교표로 보내 드립니다.</p><a class="btn btn-o" href="/find/?' + (d ? 'product=' + encodeURIComponent(DIV[d]) + '&' : '') + 'region_memo=' + encodeURIComponent(rows.slice(0, 3).map(function (r) { return r.x.s + ' ' + r.x.g; }).join(', ')) + '" data-ev="explore_find">공장 찾기 의뢰</a></div>' : '');
        FP.$$('[data-cmp]', out).forEach(function (b) { b.onclick = function () { FP.cmp.toggle(b.getAttribute('data-cmp')); var on = FP.cmp.has(b.getAttribute('data-cmp')); b.classList.toggle('on', on); b.textContent = on ? '✓ 담김' : '비교'; }; });
        if (track) FP.ev('explore', (d || 'all') + (sd ? ':' + sd : ''));
      }
      [fd, fs, fo, fm].forEach(function (el) { el.onchange = function () { run(true); }; });
      run(false);
    }).catch(function () { out.innerHTML = '<p class="msg err">자료를 불러오지 못했습니다. 새로고침해 주세요.</p>'; });
  }

  // ------------------------------------------------------------ 지역 비교
  function compare() {
    var out = document.getElementById('cmp-out'); if (!out) return;
    var add = document.getElementById('cmp-add'), dl = document.getElementById('cmp-dl'), DIV = jsonEl('ex-divs') || {};
    loadSgg().then(function (S) {
      var by = {}, byName = {}; S.forEach(function (x) { by[x.k] = x; byName[x.s + ' ' + x.g] = x.k; });
      dl.innerHTML = S.map(function (x) { return '<option value="' + E(x.s + ' ' + x.g) + '">'; }).join('');
      var r = FP.qs('r');
      if (r) { var ks = r.split('|').filter(function (k) { return by[k]; }).slice(0, 4); if (ks.length) FP.LS.set('fp_cmp', ks); }
      function draw() {
        var ks = FP.cmp.list().filter(function (k) { return by[k]; }), L = ks.map(function (k) { return by[k]; });
        history.replaceState(null, '', '/compare/' + (ks.length ? '?r=' + ks.join('|') : ''));
        if (!L.length) { out.innerHTML = '<div class="box center"><p>비교할 지역을 위 검색창에서 골라 담아 보세요. 지역 페이지나 입지 탐색기의 “비교” 버튼으로도 담을 수 있습니다.</p><p class="mb0">' + ['gyeonggi/hwaseong-si-manse-gu', 'gyeonggi/gimpo-si', 'incheon/namdong-gu'].filter(function (k) { return by[k]; }).map(function (k) { return '<button type="button" class="chip" data-add="' + k + '">+ ' + E(by[k].s + ' ' + by[k].g) + '</button>'; }).join(' ') + '</p></div>'; FP.$$('[data-add]', out).forEach(function (b) { b.onclick = function () { FP.cmp.toggle(b.getAttribute('data-add')); draw(); }; }); return; }
        function row(label, fn, best, hint) {
          var vals = L.map(fn), nums = vals.map(function (v) { return typeof v === 'object' ? v[0] : null; });
          var bi = -1; if (best && L.length > 1) { var m = best === 'max' ? Math.max.apply(null, nums) : Math.min.apply(null, nums); bi = nums.indexOf(m); }
          return '<tr><td' + (hint ? ' title="' + E(hint) + '"' : '') + '>' + label + '</td>' + vals.map(function (v, i) { return '<td class="' + (i === bi ? 'best' : '') + '">' + (typeof v === 'object' ? v[1] : v) + '</td>'; }).join('') + '</tr>';
        }
        var small = function (x) { var t = x.b.reduce(function (a, c) { return a + c; }, 0); return t ? (x.b[0] + x.b[1]) * 100 / t : 0; };
        var topDiv = function (x) { return Object.keys(x.d).map(function (k) { return [k, x.d[k][0]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3); };
        out.innerHTML = '<div class="tbl-wrap"><table class="tbl cmp-tbl"><thead><tr><th>항목</th>' + L.map(function (x) { return '<th><a class="link" href="/region/' + x.k + '/">' + E(x.s + ' ' + x.g) + '</a> <button type="button" class="link xs" data-rm="' + x.k + '" style="background:none;border:0;cursor:pointer;color:#9CA3AF" aria-label="빼기">✕</button></th>'; }).join('') + '</tr></thead><tbody>' +
          row('등록공장 수', function (x) { return [x.n, F(x.n) + '곳']; }, 'max') +
          row('임대 공장 비율', function (x) { return [x.rt / x.n, pct(x.rt, x.n)]; }, 'max', '임대 비율이 높으면 임대 매물을 찾기 쉬운 편입니다') +
          row('산업단지 등 계획입지 비율', function (x) { return [x.pl / x.n, pct(x.pl, x.n)]; }, 'max') +
          row('제조시설 면적 중앙값', function (x) { return [x.m, F(py(x.m)) + '평 (' + F(x.m) + '㎡)']; }) +
          row('100평 미만 소형 공장 비중', function (x) { var v = small(x); return [v, v.toFixed(1) + '%']; }, 'max', '첫 공장을 찾는다면 소형 비중이 높은 지역이 유리합니다') +
          row('최근 5년 새로 등록한 공장', function (x) { return [x.nw / x.n, F(x.nw) + '곳 (' + pct(x.nw, x.n) + ')']; }, 'max') +
          row('산업단지', function (x) { return [x.cx, x.cx + '곳']; }, 'max') + row('지식산업센터', function (x) { return [x.kc, x.kc + '곳']; }, 'max') +
          row('많은 제조업 분류', function (x) { return topDiv(x).map(function (d) { return E(DIV[d[0]] || d[0]) + ' ' + F(d[1]); }).join('<br>'); }) +
          row('많은 세부 업종', function (x) { return x.t.map(function (t) { return E(t[0]) + ' ' + F(t[1]); }).join('<br>'); }) +
          '<tr><td></td>' + L.map(function (x) { return '<td><a class="btn btn-l btn-sm" href="/region/' + x.k + '/">공장 목록 보기</a></td>'; }).join('') + '</tr></tbody></table></div>' +
          '<p class="small muted mt1">주황색은 항목별로 가장 높은 값입니다. 좋고 나쁨이 아니라 차이를 보여 주는 표시입니다. 기준: 전국 등록공장 명부(2026-06-30).</p>' +
          '<div class="mt2" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-l btn-sm" id="cmp-share">비교 주소 복사</button><button type="button" class="btn btn-l btn-sm" onclick="print()">인쇄</button><a class="btn btn-o btn-sm" href="/find/?region_memo=' + encodeURIComponent(L.map(function (x) { return x.s + ' ' + x.g; }).join(', ')) + '" data-ev="compare_find">이 지역들로 공장 찾기 의뢰</a></div>';
        FP.$$('[data-rm]', out).forEach(function (b) { b.onclick = function () { FP.cmp.toggle(b.getAttribute('data-rm')); draw(); }; });
        document.getElementById('cmp-share').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { FP.toast('비교 주소를 복사했어요.'); }); FP.ev('share', 'compare'); };
      }
      function tryAdd() { var k = byName[add.value.trim()]; if (!k) return; if (!FP.cmp.has(k)) FP.cmp.toggle(k); add.value = ''; draw(); }
      add.addEventListener('change', tryAdd); add.addEventListener('input', function () { if (byName[add.value.trim()]) tryAdd(); });
      draw(); if (FP.cmp.list().length > 1) FP.ev('compare', 'view');
    }).catch(function () { out.innerHTML = '<p class="msg err">자료를 불러오지 못했습니다.</p>'; });
  }

  // ------------------------------------------------------------ 관심 목록
  function saved() {
    var box = document.getElementById('saved'); if (!box) return;
    function draw() {
      var fv = FP.fav.list(), rv = FP.recent.list(), g = {};
      fv.forEach(function (x) { var k = FP.typeLabel(x.t); (g[k] = g[k] || []).push(x); });
      box.innerHTML = '<div class="dl-head"><h2 style="margin:0">관심 목록 <span class="muted small">' + fv.length + '</span></h2>' + (fv.length ? '<button type="button" class="btn btn-g btn-sm" id="fv-clear">모두 지우기</button>' : '') + '</div>' +
        (fv.length ? Object.keys(g).map(function (k) { return '<h3 class="mt3">' + k + '</h3><div class="tiles">' + g[k].map(function (x) { return '<div class="tile"><a href="' + E(x.u) + '" style="min-width:0"><b style="font-weight:600;font-size:14.5px">' + E(x.n) + '</b></a><button type="button" data-rm="' + E(x.u) + '" style="background:none;border:0;cursor:pointer;color:#9CA3AF" aria-label="관심 목록에서 빼기">✕</button></div>'; }).join('') + '</div>'; }).join('')
          : '<div class="box mt2"><p class="mb0">아직 담은 곳이 없습니다. 지역·업종·산업단지·공장 페이지 위쪽의 <b>☆ 관심 등록</b>을 눌러 보세요.</p><p class="mt2 mb0"><a class="btn btn-l btn-sm" href="/region/">지역별 공장</a> <a class="btn btn-l btn-sm" href="/explore/">입지 탐색기</a></p></div>') +
        '<div class="dl-head mt4"><h2 style="margin:0">최근 본 페이지 <span class="muted small">' + rv.length + '</span></h2>' + (rv.length ? '<button type="button" class="btn btn-g btn-sm" id="rv-clear">기록 지우기</button>' : '') + '</div>' +
        (rv.length ? '<div class="tbl-wrap mt2"><table class="tbl"><tbody>' + rv.map(function (x) { return '<tr><td><a class="link" href="' + E(x.u) + '">' + E(x.n) + '</a></td><td class="small muted">' + FP.typeLabel(x.t) + '</td><td class="r small muted">' + FP.ago(new Date(x.ts).toISOString()) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted mt2">아직 본 페이지가 없습니다.</p>') +
        '<p class="small muted mt3">관심 목록과 최근 본 페이지는 지금 쓰는 기기의 브라우저에만 저장됩니다. 다른 기기에서는 보이지 않으며, 브라우저 기록을 지우면 함께 사라집니다.</p>';
      FP.$$('[data-rm]', box).forEach(function (b) { b.onclick = function () { FP.fav.toggle({ u: b.getAttribute('data-rm') }); draw(); }; });
      var a = document.getElementById('fv-clear'); if (a) a.onclick = function () { if (window.confirm('관심 목록을 모두 지울까요?')) { FP.LS.set('fp_fav', []); draw(); } };
      var c = document.getElementById('rv-clear'); if (c) c.onclick = function () { FP.LS.set('fp_recent', []); draw(); };
    }
    draw();
  }

  document.addEventListener('DOMContentLoaded', function () { diag(); explore(); compare(); saved(); });
})();
