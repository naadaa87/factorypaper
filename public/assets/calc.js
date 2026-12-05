/* 업종 조건 계산기 — 설비 목록으로 전력·층고·하중·반입구·차량·인허가 확인 사항을 가늠 */
(function () {
  'use strict';
  var FP = window.FP;
  var IND = {
    food: { n: '식품 제조', eq: [['오븐', 15, 0.6, 1.9, 1.2], ['반죽기', 5.5, 0.4, 1.4, 0.9], ['냉동 저장고', 4, 1.2, 2.3, 2]], wet: 1, cold: 1, notes: ['식품제조·가공업 영업 등록(또는 신고) 시설 기준 확인', '물청소 가능한 바닥과 배수로, 그리스트랩 설치 공간', '원료 → 가공 → 포장 → 출고 동선 분리와 위생 전실'] },
    cosmetics: { n: '화장품 제조', eq: [['유화기', 11, 0.8, 2.4, 1.2], ['충전기', 3, 0.5, 1.8, 2], ['정제수 장치', 2.2, 0.3, 1.8, 0.8]], wet: 1, notes: ['화장품제조업 등록: 작업소·보관소·시험 시설 구성', '원료·자재·완제품 보관 구역 분리', '정제수와 세척을 위한 급배수'] },
    metal: { n: '금속·기계 가공', eq: [['CNC 선반', 15, 4, 2.2, 2.2], ['머시닝센터', 22, 6, 2.8, 2.6], ['공기압축기', 11, 0.4, 1.4, 1]], air: 1, noise: 1, notes: ['절삭유 보관과 폐유 처리 동선', '무거운 설비는 바닥 균열·수평 확인, 필요 시 기초 보강', '호이스트가 있으면 설치·교체가 쉬움'] },
    plastic: { n: '플라스틱 사출', eq: [['사출기 150t', 30, 7, 2.3, 1.6], ['금형 온도조절기', 9, 0.2, 1, 0.6], ['냉각탑', 5.5, 0.6, 2.5, 1.2]], noise: 1, notes: ['금형 교체용 호이스트(금형 무게 기준)', '냉각수 배관과 냉각탑 설치 위치', '원료 건조기·분쇄기의 분진과 소음'] },
    print: { n: '인쇄', eq: [['오프셋 인쇄기', 37, 12, 2, 2.5], ['재단기', 4, 2, 1.6, 2], ['접지기', 3, 0.8, 1.5, 1.2]], dust: 1, notes: ['잉크·세척제 사용 시 대기배출시설 해당 여부', '종이 보관을 위한 습도 관리', '롤·팔레트 반입 동선'] },
    sewing: { n: '봉제·의류', eq: [['본봉 재봉기 10대', 4, 0.6, 1.2, 1.2], ['재단기', 2.2, 0.3, 1.4, 1.5], ['스팀 다리미', 6, 0.1, 1.2, 0.6]], notes: ['원단 보관 공간과 습도', '작업 인원이 많으면 냉난방 용량과 환기', '조용한 업종이라 지식산업센터·제조업소도 가능'] },
    wood: { n: '목공·가구', eq: [['테이블쏘', 5.5, 0.4, 1.2, 1.5], ['집진기', 7.5, 0.3, 2.5, 1], ['도장 부스', 7.5, 1, 2.8, 3]], dust: 1, noise: 1, notes: ['집진·도장은 대기배출시설 신고 대상인지 확인', '목재 분진의 화재 위험과 소화 설비', '장척 자재 반입 동선'] },
    electronics: { n: '전자 조립', eq: [['SMT 라인', 25, 3, 1.7, 1.5], ['리플로우', 20, 1.5, 1.6, 1.2], ['검사 장비', 3, 0.3, 1.6, 1]], notes: ['정전기 방지 바닥과 항온항습', '납땜 흄 배기', '설비가 가벼워 지식산업센터에도 잘 맞음'] },
    etc: { n: '기타', eq: [['주요 설비', 10, 1, 2, 1.5]], notes: [] },
  };
  var TRUCK = { 1: ['1톤 이하', 2.4, 3.0, '골목 진입 가능, 회차 공간 소형'], 5: ['2.5~5톤', 3.2, 3.5, '도로 폭 6m 이상, 마당 회차 공간'], 11: ['11톤', 4.0, 4.0, '도로 폭 8m 이상, 회차 마당 15m 이상'], 25: ['25톤·트레일러', 4.5, 4.5, '도로 폭 10m 이상, 회차 20m 이상, 도크 권장'] };

  function row(eq) {
    eq = eq || ['', '', '', '', ''];
    var d = document.createElement('div'); d.className = 'row3'; d.style.cssText = 'grid-template-columns:1.6fr 1fr 1fr 1fr 1fr auto;gap:6px;margin-bottom:6px';
    d.innerHTML = '<input class="in" placeholder="설비명" value="' + FP.esc(eq[0]) + '" data-k="n"><input class="in" placeholder="kW" inputmode="decimal" value="' + (eq[1] || '') + '" data-k="kw"><input class="in" placeholder="무게 t" inputmode="decimal" value="' + (eq[2] || '') + '" data-k="t"><input class="in" placeholder="높이 m" inputmode="decimal" value="' + (eq[3] || '') + '" data-k="h"><input class="in" placeholder="폭 m" inputmode="decimal" value="' + (eq[4] || '') + '" data-k="w"><button type="button" class="btn btn-g btn-sm" aria-label="삭제">✕</button>';
    d.querySelector('button').onclick = function () { d.remove(); };
    return d;
  }
  function band(kw) { return kw < 50 ? '50kW 미만' : kw < 100 ? '50~100kW' : kw < 300 ? '100~300kW' : '300kW 이상'; }
  function hband(h) { return h <= 4 ? '4m 이하도 가능' : h <= 5 ? '5m 이상' : h <= 7 ? '7m 이상' : '9m 이상'; }

  document.addEventListener('DOMContentLoaded', function () {
    var f = document.getElementById('calc'); if (!f) return;
    var sel = document.getElementById('c-ind'), box = document.getElementById('c-eq'), out = document.getElementById('calc-out');
    sel.innerHTML = Object.keys(IND).map(function (k) { return '<option value="' + k + '">' + IND[k].n + '</option>'; }).join('');
    function load() {
      var p = IND[sel.value]; box.innerHTML = ''; p.eq.forEach(function (e) { box.appendChild(row(e)); });
      ['wet', 'cold', 'dust', 'noise', 'air'].forEach(function (k) { f[k].checked = !!p[k]; });
    }
    sel.onchange = load; load();
    document.getElementById('c-add').onclick = function () { box.appendChild(row()); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var eqs = FP.$$('.row3', box).map(function (r) { var o = {}; FP.$$('input', r).forEach(function (i) { o[i.getAttribute('data-k')] = i.getAttribute('data-k') === 'n' ? i.value : parseFloat(i.value) || 0; }); return o; }).filter(function (o) { return o.kw || o.t || o.h; });
      var p = IND[sel.value], workers = parseFloat(f.workers.value) || 0, stack = parseFloat(f.stack.value) || 0, truck = TRUCK[f.truck.value];
      var sum = eqs.reduce(function (a, o) { return a + o.kw; }, 0);
      var sim = eqs.length > 3 ? 0.7 : 0.85;
      var base = workers * 1.0 + (f.air.checked && !eqs.some(function (o) { return /압축|컴프/.test(o.n); }) ? 7.5 : 0) + (f.cold.checked ? 8 : 0) + 5;
      var kwLo = Math.round((sum * sim + base) / 5) * 5, kwHi = Math.round((sum * 1.0 + base) * 1.2 / 5) * 5;
      var maxH = eqs.reduce(function (a, o) { return Math.max(a, o.h); }, 0), maxT = eqs.reduce(function (a, o) { return Math.max(a, o.t); }, 0), maxW = eqs.reduce(function (a, o) { return Math.max(a, o.w); }, 0);
      var hoist = maxT >= 1 ? Math.ceil(maxT * 1.25 * 2) / 2 : 0;
      var needH = Math.max(maxH + 1.0, stack + 1.0, 3.5) + (hoist ? 1.5 : 0);
      var door = Math.max(maxW + 0.5, truck[2]);
      var doorH = Math.max(maxH + 0.4, truck[1]);
      var load = maxT >= 5 ? '2~3 t/㎡ 이상, 설비 자리 기초 보강 검토' : maxT >= 1 ? '1 t/㎡ 이상 확인' : '일반 공장 바닥이면 대개 충분';
      var permits = (p.notes || []).slice();
      if (f.wet.checked) permits.push('배수로·폐수 처리 방식 확인 (하수처리구역 여부, 폐수배출시설 해당 여부)');
      if (f.dust.checked) permits.push('대기배출시설 설치 신고·허가 대상인지 관할 지자체 환경 부서에 확인');
      if (f.noise.checked) permits.push('소음·진동 배출시설 해당 여부와 주변 주거지 거리 확인');
      if (f.night.checked) permits.push('야간 작업 가능 여부(민원, 관리 규약) 확인');
      var place = (f.dust.checked || f.noise.checked || maxT >= 5) ? '일반공업지역·산업단지 같은 공업 입지를 먼저 보세요. 준공업지역은 주거지와 가까우면 민원 위험이 있습니다.' :
        (maxT < 2 && maxH < 2.5 ? '설비가 가벼워 지식산업센터 제조 호실이나 제조업소(근린생활시설)도 후보가 될 수 있습니다.' : '개별입지 소형 공장과 산업단지 임대 공장을 함께 비교해 보세요.');
      var res = [
        ['필요 전력', kwLo + '~' + kwHi + ' kW', '설비 ' + sum.toFixed(1) + 'kW × 동시 가동률 ' + sim + ' + 조명·냉난방' + (f.air.checked ? '·압축공기' : '') + (f.cold.checked ? '·냉장' : '') + ' 기본 부하. 삼상 전원 필요 여부를 함께 확인하세요.'],
        ['유효 층고', needH.toFixed(1) + ' m 이상', '가장 높은 설비 ' + maxH + 'm + 작업 여유' + (hoist ? ' + 호이스트 훅 높이' : '') + ', 적재 높이 ' + stack + 'm 기준.'],
        ['호이스트', hoist ? hoist + ' t 이상 권장' : '필수 아님', hoist ? '가장 무거운 설비 ' + maxT + 't 기준 여유 25%. 설치 시 건물 구조 확인 필요.' : '1t 이상 설비가 없으면 지게차·팔레트 트럭으로 대체 가능.'],
        ['바닥하중', load, '가장 무거운 설비 ' + maxT + 't 기준의 검토 출발점입니다. 정확한 값은 구조 도면으로 확인하세요.'],
        ['반입구', '폭 ' + door.toFixed(1) + 'm × 높이 ' + doorH.toFixed(1) + 'm 이상', '설비 폭·높이와 ' + truck[0] + ' 차량 기준. 셔터 실제 개구부를 실측하세요.'],
        ['진입 차량', truck[0], truck[3]],
      ];
      out.innerHTML = '<div class="box"><h2 style="font-size:22px">' + FP.esc(p.n) + ' 공장 조건 (추정)</h2><div class="tbl-wrap"><table class="tbl"><tbody>' + res.map(function (r) { return '<tr><th style="width:120px">' + r[0] + '</th><td><b style="font-size:17px;color:#123B6D">' + FP.esc(r[1]) + '</b><div class="small muted">' + FP.esc(r[2]) + '</div></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<h3 class="mt3">입지 방향</h3><p>' + FP.esc(place) + '</p>' +
        (permits.length ? '<h3>계약 전 확인할 것</h3><ul>' + permits.map(function (x) { return '<li>' + FP.esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="small muted">추정값입니다. 설비 사양과 건물 상태에 따라 달라지니 계약 전 전문가 확인이나 <a class="link" href="/verify/">현장 검증</a>을 권합니다.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-o" href="/find/" id="go-find">이 조건으로 공장 찾기 의뢰</a><button class="btn btn-l" type="button" onclick="print()">인쇄</button></div></div>';
      var memo = '[계산기] ' + p.n + ' / 설비: ' + eqs.map(function (o) { return o.n + '(' + o.kw + 'kW,' + o.t + 't)'; }).join(', ') + ' / 전력 ' + kwLo + '~' + kwHi + 'kW, 층고 ' + needH.toFixed(1) + 'm, 반입구 ' + door.toFixed(1) + 'm, 호이스트 ' + (hoist || '불필요') + ', 차량 ' + truck[0];
      try { sessionStorage.setItem('fp_calc', JSON.stringify({ power: band(kwHi), height: hband(needH), memo: memo })); } catch (e2) {}
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      FP.api('/api/calc', { body: { ind: p.n, vid: FP.vid, sid: FP.sid } }).catch(function () {});
    });
  });
})();
