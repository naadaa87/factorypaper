/* 로그인·가입·마이페이지 */
(function () {
  'use strict';
  var FP = window.FP;
  var ERR = { google_off: '구글 로그인은 준비 중입니다. 이메일이나 카카오로 이용해 주세요.', kakao_off: '카카오 로그인은 준비 중입니다. 이메일이나 구글로 이용해 주세요.', oauth: '간편 로그인 중 문제가 생겼어요. 다시 시도해 주세요.', state: '로그인 시간이 지났어요. 다시 시도해 주세요.', banned: '이용이 정지된 계정입니다.' };
  var MT = { seeker: '공장을 찾는 기업·창업자', owner: '공장주·건물주', agent: '공인중개사', expert: '전문가', etc: '기타' };
  var ST = { received: '접수', checking: '조건 확인 중', searching: '후보 탐색 중', proposed: '후보 제안', visiting: '답사·검증 진행', reported: '리포트 전달', contracted: '계약 완료', waiting: '대기 의뢰', closed: '종료' };
  var ACT = { signup: '회원가입', profile: '프로필 완성', attend: '출석', attend_week: '7일 연속 출석', attend_month: '30일 연속 출석', post: '게시글', comment: '댓글', like_received: '추천 받음', accepted: '답변 채택됨', accept_give: '답변 채택', request: '공장 찾기 의뢰', listing: '공실 등록', correction: '정정 제보', calc: '계산기', quiz: '퀴즈 정답', admin: '운영자 조정' };
  var next = function () { var n = FP.qs('next'); return n && /^\/(?!\/)/.test(n) ? n : '/mypage/'; };

  function social() {
    FP.$$('[data-social]').forEach(function (a) { a.href = '/api/auth/' + a.getAttribute('data-social') + '/start?next=' + encodeURIComponent(next()); });
    fetch('/api/auth/providers').then(function (r) { return r.json(); }).then(function (j) {
      FP.$$('[data-social]').forEach(function (a) { var k = a.getAttribute('data-social'); if (j && j[k] === false) { a.classList.add('hide'); } });
    }).catch(function () {});
    var e = FP.qs('err'); if (e && ERR[e]) { var f = FP.$('[data-err]'); if (f) { f.textContent = ERR[e]; f.classList.remove('hide'); } }
  }

  function login() {
    var f = document.getElementById('login-form'); if (!f) return;
    social();
    f.onsubmit = function (e) {
      e.preventDefault(); var err = FP.$('[data-err]', f); err.classList.add('hide');
      FP.api('/api/auth/login', { body: { email: f.email.value, password: f.password.value } }).then(function () { try { sessionStorage.removeItem('fp_me'); } catch (x) {} location.href = next(); })
        .catch(function (er) { err.textContent = er.message; err.classList.remove('hide'); });
    };
  }
  function signup() {
    var f = document.getElementById('signup-form'); if (!f) return;
    social();
    f.onsubmit = function (e) {
      e.preventDefault(); var err = FP.$('[data-err]', f); err.classList.add('hide');
      var mt = FP.$('input[name=member_type]:checked', f);
      FP.api('/api/auth/signup', { body: { email: f.email.value, password: f.password.value, nickname: f.nickname.value, member_type: mt ? mt.value : '', agree_terms: f.agree_terms.checked, marketing: f.marketing.checked, website: '' } })
        .then(function () { setTimeout(function () { location.href = '/mypage/?welcome=1'; }, 1800); })
        .catch(function (er) { err.textContent = er.message; err.classList.remove('hide'); });
    };
  }

  function mypage() {
    var box = document.getElementById('mypage'); if (!box) return;
    FP.api('/api/auth/detail').then(function (j) {
      var u = j.user, has = {};
      j.myBadges.forEach(function (b) { has[b.badge] = b.created_at; });
      var unread = j.notices.filter(function (n) { return !n.read; }).length;
      box.innerHTML = (FP.qs('welcome') ? '<div class="answer"><b>환영합니다!</b><p>가입 축하 포인트와 배지를 받았어요. 아래에서 닉네임과 프로필을 채우면 <b>+30P</b>와 🪪 명찰 착용 배지를 더 받습니다.</p></div>' : '') +
        '<div class="grid g3"><div class="box" style="grid-column:span 2"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="ic" style="width:64px;height:64px;border-radius:18px;background:' + u.levelColor + ';display:grid;place-items:center;color:#fff;font-size:24px;font-weight:800">' + FP.esc(u.nickname.slice(0, 1)) + '</div>' +
        '<div style="flex:1;min-width:200px"><div class="small muted">' + (MT[u.member_type] || '회원 유형 미설정') + (u.provider !== 'email' ? ' · ' + (u.provider === 'kakao' ? '카카오' : '구글') + ' 계정' : '') + '</div><h2 style="margin:2px 0">' + FP.esc(u.nickname) + ' <span class="lv" style="--c:' + u.levelColor + ';font-size:13px">Lv' + u.level + ' ' + FP.esc(u.levelName) + '</span></h2>' +
        '<div class="small"><b style="color:#D9570D;font-size:18px">' + FP.fmt(u.points) + 'P</b> · 전체 ' + FP.fmt(u.rank) + '위' + (u.next ? ' · <b>' + FP.esc(u.next.name) + '</b>까지 ' + FP.fmt(u.next.need) + 'P' : ' · 최고 등급') + '</div><div class="progress mt1"><i style="width:' + u.progress + '%"></i></div></div>' +
        '<div><button class="btn btn-o" id="attend"' + (u.attendedToday ? ' disabled' : '') + '>' + (u.attendedToday ? '✔ 오늘 출석 완료' : '📅 출석 체크 +5P') + '</button><div class="xs muted center mt1">연속 ' + (u.streak || 0) + '일</div></div></div></div>' +
        '<div class="box"><h3>활동</h3><div class="grid g3" style="gap:8px;text-align:center"><div><b style="font-size:22px">' + u.posts + '</b><div class="xs muted">글</div></div><div><b style="font-size:22px">' + u.comments + '</b><div class="xs muted">댓글</div></div><div><b style="font-size:22px">' + u.accepted + '</b><div class="xs muted">채택</div></div></div>' +
        '<div class="mt2" style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn btn-l btn-sm" href="/community/write/">글쓰기</a><a class="btn btn-l btn-sm" href="/quiz/">오늘의 퀴즈</a><a class="btn btn-l btn-sm" href="/ranking/">랭킹</a></div></div></div>' +
        '<div class="box mt3" id="badges"><h3>배지 ' + j.myBadges.length + ' / ' + j.allBadges.length + '</h3><div class="badge-grid">' + j.allBadges.map(function (b) { var on = has[b.key]; return '<div class="bdg' + (on ? '' : ' off') + '" title="' + FP.esc(b.desc) + '"><div class="e">' + b.icon + '</div><b>' + FP.esc(b.name) + '</b><span>' + (on ? on.slice(0, 10) + ' 획득' : FP.esc(b.desc)) + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="grid g2 mt3"><div class="box" id="requests"><h3>내 의뢰</h3>' + (j.requests.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>접수번호</th><th>종류</th><th>상태</th><th>접수일</th></tr></thead><tbody>' + j.requests.map(function (r) { return '<tr><td><a class="link" href="/track/?code=' + r.code + '">' + r.code + '</a>' + (r.customer_message ? '<div class="xs muted">💬 ' + FP.esc(r.customer_message.slice(0, 50)) + '</div>' : '') + '</td><td>' + ({ find: '공장 찾기', verify: '검증', foreign: '외국어' }[r.kind] || r.kind) + '</td><td><span class="badge orange">' + (ST[r.status] || r.status) + '</span></td><td class="small">' + r.created_at.slice(0, 10) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="small muted">아직 의뢰가 없어요.</p><a class="btn btn-o btn-sm" href="/find/">공장 찾기 의뢰</a>') + '</div>' +
        '<div class="box" id="notices"><div class="dl-head" style="margin:0"><h3 style="margin:0">알림 ' + (unread ? '<span class="badge orange">' + unread + '</span>' : '') + '</h3>' + (unread ? '<button class="btn btn-g btn-sm" id="read-all">모두 읽음</button>' : '') + '</div><div style="max-height:320px;overflow:auto">' + (j.notices.length ? j.notices.map(function (n) { return '<div class="cmt" style="' + (n.read ? 'opacity:.6' : '') + '"><div class="small">' + (n.link ? '<a href="' + FP.esc(n.link) + '">' + FP.esc(n.body) + '</a>' : FP.esc(n.body)) + '</div><div class="xs muted">' + FP.ago(n.created_at) + '</div></div>'; }).join('') : '<p class="small muted">알림이 없어요.</p>') + '</div></div></div>' +
        '<div class="grid g2 mt3"><div class="box"><h3>포인트 기록</h3><div class="tbl-wrap"><table class="tbl"><tbody>' + (j.log.length ? j.log.map(function (l) { return '<tr><td>' + (ACT[l.action] || l.action) + (l.memo ? ' <span class="xs muted">' + FP.esc(l.memo) + '</span>' : '') + '</td><td class="r"><b style="color:' + (l.pt > 0 ? '#15803D' : '#B91C1C') + '">' + (l.pt > 0 ? '+' : '') + l.pt + 'P</b></td><td class="r xs muted">' + l.created_at.slice(0, 10) + '</td></tr>'; }).join('') : '<tr><td class="muted">기록이 없어요.</td></tr>') + '</tbody></table></div></div>' +
        '<div class="box"><h3>내 글</h3>' + (j.posts.length ? '<ul style="padding-left:18px;margin:0">' + j.posts.map(function (p) { return '<li style="margin:6px 0"><a class="link" href="/community/post/?id=' + p.id + '">' + FP.esc(p.title) + '</a> <span class="xs muted">👍' + p.likes + ' 💬' + p.comments + '</span></li>'; }).join('') + '</ul>' : '<p class="small muted">아직 쓴 글이 없어요.</p>') + '</div></div>' +
        '<div class="box mt3"><h3>프로필 수정</h3><form id="pf" class="form"><div class="row2"><div class="field"><label>닉네임</label><input class="in" name="nickname" value="' + FP.esc(u.nickname) + '" maxlength="16" required></div><div class="field"><label>회원 유형</label><select class="sel" name="member_type">' + Object.keys(MT).map(function (k) { return '<option value="' + k + '"' + (u.member_type === k ? ' selected' : '') + '>' + MT[k] + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="row3"><div class="field"><label>회사명 (선택)</label><input class="in" name="company" value="' + FP.esc(u.company || '') + '" maxlength="60"></div><div class="field"><label>주 활동 지역</label><input class="in" name="region" value="' + FP.esc(u.region || '') + '" maxlength="40" placeholder="예) 경기 화성"></div><div class="field"><label>업종</label><input class="in" name="industry" value="' + FP.esc(u.industry || '') + '" maxlength="60" placeholder="예) 금형"></div></div>' +
        '<div class="field"><label>한 줄 소개</label><input class="in" name="bio" value="' + FP.esc(u.bio || '') + '" maxlength="300"></div><label class="agree"><input type="checkbox" name="marketing"' + (u.marketing ? ' checked' : '') + '><span>새 매물·지원사업 소식 받기</span></label>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-p">저장</button><button type="button" class="btn btn-l" onclick="FP.logout()">로그아웃</button><button type="button" class="btn btn-g" id="wd">회원 탈퇴</button></div><div class="msg hide" data-msg></div></form></div>';
      var a = document.getElementById('attend'); if (a) a.onclick = function () { a.disabled = true; FP.api('/api/auth/attend', { body: {} }).then(function () { setTimeout(mypage, 2400); }).catch(function (e) { FP.toast(FP.esc(e.message)); }); };
      var ra = document.getElementById('read-all'); if (ra) ra.onclick = function () { FP.api('/api/auth/notices/read', { body: {} }).then(mypage); };
      var pf = document.getElementById('pf');
      pf.onsubmit = function (e) {
        e.preventDefault(); var m = FP.$('[data-msg]', pf);
        FP.api('/api/auth/profile', { body: { nickname: pf.nickname.value, member_type: pf.member_type.value, company: pf.company.value, region: pf.region.value, industry: pf.industry.value, bio: pf.bio.value, marketing: pf.marketing.checked } })
          .then(function () { m.className = 'msg ok'; m.textContent = '저장했어요.'; try { sessionStorage.removeItem('fp_me'); } catch (x) {} setTimeout(mypage, 2000); })
          .catch(function (er) { m.className = 'msg err'; m.textContent = er.message; });
      };
      document.getElementById('wd').onclick = function () {
        var c = prompt("탈퇴하면 포인트·배지·알림이 지워지고 되돌릴 수 없습니다. 계속하려면 '탈퇴'라고 입력하세요.");
        if (c) FP.api('/api/auth/withdraw', { body: { confirm: c } }).then(function () { try { sessionStorage.clear(); } catch (x) {} location.href = '/'; }).catch(function (er) { FP.toast(FP.esc(er.message)); });
      };
      if (location.hash) { var t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    }).catch(function (e) {
      if (e.status === 401) location.href = '/login/?next=/mypage/';
      else box.innerHTML = '<p class="msg err">' + FP.esc(e.message) + '</p>';
    });
  }
  document.addEventListener('DOMContentLoaded', function () { login(); signup(); mypage(); });
})();
