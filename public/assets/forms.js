/* 의뢰·검증 마법사, 일반 폼, 진행 조회 */
(function () {
  'use strict';
  var FP = window.FP;

  function collect(form) {
    var o = {};
    FP.$$('input,select,textarea', form).forEach(function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') {
        var group = FP.$$('input[type=checkbox][name="' + el.name + '"]', form);
        if (group.length > 1) { if (!o[el.name]) o[el.name] = []; if (el.checked) o[el.name].push(el.value); }
        else o[el.name] = el.checked ? (el.value || '1') : '';
      } else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = ''; }
      else o[el.name] = el.value.trim();
    });
    o.website = '';
    o.src = location.pathname + (document.referrer ? ' ← ' + document.referrer.slice(0, 120) : '');
    try { var u = new URLSearchParams(location.search); if (u.get('utm_source')) o.src += ' utm:' + u.get('utm_source'); } catch (e) {}
    return o;
  }
  function hp(form) { // 봇 함정 필드
    var i = document.createElement('input'); i.type = 'text'; i.name = 'website'; i.tabIndex = -1; i.autocomplete = 'off';
    i.style.cssText = 'position:absolute;left:-5000px;width:1px;height:1px;opacity:0'; i.setAttribute('aria-hidden', 'true'); form.appendChild(i);
  }

  // ---------------------------------------------------------------- wizard
  function wizard(form) {
    hp(form);
    var steps = FP.$$('.wz-step', form), tops = FP.$$('.wz-top span', form), cur = 0;
    var prev = FP.$('[data-prev]', form), next = FP.$('[data-next]', form), sub = FP.$('[data-submit]', form), err = FP.$('[data-err]', form);
    var kind = form.getAttribute('data-kind');
    FP.ev('form', kind + ':view');
    var started = false;
    form.addEventListener('input', function () { if (!started) { started = true; FP.ev('form', kind + ':start'); } }, { once: false });
    function showErr(m) { err.textContent = m; err.classList.toggle('hide', !m); }
    function validate(i) {
      var st = steps[i], bad = null;
      FP.$$('[required]', st).forEach(function (el) { if (!bad && ((el.type === 'checkbox' && !el.checked) || (el.type !== 'checkbox' && !el.value.trim()))) bad = el; });
      // 필수 라디오/체크 그룹
      FP.$$('.field', st).forEach(function (f) {
        if (bad) return;
        var req = f.querySelector('.req'); var inputs = f.querySelectorAll('input[type=radio],input[type=checkbox]');
        if (req && inputs.length && !Array.prototype.some.call(inputs, function (x) { return x.checked; })) bad = inputs[0];
      });
      if (bad) { showErr('표시(*)된 항목을 채워 주세요.'); try { bad.focus({ preventScroll: false }); } catch (e) {} return false; }
      var ph = FP.$('input[name=phone]', st);
      if (ph && ph.required && ph.value.replace(/\D/g, '').length < 9) { showErr('연락처를 확인해 주세요.'); ph.focus(); return false; }
      showErr(''); return true;
    }
    function go(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
      tops.forEach(function (t, k) { t.className = k === cur ? 'on' : (k < cur ? 'done' : ''); });
      prev.disabled = cur === 0;
      next.classList.toggle('hide', cur === steps.length - 1);
      sub.classList.toggle('hide', cur !== steps.length - 1);
      FP.ev('form', kind + ':step' + (cur + 1));
      var top = form.getBoundingClientRect().top + scrollY - 90; if (scrollY > top) scrollTo({ top: top, behavior: 'smooth' });
    }
    prev.onclick = function () { go(cur - 1); };
    next.onclick = function () { if (validate(cur)) go(cur + 1); };
    // 계산기에서 넘어온 조건 채우기
    try {
      var pre = JSON.parse(sessionStorage.getItem('fp_calc') || 'null');
      if (pre && kind === 'find') {
        ['power', 'height'].forEach(function (k) { var s = form.querySelector('[name=' + k + ']'); if (s && pre[k]) s.value = pre[k]; });
        if (pre.memo) { var m = form.querySelector('[name=memo]'); if (m && !m.value) m.value = pre.memo; }
      }
    } catch (e) {}
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(cur)) return;
      sub.disabled = true; sub.textContent = '보내는 중…';
      var body = collect(form); body.kind = kind;
      FP.ev('form', kind + ':submit');
      FP.api('/api/requests', { body: body }).then(function (j) {
        FP.$('.wz-body', form).classList.add('hide'); FP.$('.wz-top', form).classList.add('hide'); FP.$('.wz-foot', form).classList.add('hide');
        var d = FP.$('[data-done]', form); d.classList.remove('hide'); FP.$('[data-code]', d).textContent = j.code;
        FP.onMe(function (me) { if (!me) FP.$('[data-done-extra]', d).innerHTML = '<p class="small">회원가입하면 의뢰 진행 상황을 마이페이지에서 보고, <b style="color:#D9570D">100P</b>를 받을 수 있어요. <a class="link" href="/signup/">회원가입</a></p>'; });
        try { sessionStorage.removeItem('fp_calc'); } catch (e2) {}
        FP.ev('form', kind + ':done');
        scrollTo({ top: form.getBoundingClientRect().top + scrollY - 100, behavior: 'smooth' });
      }).catch(function (er) { showErr(er.message); sub.disabled = false; sub.textContent = '다시 보내기'; });
    });
  }

  // ---------------------------------------------------------------- simple forms
  function simple(form) {
    hp(form);
    var msg = FP.$('[data-msg]', form);
    var kind = form.getAttribute('data-kind');
    if (kind) FP.ev('form', kind + ':view');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = FP.$('button[type=submit]', form); btn.disabled = true;
      var body = collect(form); if (kind) body.kind = kind;
      if (body.needs && body.needs.join) body.needs = body.needs.join(', ');
      FP.api(form.getAttribute('data-api'), { body: body }).then(function (j) {
        msg.className = 'msg ok';
        msg.textContent = (form.getAttribute('data-ok') ? form.getAttribute('data-ok') + ' ' + (j.code || '') : (j.message || '접수됐습니다. 확인 후 연락드립니다.'));
        form.reset(); if (kind) FP.ev('form', kind + ':done');
      }).catch(function (er) { msg.className = 'msg err'; msg.textContent = er.message; }).finally(function () { btn.disabled = false; });
    });
  }

  // ---------------------------------------------------------------- track
  function track(form) {
    var out = document.getElementById('track-result'), err = FP.$('[data-err]', form);
    var c = FP.qs('code'); if (c) form.code.value = c;
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.classList.add('hide');
      FP.api('/api/requests/track', { body: { code: form.code.value.trim(), last4: form.last4.value.trim() } }).then(function (j) {
        var r = j.request, keys = Object.keys(j.steps), at = keys.indexOf(r.status);
        var flow = keys.filter(function (k) { return k !== 'waiting' && k !== 'closed'; });
        out.innerHTML = '<div class="box"><div class="dl-head"><h2 style="margin:0">' + FP.esc(r.code) + '</h2><span class="badge orange">' + FP.esc(r.statusName) + '</span></div>' +
          '<p class="small muted">' + ({ find: '공장 찾기 의뢰', verify: '계약 전 검증', foreign: '외국어 문의' }[r.kind] || '') + ' · 접수 ' + FP.esc((r.created_at || '').slice(0, 10)) + (r.updated_at ? ' · 최근 변경 ' + FP.esc(r.updated_at.slice(0, 10)) : '') + '</p>' +
          '<div class="wz-top" style="padding:0;border:0;margin:16px 0">' + flow.map(function (k, i) { var ix = flow.indexOf(r.status); return '<span class="' + (i === ix ? 'on' : (i < ix ? 'done' : '')) + '">' + FP.esc(j.steps[k]) + '</span>'; }).join('') + '</div>' +
          (r.customer_message ? '<div class="answer"><b>담당자 메시지</b><p>' + FP.esc(r.customer_message) + '</p></div>' : '<p class="small muted">담당자 메시지가 생기면 이곳에 표시됩니다.</p>') + '</div>';
      }).catch(function (er) { err.textContent = er.message; err.classList.remove('hide'); out.innerHTML = ''; });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    FP.$$('form.wizard').forEach(wizard);
    FP.$$('form[data-api]:not(.wizard)').forEach(simple);
    var t = document.getElementById('track-form'); if (t) track(t);
    var ct = document.getElementById('corr-target'); if (ct && FP.qs('f')) ct.value = location.origin + FP.qs('f');
    // 운영자가 입력한 요금 안내
    var pn = document.getElementById('price-note'), pt = document.getElementById('price-table');
    if (pn || pt) fetch('/api/public').then(function (r) { return r.json(); }).then(function (j) {
      var p = j && j.prices; if (!p || !p.length) return;
      var rows = p.map(function (x) { return '<tr><td>' + FP.esc(x.name) + '</td><td class="r"><b>' + FP.esc(x.price) + '</b></td></tr>'; }).join('');
      var html = '<table class="tbl"><tbody>' + rows + '</tbody></table>';
      if (pt) pt.innerHTML = '<h3 class="mt2">검증 리포트 정찰가</h3>' + html;
      if (pn) pn.innerHTML = html + '<span class="xs muted">부가세 별도 · 거리와 범위에 따라 착수 전 확정</span>';
    }).catch(function () {});
  });
})();
