/* 랭킹, 오늘의 퀴즈, 회원 프로필 */
(function () {
  'use strict';
  var FP = window.FP;
  var MT = { seeker: '공장 찾는 중', owner: '공장주', agent: '중개사', expert: '전문가', etc: '' };
  function lvTag(x) { return '<span class="lv" style="--c:' + x.levelColor + '">Lv' + x.level + ' ' + FP.esc(x.levelName) + '</span>'; }

  function ranking() {
    var list = document.getElementById('rank-list'); if (!list) return;
    var pod = document.getElementById('podium'), my = document.getElementById('my-rank');
    var unit = { week: 'P', month: 'P', all: 'P', answer: '회' };
    function load(p) {
      FP.$$('#rank-tabs a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-p') === p); });
      list.innerHTML = '<p class="muted small" style="padding:16px">불러오는 중…</p>';
      FP.api('/api/rank?p=' + p).then(function (j) {
        var it = j.items, medal = ['🥇', '🥈', '🥉'];
        pod.innerHTML = it.slice(0, 3).map(function (x, i) { return '<a class="card" href="/member/?n=' + encodeURIComponent(x.nickname) + '"><div class="medal">' + medal[i] + '</div><h3 class="mt1">' + FP.esc(x.nickname) + '</h3>' + lvTag(x) + '<p class="mt1"><b style="font-size:22px;color:#123B6D">' + FP.fmt(x.score) + unit[p] + '</b></p></a>'; }).join('');
        list.innerHTML = it.length ? it.map(function (x) { return '<div class="rank-row' + (x.rank <= 3 ? ' top' : '') + '"><span class="no">' + x.rank + '</span><span><a href="/member/?n=' + encodeURIComponent(x.nickname) + '"><b>' + FP.esc(x.nickname) + '</b></a> ' + lvTag(x) + ' <span class="xs muted">' + (MT[x.member_type] || '') + '</span></span><b>' + FP.fmt(x.score) + unit[p] + '</b></div>'; }).join('')
          : '<p class="muted" style="padding:24px;text-align:center">아직 순위가 없어요. 첫 번째 주인공이 되어 보세요!</p>';
        if (j.since) list.insertAdjacentHTML('afterbegin', '<p class="xs muted" style="padding:10px 14px 0">' + j.since + '부터 집계</p>');
        if (j.me) my.innerHTML = '<h3>내 순위</h3><p class="mb0"><b>' + FP.esc(j.me.nickname) + '</b> · ' + (j.me.rank ? '<b style="color:#D9570D;font-size:20px">' + j.me.rank + '위</b>' : '순위권 밖') + '</p><p class="small muted">누적 ' + FP.fmt(j.me.points) + 'P</p><a class="btn btn-o btn-sm" href="/community/write/?board=qna">글 쓰고 점수 올리기</a>';
      }).catch(function (e) { list.innerHTML = '<p class="msg err">' + FP.esc(e.message) + '</p>'; });
    }
    FP.$$('#rank-tabs a').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); history.replaceState(null, '', '#' + a.getAttribute('data-p')); load(a.getAttribute('data-p')); }; });
    load((location.hash || '#week').slice(1));
  }

  function quiz() {
    var box = document.getElementById('quiz'); if (!box) return;
    function draw(j, result) {
      var done = result || j.done;
      box.innerHTML = '<p class="small muted">' + j.day + ' 문제</p><h2 style="font-size:22px">' + FP.esc(j.q) + '</h2><div class="grid mt2" style="gap:8px">' +
        j.o.map(function (o, i) {
          var cls = 'btn btn-l btn-block'; var style = 'justify-content:flex-start;height:auto;min-height:52px;padding:10px 16px;white-space:normal;text-align:left';
          if (done) { if (i === done.answer) cls = 'btn btn-block'; }
          return '<button class="' + cls + '" data-i="' + i + '" style="' + style + (done && i === done.answer ? ';background:#ECFDF3;border:1px solid #15803D;color:#15803D' : '') + '"' + (done ? ' disabled' : '') + '><b style="margin-right:8px">' + (i + 1) + '</b>' + FP.esc(o) + '</button>';
        }).join('') + '</div>' +
        (done ? '<div class="answer mt3"><b>' + (done.correct ? '정답입니다! 🎉' : '아쉬워요. 내일 다시 도전해요') + '</b><p>' + FP.esc(done.explain) + '</p></div>' : '') +
        (!j.login ? '<p class="small muted mt2">로그인하면 정답 시 10P가 쌓이고, 7번 맞히면 🧠 공장 박사 배지를 받아요. <a class="link" href="/login/?next=/quiz/">로그인</a></p>' : '<p class="small muted mt2">지금까지 맞힌 문제 ' + (j.solved || 0) + '개</p>');
      if (!done) FP.$$('[data-i]', box).forEach(function (b) {
        b.onclick = function () {
          if (!j.login) { location.href = '/login/?next=/quiz/'; return; }
          FP.api('/api/quiz', { body: { pick: +b.getAttribute('data-i') } }).then(function (r) { j.solved = (j.solved || 0) + (r.correct ? 1 : 0); draw(j, { correct: r.correct, answer: r.answer, explain: r.explain }); }).catch(function (e) { FP.toast(FP.esc(e.message)); });
        };
      });
    }
    FP.api('/api/quiz').then(function (j) { draw(j); }).catch(function (e) { box.innerHTML = '<p class="msg err">' + FP.esc(e.message) + '</p>'; });
  }

  function member() {
    var box = document.getElementById('member'); if (!box) return;
    var n = FP.qs('n'); if (!n) { box.innerHTML = '<p class="muted">회원을 찾을 수 없습니다.</p>'; return; }
    FP.api('/api/users/' + encodeURIComponent(n)).then(function (j) {
      var u = j.user, has = {}; j.myBadges.forEach(function (b) { has[b.badge] = 1; });
      document.title = u.nickname + ' - 공장백서';
      box.innerHTML = '<div class="box"><div style="display:flex;gap:16px;align-items:center"><div style="width:64px;height:64px;border-radius:18px;background:' + u.levelColor + ';display:grid;place-items:center;color:#fff;font-size:24px;font-weight:800">' + FP.esc(u.nickname.slice(0, 1)) + '</div><div><h1 style="font-size:26px;margin:0">' + FP.esc(u.nickname) + '</h1>' + lvTag(u) + ' <span class="small muted">' + (MT[u.member_type] || '') + (u.region ? ' · ' + FP.esc(u.region) : '') + (u.industry ? ' · ' + FP.esc(u.industry) : '') + '</span>' +
        '<p class="small mt1 mb0"><b style="color:#D9570D">' + FP.fmt(u.points) + 'P</b> · 전체 ' + FP.fmt(u.rank) + '위 · 글 ' + u.posts + ' · 댓글 ' + u.comments + ' · 채택 ' + u.accepted + '</p></div></div>' + (u.bio ? '<p class="mt2 mb0">' + FP.esc(u.bio) + '</p>' : '') + '</div>' +
        '<div class="box mt3"><h3>배지 ' + j.myBadges.length + '</h3><div class="badge-grid">' + j.allBadges.filter(function (b) { return has[b.key]; }).map(function (b) { return '<div class="bdg"><div class="e">' + b.icon + '</div><b>' + FP.esc(b.name) + '</b><span>' + FP.esc(b.desc) + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="box mt3"><h3>최근 글</h3>' + (j.posts.length ? '<ul style="padding-left:18px;margin:0">' + j.posts.map(function (p) { return '<li style="margin:6px 0"><a class="link" href="/community/post/?id=' + p.id + '">' + FP.esc(p.title) + '</a> <span class="xs muted">' + p.created_at.slice(0, 10) + '</span></li>'; }).join('') + '</ul>' : '<p class="small muted">아직 쓴 글이 없어요.</p>') + '</div>';
    }).catch(function (e) { box.innerHTML = '<p class="msg err">' + FP.esc(e.message) + '</p>'; });
  }
  document.addEventListener('DOMContentLoaded', function () { ranking(); quiz(); member(); });
})();
