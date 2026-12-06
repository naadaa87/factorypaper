/* 공장백서 관리자: KPI 대시보드, 유입 분석, 의뢰·공실·정정·게시물·신고·회원 관리, 설정 */
(function () {
  'use strict';
  var FP = window.FP, E = function (s) { return FP.esc(s); }, F = function (n) { return FP.fmt(n); };
  var main, KEY = '';
  try { KEY = sessionStorage.getItem('fp_ak') || ''; } catch (e) {}
  var ST = { received: '접수', checking: '조건 확인 중', searching: '후보 탐색 중', proposed: '후보 제안', visiting: '답사·검증 진행', reported: '리포트 전달', contracted: '계약 완료', waiting: '대기 의뢰', closed: '종료' };
  var KIND = { find: '공장 찾기', verify: '계약 전 검증', foreign: '외국어 문의' };
  var REF = { direct: '직접 방문', search: '검색엔진', ai: 'AI 검색·답변', social: 'SNS·블로그', referral: '다른 사이트', internal: '사이트 내부', campaign: '캠페인(utm)', other: '기타' };
  var PK = { home: '홈', find: '공장 찾기 의뢰', verify: '계약 전 검증', track: '진행 조회', data: '공장 데이터', region: '시도', 'region-hub': '지역 목록', sgg: '시군구', industry: '세부 업종', 'industry-hub': '업종 목록', division: '업종 분류', complex: '산업단지', 'complex-hub': '산업단지 목록', kic: '지식산업센터', 'kic-hub': '지식산업센터 목록', factory: '공장 상세', guide: '가이드', 'guide-hub': '가이드 목록', glossary: '용어사전', faq: 'FAQ', community: '커뮤니티 목록', post: '게시글', write: '글쓰기', ranking: '랭킹', levels: '등급 안내', quiz: '퀴즈', calc: '계산기', checklist: '체크리스트', 'intl-home': '외국어 홈', intl: '외국어 페이지', 'intl-contact': '외국어 문의', mypage: '마이페이지', login: '로그인', signup: '회원가입', owners: '공실 등록', correction: '정정 요청', service: '서비스 안내', process: '진행 절차', about: '소개', search: '검색' };
  var days = 30;

  function api(path, opt) {
    opt = opt || {}; opt.headers = { 'x-admin-key': KEY };
    return FP.api('/api/admin/' + path, opt);
  }
  function toast(m) { var t = document.getElementById('adm-toast'); t.innerHTML = m; t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 2200); }
  function delta(c, p, invert) {
    if (!p) return c ? '<em class="up">새로 생김</em>' : '<em class="muted">-</em>';
    var d = ((c - p) / p) * 100, up = invert ? d < 0 : d >= 0;
    return '<em class="' + (up ? 'up' : 'down') + '">' + (d >= 0 ? '▲' : '▼') + Math.abs(d).toFixed(1) + '%</em>';
  }
  function kpi(label, cur, prev, suffix, invert, hint) {
    return '<div class="kpi" title="' + E(hint || '') + '"><span>' + E(label) + '</span><b>' + (typeof cur === 'number' ? F(cur) : E(cur)) + (suffix || '') + '</b>' + (prev !== undefined && prev !== null ? delta(cur, prev, invert) + ' <span class="xs muted">직전 ' + F(prev) + (suffix || '') + '</span>' : '') + '</div>';
  }
  function line(series, keys, colors, h) {
    h = h || 200; var w = 760, pad = 30, n = series.length;
    var mx = Math.max.apply(null, [1].concat(series.map(function (s) { return Math.max.apply(null, keys.map(function (k) { return s[k]; })); })));
    var x = function (i) { return pad + (n <= 1 ? 0 : (i * (w - pad * 2)) / (n - 1)); }, y = function (v) { return h - pad - (v / mx) * (h - pad * 2); };
    var grid = [0, .5, 1].map(function (g) { var yy = y(mx * g); return '<line x1="' + pad + '" x2="' + (w - pad) + '" y1="' + yy + '" y2="' + yy + '" stroke="#EEF0F3"/><text x="4" y="' + (yy + 4) + '" font-size="10" fill="#9CA3AF">' + F(Math.round(mx * g)) + '</text>'; }).join('');
    var paths = keys.map(function (k, ki) { return '<polyline fill="none" stroke="' + colors[ki] + '" stroke-width="2.2" points="' + series.map(function (s, i) { return x(i) + ',' + y(s[k]); }).join(' ') + '"/>'; }).join('');
    var lbl = series.map(function (s, i) { return (i % Math.ceil(n / 8) === 0 || i === n - 1) ? '<text x="' + x(i) + '" y="' + (h - 8) + '" font-size="10" fill="#9CA3AF" text-anchor="middle">' + s.day.slice(5) + '</text>' : ''; }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto">' + grid + paths + lbl + '</svg>';
  }
  function barsH(rows, label, val, max) {
    max = max || Math.max.apply(null, [1].concat(rows.map(val)));
    return '<div class="bars">' + rows.map(function (r) { return '<div class="bar"><span class="t">' + label(r) + '</span><span class="b"><i style="width:' + (val(r) * 100 / max).toFixed(1) + '%"></i></span><span class="v">' + F(val(r)) + '</span></div>'; }).join('') + '</div>';
  }
  function table(cols, rows) {
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="r"' : '') + '>' + E(c[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) { return '<tr>' + cols.map(function (c) { var v = typeof c[1] === 'function' ? c[1](r) : E(r[c[1]]); return '<td' + (c[2] ? ' class="r"' : '') + '>' + (v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + cols.length + '" class="muted">자료가 없습니다.</td></tr>') + '</tbody></table></div>';
  }
  function rangeSel() {
    return '<div class="filter">' + [7, 30, 90].map(function (d) { return '<button class="btn btn-sm ' + (d === days ? 'btn-p' : 'btn-l') + '" data-days="' + d + '">' + d + '일</button>'; }).join('') + '</div>';
  }
  function bindRange(fn) { FP.$$('[data-days]', main).forEach(function (b) { b.onclick = function () { days = +b.getAttribute('data-days'); fn(); }; }); }

  // ---------------------------------------------------------------- KPI
  function tabKpi() {
    main.innerHTML = '<p class="muted">KPI를 계산하는 중…</p>';
    api('kpi?days=' + days).then(function (j) {
      var c = j.cur, p = j.prev, t = j.totals;
      var pipe = {}; j.pipeline.forEach(function (x) { pipe[x.status] = x.n; });
      var hm = {}, hmax = 1; j.hours.forEach(function (h) { hm[h.dow + '_' + h.hour] = h.n; hmax = Math.max(hmax, h.n); });
      var dows = ['일', '월', '화', '수', '목', '금', '토'];
      var heat = '<div class="heat"><span></span>' + Array.from({ length: 24 }, function (_, i) { return '<span class="xs muted" style="text-align:center">' + (i % 3 === 0 ? i : '') + '</span>'; }).join('') +
        [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<span class="xs muted">' + dows[d] + '</span>' + Array.from({ length: 24 }, function (_, hh) { var v = hm[d + '_' + hh] || 0; return '<i title="' + dows[d] + ' ' + hh + '시 ' + v + 'PV" style="opacity:' + (v ? 0.12 + (v / hmax) * 0.88 : 0.04) + '"></i>'; }).join(''); }).join('') + '</div>';
      var fn = {}; j.funnel.forEach(function (f) { fn[f.label] = f.n; });
      function funnel(k, steps) {
        var top = fn[k + ':view'] || 0;
        return '<div class="funnel"><h3 style="font-size:14px">' + KIND[k] + ' 폼</h3>' + [['폼 진입', 'view']].concat(steps).map(function (s) { var v = fn[k + ':' + s[1]] || 0; return '<div class="fs"><span class="small">' + s[0] + '</span><div style="width:' + (top ? Math.max(4, v * 100 / top) : 4) + '%">' + F(v) + '</div><span class="small muted r">' + (top ? (v * 100 / top).toFixed(1) + '%' : '-') + '</span></div>'; }).join('') + '</div>';
      }
      main.innerHTML = '<div class="dl-head"><div><h1 style="font-size:26px;margin:0">KPI 대시보드</h1><p class="small muted mb0">' + j.range.start + ' ~ ' + j.range.end + ' (한국시간) · 직전 같은 기간과 비교</p></div>' + rangeSel() + '</div>' +
        '<div class="kpis mt2">' + [['새 의뢰', t.newReq], ['새 공실 제보', t.newList], ['새 정정 요청', t.newCorr], ['새 신고', t.newRep]].map(function (x) { return '<div class="kpi" style="' + (x[1] ? 'border-color:#F26B1D;background:#FFF8F2' : '') + '"><span>처리 대기 · ' + x[0] + '</span><b>' + F(x[1]) + '</b></div>'; }).join('') + '</div>' +
        '<h2 class="mt3" style="font-size:18px">방문</h2><div class="kpis">' + kpi('방문자 수(UV)', c.visitors, p.visitors, '', 0, '기간 내 서로 다른 방문 브라우저 수') + kpi('방문(세션)', c.sessions, p.sessions) + kpi('페이지뷰(PV)', c.pv, p.pv) + kpi('신규 방문자', c.newVisitors, p.newVisitors) +
        kpi('세션당 페이지', c.pps, p.pps) + kpi('평균 체류', c.dwell, p.dwell, '초') + kpi('이탈률', c.bounce, p.bounce, '%', 1, '페이지 1개만 보고 나간 방문 비율') + '</div>' +
        '<h2 class="mt3" style="font-size:18px">의뢰·예약 신청</h2><div class="kpis">' + kpi('전체 의뢰', c.requests, p.requests) + kpi('공장 찾기 의뢰', c.find, p.find) + kpi('계약 전 검증 신청', c.verify, p.verify) + kpi('외국어 문의', c.foreign, p.foreign) +
        kpi('방문자 대비 의뢰율', c.conv, p.conv, '%') + kpi('의뢰 폼 전환율', c.formConv, p.formConv, '%', 0, '의뢰 폼을 본 세션 중 접수까지 간 비율') + kpi('누적 계약 완료', t.contracted) + '</div>' +
        '<h2 class="mt3" style="font-size:18px">조회·콘텐츠</h2><div class="kpis">' + kpi('공장 데이터 조회', c.dataPv, p.dataPv, '', 0, '지역·업종·산업단지·지식산업센터·공장 상세 페이지뷰') + kpi('공장 상세 조회', c.factoryPv, p.factoryPv) + kpi('가이드 조회', c.guidePv, p.guidePv) + '</div>' +
        '<h2 class="mt3" style="font-size:18px">회원·커뮤니티</h2><div class="kpis">' + kpi('회원가입', c.signups, p.signups) + kpi('· 이메일', c.signupBy.email || 0, p.signupBy.email || 0) + kpi('· 카카오', c.signupBy.kakao || 0, p.signupBy.kakao || 0) + kpi('· 구글', c.signupBy.google || 0, p.signupBy.google || 0) +
        kpi('활동 회원', c.activeMembers, p.activeMembers, '', 0, '포인트가 쌓인 회원 수') + kpi('게시글', c.posts, p.posts) + kpi('댓글', c.comments, p.comments) + kpi('공실 제보', c.listings, p.listings) + kpi('정정 요청', c.corrections, p.corrections) + kpi('누적 회원', t.users) + '</div>' +
        '<div class="grid g2 mt3"><div class="chart"><h3>일별 방문자·페이지뷰</h3>' + line(j.series, ['pv', 'visitors'], ['#9FB6D4', '#123B6D']) + '<div class="legend"><span style="--c:#123B6D">방문자</span><span style="--c:#9FB6D4">페이지뷰</span></div></div>' +
        '<div class="chart"><h3>일별 의뢰·회원가입</h3>' + line(j.series, ['requests', 'signups'], ['#F26B1D', '#15803D']) + '<div class="legend"><span style="--c:#F26B1D">의뢰</span><span style="--c:#15803D">회원가입</span></div></div></div>' +
        '<div class="grid g2 mt3"><div class="chart"><h3>의뢰 진행 단계 (전체)</h3>' + barsH(Object.keys(ST).map(function (k) { return [ST[k], pipe[k] || 0]; }), function (r) { return r[0]; }, function (r) { return r[1]; }) + '</div>' +
        '<div class="chart"><h3>의뢰 폼 퍼널</h3>' + funnel('find', [['입력 시작', 'start'], ['2단계', 'step2'], ['3단계', 'step3'], ['4단계', 'step4'], ['제출', 'submit'], ['접수 완료', 'done']]) + funnel('verify', [['입력 시작', 'start'], ['2단계', 'step2'], ['3단계', 'step3'], ['접수 완료', 'done']]) + '</div></div>' +
        '<div class="grid g2 mt3"><div class="chart"><h3>요일·시간대별 페이지뷰</h3>' + heat + '</div><div class="chart"><h3>최근 의뢰</h3>' + table([['접수번호', function (r) { return '<a class="link" data-goreq="' + r.code + '">' + r.code + '</a>'; }], ['종류', function (r) { return KIND[r.kind]; }], ['상태', function (r) { return '<span class="badge orange">' + ST[r.status] + '</span>'; }], ['이름', 'name'], ['접수', function (r) { return FP.ago(r.created_at); }]], j.recent) + '</div></div>' +
        '<div class="mt3" style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-l btn-sm" data-exp="daily">일별 방문 CSV</a><a class="btn btn-l btn-sm" data-exp="requests">의뢰 CSV</a><a class="btn btn-l btn-sm" data-exp="users">회원 CSV</a></div>';
      bindRange(tabKpi); bindExport();
      FP.$$('[data-goreq]', main).forEach(function (a) { a.onclick = function () { reqQ = a.getAttribute('data-goreq'); go('requests'); }; });
    }).catch(err);
  }

  // ---------------------------------------------------------------- traffic
  function tabTraffic() {
    main.innerHTML = '<p class="muted">불러오는 중…</p>';
    api('traffic?days=' + days).then(function (j) {
      var tot = j.refs.reduce(function (a, r) { return a + r.sessions; }, 0) || 1;
      main.innerHTML = '<div class="dl-head"><h1 style="font-size:26px;margin:0">유입·페이지 분석</h1>' + rangeSel() + '</div>' +
        '<div class="grid g3 mt2"><div class="chart"><h3>유입 경로 (방문 기준)</h3>' + barsH(j.refs, function (r) { return REF[r.ref_type] || r.ref_type || '기타'; }, function (r) { return r.sessions; }) + '<p class="xs muted mt1">검색엔진 ' + ((j.refs.filter(function (r) { return r.ref_type === 'search'; })[0] || { sessions: 0 }).sessions * 100 / tot).toFixed(1) + '% · AI ' + ((j.refs.filter(function (r) { return r.ref_type === 'ai'; })[0] || { sessions: 0 }).sessions * 100 / tot).toFixed(1) + '%</p></div>' +
        '<div class="chart"><h3>기기</h3>' + barsH(j.devices, function (r) { return { mobile: '모바일', desktop: 'PC', tablet: '태블릿' }[r.device] || r.device; }, function (r) { return r.visitors; }) + '<h3 class="mt2">언어</h3>' + barsH(j.langs, function (r) { return { ko: '한국어', en: 'English', zh: '中文', ja: '日本語' }[r.lang] || r.lang; }, function (r) { return r.pv; }) + '</div>' +
        '<div class="chart"><h3>페이지 종류별 PV</h3>' + barsH(j.kinds.slice(0, 14), function (r) { return PK[r.kind] || r.kind; }, function (r) { return r.pv; }) + '</div></div>' +
        '<div class="grid g2 mt3"><div class="chart"><h3>많이 본 페이지</h3>' + table([['경로', function (r) { return '<a class="link" href="' + E(r.path) + '" target="_blank">' + E(r.path) + '</a>'; }], ['PV', 'pv', 1], ['방문자', 'visitors', 1], ['체류(초)', 'dwell', 1]], j.pages) + '</div>' +
        '<div><div class="chart"><h3>유입 사이트</h3>' + table([['사이트', 'ref_host'], ['유형', function (r) { return REF[r.ref_type] || r.ref_type; }], ['방문', 'sessions', 1]], j.hosts) + '</div>' +
        '<div class="chart mt2"><h3>유입 검색어·캠페인 키워드</h3>' + table([['키워드', 'kw'], ['횟수', 'n', 1]], j.kws) + '<p class="xs muted mt1">검색엔진은 대부분 검색어를 넘겨주지 않습니다. 네이버 서치어드바이저·구글 서치콘솔과 함께 보세요.</p></div></div></div>' +
        '<div class="chart mt3"><h3>편의 기능 사용</h3>' + table([['기능', function (r) { return ({ fav: '관심 등록', compare: '지역 비교', explore: '입지 탐색기 조건 변경', start: '상황 진단 완료', quick: '간편 상담(열기·접수)', share: '공유', fontsize: '글자 크기', search: '검색', calc: '계산기', quiz: '퀴즈' })[r.type] || r.type; }], ['사용 횟수', 'n', 1], ['사용 방문 수', 's', 1]], j.features || []) + '</div>' +
        '<div class="grid g3 mt3"><div class="chart"><h3>첫 방문 페이지(랜딩)</h3>' + table([['경로', 'path'], ['방문', 'n', 1]], j.entries) + '</div><div class="chart"><h3>사이트 내 검색어</h3>' + table([['검색어', 'label'], ['횟수', 'n', 1]], j.searches) + '</div>' +
        '<div class="chart"><h3>버튼 클릭</h3>' + table([['버튼', 'label'], ['횟수', 'n', 1]], j.clicks) + '<h3 class="mt2">전화·메일 클릭</h3>' + table([['종류', function (r) { return r.label === 'tel' ? '전화' : '메일'; }], ['횟수', 'n', 1]], j.contacts) + '<h3 class="mt2">계산기 업종</h3>' + table([['업종', 'label'], ['횟수', 'n', 1]], j.calcs) + '</div></div>';
      bindRange(tabTraffic);
    }).catch(err);
  }

  // ---------------------------------------------------------------- requests
  var reqQ = '', reqStatus = '', reqKind = '', reqPage = 1;
  function tabRequests() {
    api('requests?q=' + encodeURIComponent(reqQ) + '&status=' + reqStatus + '&kind=' + reqKind + '&page=' + reqPage).then(function (j) {
      main.innerHTML = '<div class="dl-head"><h1 style="font-size:26px;margin:0">의뢰 관리 <span class="muted small">' + F(j.total) + '건</span></h1><a class="btn btn-l btn-sm" data-exp="requests">CSV 내보내기</a></div>' +
        '<div class="filter mt2"><input class="in" id="rq" placeholder="접수번호·이름·연락처·업종·지역 검색" value="' + E(reqQ) + '"><select class="sel" id="rs"><option value="">상태 전체</option>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === reqStatus ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select><select class="sel" id="rk"><option value="">종류 전체</option>' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (k === reqKind ? ' selected' : '') + '>' + KIND[k] + '</option>'; }).join('') + '</select></div>' +
        '<div class="mt2">' + table([['접수번호', function (r) { return '<a class="link" data-rid="' + r.id + '">' + r.code + '</a>'; }], ['종류', function (r) { return KIND[r.kind] + (r.lang !== 'ko' ? ' (' + r.lang + ')' : ''); }], ['상태', function (r) { return '<span class="badge orange">' + ST[r.status] + '</span>'; }],
          ['이름·회사', function (r) { return E(r.name) + (r.company ? '<div class="xs muted">' + E(r.company) + '</div>' : ''); }], ['연락처', function (r) { return E(r.phone) + (r.email ? '<div class="xs muted">' + E(r.email) + '</div>' : ''); }],
          ['업종·지역', function (r) { return E(r.industry) + '<div class="xs muted">' + E(r.kind === 'verify' ? r.address : r.regions) + '</div>'; }], ['면적', function (r) { return r.area_min || r.area_max ? (r.area_min || '') + '~' + (r.area_max || '') + '평' : ''; }], ['접수', function (r) { return FP.ago(r.created_at); }]], j.items) + '</div>' +
        '<div class="pager">' + Array.from({ length: Math.min(j.pages, 20) }, function (_, i) { return '<button class="' + (i + 1 === reqPage ? 'on' : '') + '" data-pg="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
      var t; document.getElementById('rq').oninput = function (e) { clearTimeout(t); t = setTimeout(function () { reqQ = e.target.value; reqPage = 1; tabRequests(); }, 400); };
      document.getElementById('rs').onchange = function (e) { reqStatus = e.target.value; reqPage = 1; tabRequests(); };
      document.getElementById('rk').onchange = function (e) { reqKind = e.target.value; reqPage = 1; tabRequests(); };
      FP.$$('[data-pg]', main).forEach(function (b) { b.onclick = function () { reqPage = +b.getAttribute('data-pg'); tabRequests(); }; });
      FP.$$('[data-rid]', main).forEach(function (a) { a.onclick = function () { reqDetail(j.items.filter(function (x) { return String(x.id) === a.getAttribute('data-rid'); })[0]); }; });
      bindExport();
      if (j.items.length === 1 && reqQ && j.items[0].code === reqQ) reqDetail(j.items[0]);
    }).catch(err);
  }
  var LBL = { code: '접수번호', kind: '종류', lang: '언어', deal: '거래', purpose: '목적', industry: '업종', product: '제품·설비', regions: '희망 지역', area_min: '최소 평', area_max: '최대 평', budget: '예산', move_in: '시기', power: '전력', height: '층고', hoist: '호이스트', vehicle: '차량', water: '급배수', wastewater: '폐수', odor_noise: '소음·냄새', gas: '가스', address: '주소', report_type: '검증 범위', company: '회사', name: '이름', phone: '연락처', email: '이메일', contact_time: '연락 시간', memo: '메모', agree_third: '제3자 제공 동의', src: '유입', created_at: '접수 시각' };
  function modal(html) {
    var m = document.getElementById('adm-modal');
    if (!m) { m = document.createElement('div'); m.className = 'modal'; m.id = 'adm-modal'; m.innerHTML = '<div class="in-box"></div>'; document.body.appendChild(m); m.onclick = function (e) { if (e.target === m) m.classList.remove('on'); }; }
    m.querySelector('.in-box').innerHTML = html; m.classList.add('on'); return m;
  }
  function reqDetail(r) {
    var m = modal('<div class="dl-head"><h2 style="margin:0">' + E(r.code) + '</h2><button class="btn btn-g btn-sm" data-x>닫기</button></div><dl class="kv mt2" style="grid-template-columns:110px 1fr">' + Object.keys(LBL).filter(function (k) { return r[k] !== null && r[k] !== '' && r[k] !== undefined; }).map(function (k) { return '<dt>' + LBL[k] + '</dt><dd style="white-space:pre-wrap">' + (k === 'kind' ? KIND[r[k]] : k === 'agree_third' ? (r[k] ? '동의' : '미동의') : k === 'phone' ? '<a class="link" href="tel:' + E(r[k]) + '">' + E(r[k]) + '</a>' : E(r[k])) + '</dd>'; }).join('') + '</dl>' +
      '<form class="form mt2" id="rf"><div class="field"><label>진행 상태</label><select class="sel" name="status">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === r.status ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>고객에게 보일 메시지 (진행 조회·마이페이지)</label><textarea class="ta" name="customer_message" style="min-height:70px">' + E(r.customer_message || '') + '</textarea></div><div class="field"><label>내부 메모</label><textarea class="ta" name="admin_memo" style="min-height:90px">' + E(r.admin_memo || '') + '</textarea></div><button class="btn btn-p">저장</button></form>');
    m.querySelector('[data-x]').onclick = function () { m.classList.remove('on'); };
    var f = m.querySelector('#rf');
    f.onsubmit = function (e) { e.preventDefault(); api('requests/' + r.id, { body: { status: f.status.value, customer_message: f.customer_message.value, admin_memo: f.admin_memo.value } }).then(function () { m.classList.remove('on'); toast('저장했습니다'); tabRequests(); }).catch(function (er) { toast(E(er.message)); }); };
  }

  // ---------------------------------------------------------------- listings / corrections
  function simpleList(path, title, cols, statuses) {
    api(path).then(function (j) {
      main.innerHTML = '<div class="dl-head"><h1 style="font-size:26px;margin:0">' + title + '</h1><a class="btn btn-l btn-sm" data-exp="' + path + '">CSV</a></div><div class="mt2">' + table(cols.concat([['상태', function (r) { return '<select class="sel" style="height:36px;min-width:110px" data-st="' + r.id + '">' + statuses.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === r.status ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>'; }], ['메모', function (r) { return '<input class="in" style="height:36px" data-memo="' + r.id + '" value="' + E(r.admin_memo || '') + '">'; }]]), j.items) + '</div>';
      FP.$$('[data-st]', main).forEach(function (s) { s.onchange = function () { var id = s.getAttribute('data-st'); api(path + '/' + id, { body: { status: s.value, admin_memo: main.querySelector('[data-memo="' + id + '"]').value } }).then(function () { toast('저장했습니다'); }); }; });
      FP.$$('[data-memo]', main).forEach(function (s) { s.onchange = function () { var id = s.getAttribute('data-memo'); api(path + '/' + id, { body: { status: main.querySelector('[data-st="' + id + '"]').value, admin_memo: s.value } }).then(function () { toast('메모 저장'); }); }; });
      bindExport();
    }).catch(err);
  }
  function tabListings() {
    simpleList('listings', '공실·매물 제보', [['등록자', function (r) { return E(r.role) + '<div class="xs muted">' + E(r.name) + ' · ' + E(r.phone) + '</div>'; }], ['주소', function (r) { return E(r.address) + '<div class="xs muted">' + E([r.area && r.area + '평', r.floor, r.deal, r.power && r.power + 'kW', r.height && r.height + 'm', r.hoist].filter(Boolean).join(' · ')) + '</div>'; }], ['설명', function (r) { return '<div class="small" style="max-width:260px;white-space:pre-wrap">' + E(r.memo) + '</div>'; }], ['접수', function (r) { return FP.ago(r.created_at); }]],
      [['new', '새 제보'], ['checking', '확인 중'], ['active', '중개 진행'], ['matched', '매칭 완료'], ['rejected', '보류']]);
  }
  function tabCorrections() {
    simpleList('corrections', '정보 정정·삭제 요청', [['대상', function (r) { return r.factory_id ? '<a class="link" target="_blank" href="/factory/' + E(r.factory_id) + '/">' + E(r.factory_id) + '</a>' : E(r.factory_name); }], ['종류', 'kind'], ['내용', function (r) { return '<div class="small" style="max-width:280px;white-space:pre-wrap">' + E(r.body) + '</div>'; }], ['요청자', function (r) { return E(r.name) + '<div class="xs muted">' + E(r.contact) + '</div>'; }], ['접수', function (r) { return FP.ago(r.created_at); }]],
      [['new', '새 요청'], ['checking', '확인 중'], ['done', '처리 완료'], ['rejected', '반려']]);
  }

  // ---------------------------------------------------------------- posts / reports
  var postQ = '';
  function tabPosts() {
    api('posts?q=' + encodeURIComponent(postQ)).then(function (j) {
      main.innerHTML = '<div class="dl-head"><h1 style="font-size:26px;margin:0">게시물 관리</h1><button class="btn btn-o btn-sm" id="new-notice">공지 쓰기</button></div><div class="filter mt2"><input class="in" id="pq" placeholder="제목·내용·작성자" value="' + E(postQ) + '"></div><div class="mt2">' +
        table([['ID', 'id'], ['게시판', 'board'], ['제목', function (r) { return '<a class="link" target="_blank" href="/community/post/?id=' + r.id + '">' + E(r.title) + '</a>'; }], ['작성자', 'nickname'], ['조회', 'views', 1], ['추천', 'likes', 1], ['신고', function (r) { return r.reports ? '<b style="color:#B91C1C">' + r.reports + '</b>' : '0'; }, 1],
          ['상태', function (r) { return (r.hidden ? '<span class="badge bad">숨김</span>' : '<span class="badge ok">공개</span>') + (r.pinned ? ' <span class="badge orange">고정</span>' : ''); }],
          ['관리', function (r) { return '<button class="btn btn-g btn-sm" data-h="' + r.id + '" data-v="' + (r.hidden ? 0 : 1) + '">' + (r.hidden ? '공개' : '숨김') + '</button> <button class="btn btn-g btn-sm" data-pin="' + r.id + '" data-v="' + (r.pinned ? 0 : 1) + '">' + (r.pinned ? '고정 해제' : '고정') + '</button>'; }]], j.items) + '</div>';
      var t; document.getElementById('pq').oninput = function (e) { clearTimeout(t); t = setTimeout(function () { postQ = e.target.value; tabPosts(); }, 400); };
      FP.$$('[data-h]', main).forEach(function (b) { b.onclick = function () { api('posts/' + b.getAttribute('data-h'), { body: { hidden: +b.getAttribute('data-v') } }).then(tabPosts); }; });
      FP.$$('[data-pin]', main).forEach(function (b) { b.onclick = function () { api('posts/' + b.getAttribute('data-pin'), { body: { pinned: +b.getAttribute('data-v') } }).then(tabPosts); }; });
      document.getElementById('new-notice').onclick = function () {
        var m = modal('<h2>공지 쓰기</h2><form class="form" id="nf"><input class="in" name="title" placeholder="제목" required><textarea class="ta" name="body" required style="min-height:200px"></textarea><button class="btn btn-p">등록</button><p class="xs muted">관리자 권한 회원으로 로그인한 상태에서만 등록됩니다.</p></form>');
        var f = m.querySelector('#nf'); f.onsubmit = function (e) { e.preventDefault(); api('notice', { body: { title: f.title.value, body: f.body.value } }).then(function () { m.classList.remove('on'); toast('공지를 올렸습니다'); tabPosts(); }).catch(function (er) { toast(E(er.message)); }); };
      };
    }).catch(err);
  }
  function tabReports() {
    api('reports').then(function (j) {
      main.innerHTML = '<h1 style="font-size:26px">신고</h1><p class="small muted">신고 3건이 쌓이면 글·댓글은 자동으로 숨겨집니다. 확인 후 게시물 관리에서 다시 공개할 수 있습니다.</p>' + table([['대상', function (r) { return r.target[0] === 'p' ? '<a class="link" target="_blank" href="/community/post/?id=' + r.target.slice(1) + '">게시글 #' + r.target.slice(1) + '</a>' : '댓글 #' + E(r.target.slice(1)); }], ['사유', 'reason'], ['신고자', 'nickname'], ['상태', function (r) { return r.status === 'new' ? '<button class="btn btn-l btn-sm" data-rd="' + r.id + '">처리 완료로</button>' : '<span class="badge ok">처리</span>'; }], ['일시', function (r) { return FP.ago(r.created_at); }]], j.items);
      FP.$$('[data-rd]', main).forEach(function (b) { b.onclick = function () { api('reports/' + b.getAttribute('data-rd'), { body: { status: 'done' } }).then(tabReports); }; });
    }).catch(err);
  }

  // ---------------------------------------------------------------- users
  var userQ = '', userSort = 'id', userPage = 1;
  function tabUsers() {
    api('users?q=' + encodeURIComponent(userQ) + '&sort=' + userSort + '&page=' + userPage).then(function (j) {
      main.innerHTML = '<div class="dl-head"><h1 style="font-size:26px;margin:0">회원 <span class="muted small">' + F(j.total) + '명</span></h1><a class="btn btn-l btn-sm" data-exp="users">CSV</a></div><div class="filter mt2"><input class="in" id="uq" placeholder="닉네임·이메일·회사" value="' + E(userQ) + '"><select class="sel" id="us"><option value="id">최근 가입순</option><option value="points"' + (userSort === 'points' ? ' selected' : '') + '>포인트순</option></select></div><div class="mt2">' +
        table([['ID', 'id'], ['닉네임', function (r) { return '<a class="link" target="_blank" href="/member/?n=' + encodeURIComponent(r.nickname) + '">' + E(r.nickname) + '</a>' + (r.role === 'admin' ? ' <span class="badge orange">관리자</span>' : ''); }], ['가입', function (r) { return ({ email: '이메일', kakao: '카카오', google: '구글' }[r.provider] || r.provider) + '<div class="xs muted">' + E(r.email || '') + '</div>'; }],
          ['등급', function (r) { return E(r.levelName) + ' · ' + F(r.points) + 'P'; }], ['활동', function (r) { return '글 ' + r.posts + ' · 댓글 ' + r.comments + ' · 채택 ' + r.accepted; }], ['상태', function (r) { return { active: '정상', muted: '활동 제한', banned: '정지', withdrawn: '탈퇴' }[r.status] || r.status; }], ['가입일', function (r) { return (r.created_at || '').slice(0, 10); }], ['관리', function (r) { return '<button class="btn btn-g btn-sm" data-u="' + r.id + '">관리</button>'; }]], j.items) + '</div>' +
        '<div class="pager">' + Array.from({ length: Math.min(j.pages, 20) }, function (_, i) { return '<button class="' + (i + 1 === userPage ? 'on' : '') + '" data-pg="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
      var t; document.getElementById('uq').oninput = function (e) { clearTimeout(t); t = setTimeout(function () { userQ = e.target.value; userPage = 1; tabUsers(); }, 400); };
      document.getElementById('us').onchange = function (e) { userSort = e.target.value; tabUsers(); };
      FP.$$('[data-pg]', main).forEach(function (b) { b.onclick = function () { userPage = +b.getAttribute('data-pg'); tabUsers(); }; });
      bindExport();
      FP.$$('[data-u]', main).forEach(function (b) {
        b.onclick = function () {
          var u = j.items.filter(function (x) { return String(x.id) === b.getAttribute('data-u'); })[0];
          var m = modal('<h2>' + E(u.nickname) + '</h2><form class="form" id="uf"><div class="row2"><div class="field"><label>권한</label><select class="sel" name="role"><option value="member">일반 회원</option><option value="admin"' + (u.role === 'admin' ? ' selected' : '') + '>관리자</option></select></div><div class="field"><label>상태</label><select class="sel" name="status">' + [['active', '정상'], ['muted', '활동 제한'], ['banned', '정지']].map(function (s) { return '<option value="' + s[0] + '"' + (u.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div></div>' +
            '<div class="row2"><div class="field"><label>포인트 조정 (+/-)</label><input class="in" name="points" inputmode="numeric" placeholder="예) 100 또는 -50"></div><div class="field"><label>조정 사유</label><input class="in" name="memo" placeholder="예) 우수 답변 감사"></div></div><button class="btn btn-p">저장</button></form>');
          var f = m.querySelector('#uf'); f.onsubmit = function (e) { e.preventDefault(); api('users/' + u.id, { body: { role: f.role.value, status: f.status.value, points: f.points.value, memo: f.memo.value } }).then(function () { m.classList.remove('on'); toast('저장했습니다'); tabUsers(); }).catch(function (er) { toast(E(er.message)); }); };
        };
      });
    }).catch(err);
  }

  // ---------------------------------------------------------------- settings
  function tabSettings() {
    api('settings').then(function (j) {
      var s = {}; j.items.forEach(function (x) { try { s[x.k] = JSON.parse(x.v); } catch (e) { s[x.k] = x.v; } });
      var prices = s.prices || [{ name: 'V-01 서류 검증', price: '' }, { name: 'V-02 현장 검증', price: '' }, { name: 'V-03 인허가 사전 확인', price: '' }, { name: 'V-04 매수 실사', price: '' }];
      main.innerHTML = '<h1 style="font-size:26px">설정</h1><div class="grid g2"><div class="box"><h3>검증 리포트 정찰가 (사이트에 표시)</h3><p class="small muted">비워 두면 "착수 전 안내"로만 표시됩니다.</p><form id="pf" class="form">' + prices.map(function (p, i) { return '<div class="row2"><input class="in" name="n' + i + '" value="' + E(p.name) + '"><input class="in" name="p' + i + '" value="' + E(p.price) + '" placeholder="예) 330,000원~"></div>'; }).join('') + '<button class="btn btn-p">저장</button></form></div>' +
        '<div class="box"><h3>데이터 내보내기</h3><div style="display:flex;gap:8px;flex-wrap:wrap">' + [['requests', '의뢰'], ['listings', '공실 제보'], ['corrections', '정정 요청'], ['users', '회원'], ['daily', '일별 방문']].map(function (x) { return '<a class="btn btn-l btn-sm" data-exp="' + x[0] + '">' + x[1] + ' CSV</a>'; }).join('') + '</div>' +
        '<h3 class="mt3">운영 안내</h3><ul class="small" style="padding-left:18px;margin:0"><li>관리자 회원 지정: 회원 메뉴 → 관리 → 권한 "관리자"</li><li>관리자 키(ADMIN_KEY)는 Cloudflare Pages 설정 → 환경 변수에서 바꿀 수 있습니다.</li><li>간편 로그인 키: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET, KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET</li></ul></div></div>';
      var f = document.getElementById('pf');
      f.onsubmit = function (e) { e.preventDefault(); var out = prices.map(function (_, i) { return { name: f['n' + i].value, price: f['p' + i].value }; }).filter(function (x) { return x.name && x.price; }); api('settings', { body: { prices: out } }).then(function () { toast('저장했습니다'); }); };
      bindExport();
    }).catch(err);
  }

  function bindExport() {
    FP.$$('[data-exp]', main).forEach(function (a) {
      a.onclick = function (e) {
        e.preventDefault();
        fetch('/api/admin/export?type=' + a.getAttribute('data-exp'), { headers: { 'x-admin-key': KEY }, credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('내보내기 실패'); return r.blob(); }).then(function (b) {
          var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'factorypaper-' + a.getAttribute('data-exp') + '.csv'; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
        }).catch(function (er) { toast(E(er.message)); });
      };
    });
  }
  function err(e) { if (e.status === 401) return showLogin(); main.innerHTML = '<div class="msg err">' + E(e.message) + '</div>'; }

  var TABS = { kpi: tabKpi, traffic: tabTraffic, requests: tabRequests, listings: tabListings, corrections: tabCorrections, posts: tabPosts, reports: tabReports, users: tabUsers, settings: tabSettings };
  function go(t) {
    FP.$$('#adm-nav a[data-tab]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === t); });
    history.replaceState(null, '', '#' + t);
    (TABS[t] || tabKpi)();
  }
  function showLogin() {
    main.innerHTML = '<div class="box" style="max-width:420px;margin:60px auto"><h2>관리자</h2><p class="small muted">관리자 권한 회원으로 로그인했거나, 관리자 키(ADMIN_KEY)를 입력하세요.</p><form id="kf" class="form"><input class="in" type="password" id="ak" placeholder="관리자 키" autocomplete="off"><button class="btn btn-p">들어가기</button><a class="link small" href="/login/?next=/admin/">회원 계정으로 로그인</a><div class="msg err hide" data-err></div></form></div>';
    var f = document.getElementById('kf');
    f.onsubmit = function (e) { e.preventDefault(); KEY = document.getElementById('ak').value.trim(); try { sessionStorage.setItem('fp_ak', KEY); } catch (x) {} start(); };
  }
  function start() {
    api('whoami').then(function () { go((location.hash || '#kpi').slice(1)); }).catch(function (e) {
      if (e.status === 401) { if (KEY) { var er = document.querySelector('[data-err]'); KEY = ''; try { sessionStorage.removeItem('fp_ak'); } catch (x) {} showLogin(); er = document.querySelector('[data-err]'); if (er) { er.textContent = '관리자 키가 맞지 않습니다.'; er.classList.remove('hide'); } } else showLogin(); }
      else main.innerHTML = '<div class="msg err">' + E(e.message) + '</div>';
    });
  }
  window.ADM = { logout: function () { try { sessionStorage.removeItem('fp_ak'); } catch (e) {} KEY = ''; showLogin(); } };
  document.addEventListener('DOMContentLoaded', function () {
    main = document.getElementById('adm-main');
    FP.$$('#adm-nav a[data-tab]').forEach(function (a) { a.onclick = function () { go(a.getAttribute('data-tab')); }; });
    start();
  });
})();
