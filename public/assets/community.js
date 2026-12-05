/* 커뮤니티: 목록, 글 보기, 댓글·추천·채택·신고, 글쓰기 */
(function () {
  'use strict';
  var FP = window.FP;
  var BN = { notice: '공지', qna: '공장 Q&A', review: '입주·계약 후기', tip: '현장 노하우', policy: '지원사업·정책', free: '자유' };
  var MT = { seeker: '공장 찾는 중', owner: '공장주', agent: '중개사', expert: '전문가' };
  function lv(a) { return '<span class="lv" style="--c:' + a.levelColor + '">Lv' + a.level + ' ' + FP.esc(a.levelName) + '</span>' + (a.role === 'admin' ? ' <span class="badge orange">운영자</span>' : '') + (MT[a.member_type] ? ' <span class="xs muted">' + MT[a.member_type] + '</span>' : ''); }
  function who(a) { return '<a href="/member/?n=' + encodeURIComponent(a.nickname) + '"><b>' + FP.esc(a.nickname) + '</b></a> ' + lv(a); }
  function needLogin() { location.href = '/login/?next=' + encodeURIComponent(location.pathname + location.search); }
  function linkify(s) { return FP.esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a class="link" href="$1" rel="nofollow noopener" target="_blank">$1</a>'); }

  // ------------------------------------------------------------ list
  function list() {
    var box = document.getElementById('plist'); if (!box) return;
    var board = box.getAttribute('data-board'), page = 1;
    FP.$$('#board-tabs a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-board') === board); });
    var sort = document.getElementById('p-sort'), q = document.getElementById('p-q'), pager = document.getElementById('ppager'), t;
    function load() {
      FP.api('/api/posts?board=' + board + '&sort=' + sort.value + '&q=' + encodeURIComponent(q.value) + '&page=' + page).then(function (j) {
        box.innerHTML = j.items.length ? j.items.map(function (p) {
          return '<div class="pitem"><div><div class="meta">' + (!board ? '<span class="badge navy">' + (BN[p.board] || p.board) + '</span>' : '') + (p.pinned ? '<span class="badge orange">고정</span>' : '') +
            (p.board === 'qna' ? (p.accepted_id ? '<span class="badge ok">채택 완료</span>' : '<span class="badge warn">답변 대기</span>') : '') + (p.region ? '<span>📍' + FP.esc(p.region) + '</span>' : '') + '</div>' +
            '<h3><a href="/community/post/?id=' + p.id + '">' + FP.esc(p.title) + (p.comments ? ' <span style="color:#D9570D;font-size:14px">[' + p.comments + ']</span>' : '') + '</a></h3>' +
            '<p class="small muted" style="margin:0 0 6px">' + FP.esc(p.excerpt) + '</p><div class="meta">' + who(p.author) + '<span>' + FP.ago(p.created_at) + '</span>' +
            (p.tags ? p.tags.split(',').map(function (x) { return '<span>#' + FP.esc(x) + '</span>'; }).join('') : '') + '</div></div>' +
            '<div class="side"><span>👁 ' + p.views + '</span><span>👍 ' + p.likes + '</span></div></div>';
        }).join('') : '<div style="padding:40px 0;text-align:center" class="muted">아직 글이 없어요. 첫 글을 남기고 <b style="color:#D9570D">✏️ 첫 작업일지</b> 배지를 받아 보세요.<div class="mt2"><a class="btn btn-p" href="/community/write/?board=' + board + '">글쓰기</a></div></div>';
        var n = j.pages, h = '';
        if (n > 1) for (var i = Math.max(1, page - 4); i <= Math.min(n, page + 4); i++) h += '<button class="' + (i === page ? 'on' : '') + '" data-p="' + i + '">' + i + '</button>';
        pager.innerHTML = h;
        FP.$$('button', pager).forEach(function (b) { b.onclick = function () { page = +b.getAttribute('data-p'); load(); scrollTo({ top: 0, behavior: 'smooth' }); }; });
      }).catch(function (e) { box.innerHTML = '<p class="msg err">' + FP.esc(e.message) + '</p>'; });
    }
    sort.onchange = function () { page = 1; load(); };
    q.oninput = function () { clearTimeout(t); t = setTimeout(function () { page = 1; load(); FP.ev('search', 'community:' + q.value); }, 350); };
    load();
    sidebar();
  }

  function sidebar() {
    FP.onMe(function (me) {
      var s = document.getElementById('side-me');
      if (s && me) {
        s.innerHTML = '<h3>내 활동</h3><div style="display:flex;gap:10px;align-items:center"><span class="lv" style="--c:' + me.levelColor + '">Lv' + me.level + ' ' + FP.esc(me.levelName) + '</span><b>' + FP.esc(me.nickname) + '</b></div>' +
          '<p class="small mt1 mb0"><b style="color:#D9570D">' + FP.fmt(me.points) + 'P</b>' + (me.next ? ' · ' + FP.esc(me.next.name) + '까지 ' + FP.fmt(me.next.need) + 'P' : '') + '</p><div class="progress mt1"><i style="width:' + me.progress + '%"></i></div>' +
          '<div class="mt2" style="display:flex;gap:6px"><button class="btn btn-o btn-sm" id="attend-btn"' + (me.attendedToday ? ' disabled' : '') + '>' + (me.attendedToday ? '오늘 출석 완료' : '출석 체크 +5P') + '</button><a class="btn btn-l btn-sm" href="/mypage/">마이페이지</a></div>';
        var ab = document.getElementById('attend-btn');
        if (ab) ab.onclick = function () { ab.disabled = true; FP.api('/api/auth/attend', { body: {} }).then(function (j) { ab.textContent = j.streak + '일 연속 출석!'; }).catch(function (e) { FP.toast(FP.esc(e.message)); ab.disabled = false; }); };
      }
    });
    var r = document.getElementById('side-rank');
    if (r) FP.api('/api/rank?p=week').then(function (j) {
      r.innerHTML = j.items.length ? '<ol style="padding-left:18px;margin:0">' + j.items.slice(0, 5).map(function (x) { return '<li style="margin:5px 0"><a href="/member/?n=' + encodeURIComponent(x.nickname) + '">' + FP.esc(x.nickname) + '</a> <span class="lv" style="--c:' + x.levelColor + '">' + FP.esc(x.levelName) + '</span> <b style="float:right">' + FP.fmt(x.score) + 'P</b></li>'; }).join('') + '</ol>' : '이번 주 첫 번째 주인공이 되어 보세요.';
    }).catch(function () { r.textContent = ''; });
  }

  // ------------------------------------------------------------ post
  function post() {
    var el = document.getElementById('post'); if (!el) return;
    var id = FP.qs('id');
    if (!id) { el.innerHTML = '<p class="muted">글을 찾을 수 없습니다.</p>'; return; }
    function load() {
      FP.api('/api/posts/' + id).then(function (j) {
        var p = j.post;
        document.title = p.title + ' - 공장백서 커뮤니티';
        FP.$('.ph h1').textContent = p.boardName || '게시글';
        var canAccept = j.mine && p.board === 'qna' && !p.accepted_id;
        var cm = j.comments.map(function (c) {
          var acc = p.accepted_id === c.id;
          return '<div class="cmt' + (acc ? ' acc' : '') + '" id="c' + c.id + '"><div class="meta">' + (acc ? '<span class="badge ok">✔ 채택된 답변</span>' : '') + who(c.author) + '<span>' + FP.ago(c.created_at) + '</span></div><div class="tx">' + linkify(c.body) + '</div>' +
            '<div class="meta mt1"><button class="btn btn-g btn-sm" data-cl="' + c.id + '">👍 ' + c.likes + '</button>' + (canAccept && !c.mine ? '<button class="btn btn-l btn-sm" data-acc="' + c.id + '">답변 채택</button>' : '') +
            (c.mine || j.isAdmin ? '<button class="btn btn-g btn-sm" data-cd="' + c.id + '">삭제</button>' : '<button class="btn btn-g btn-sm" data-cr="' + c.id + '">신고</button>') + '</div></div>';
        }).join('');
        el.innerHTML = '<div class="box"><div class="meta small muted" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><a class="badge navy" href="/community/' + p.board + '/">' + FP.esc(p.boardName) + '</a>' + (p.region ? '<span>📍' + FP.esc(p.region) + '</span>' : '') + '</div>' +
          '<h1 style="font-size:26px;margin:10px 0">' + FP.esc(p.title) + '</h1><div class="small muted" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' + who(p.author) + '<span>' + FP.ago(p.created_at) + '</span><span>조회 ' + p.views + '</span></div>' +
          '<hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><div class="post-body">' + linkify(p.body) + '</div>' +
          (p.tags ? '<p class="mt2 small">' + p.tags.split(',').map(function (x) { return '<span class="chip" style="cursor:default">#' + FP.esc(x) + '</span>'; }).join(' ') + '</p>' : '') +
          '<div class="mt3" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ' + (j.liked ? 'btn-p' : 'btn-l') + '" id="like">👍 추천 ' + p.likes + '</button>' +
          (j.mine || j.isAdmin ? '<button class="btn btn-l" id="del">삭제</button>' : '<button class="btn btn-g" id="rep">신고</button>') + '<button class="btn btn-g" id="share">링크 복사</button></div></div>' +
          '<div class="box mt3"><h3>댓글 ' + j.comments.length + '</h3>' + (p.board === 'qna' && !p.accepted_id ? '<p class="small muted">좋은 답변이 채택되면 답변자에게 <b>+50P</b>가 쌓입니다.</p>' : '') + (cm || '<p class="muted small">첫 댓글을 남겨 주세요.</p>') +
          '<form id="cform" class="mt2"><textarea class="ta" name="body" required maxlength="2000" placeholder="' + (j.me ? (p.board === 'qna' ? '경험이나 아는 내용을 나눠 주세요.' : '댓글을 남겨 주세요.') : '로그인하고 댓글을 남겨 보세요.') + '" style="min-height:90px"></textarea><div class="mt1" style="text-align:right"><button class="btn btn-p btn-sm">댓글 등록</button></div></form></div>';
        bind(j);
        more(p.board);
      }).catch(function (e) { el.innerHTML = '<div class="box"><p>' + FP.esc(e.message) + '</p><a class="btn btn-l" href="/community/">목록으로</a></div>'; });
    }
    function act(path, body, ok) { return FP.api(path, { body: body || {} }).then(ok || load).catch(function (e) { if (e.status === 401) needLogin(); else FP.toast(FP.esc(e.message)); }); }
    function bind(j) {
      document.getElementById('like').onclick = function () { act('/api/posts/' + id + '/like'); };
      var d = document.getElementById('del'); if (d) d.onclick = function () { if (confirmDel()) act('/api/posts/' + id + '/delete', {}, function () { location.href = '/community/'; }); };
      var r = document.getElementById('rep'); if (r) r.onclick = function () { var why = prompt('신고 사유를 적어 주세요. (매물 광고, 비방, 개인정보 등)'); if (why) act('/api/posts/' + id + '/report', { reason: why }, function () { FP.toast('신고가 접수됐어요.'); }); };
      document.getElementById('share').onclick = function () { navigator.clipboard && navigator.clipboard.writeText(location.href).then(function () { FP.toast('링크를 복사했어요.'); }); };
      FP.$$('[data-cl]').forEach(function (b) { b.onclick = function () { act('/api/posts/c/' + b.getAttribute('data-cl') + '/like'); }; });
      FP.$$('[data-cd]').forEach(function (b) { b.onclick = function () { if (confirmDel()) act('/api/posts/c/' + b.getAttribute('data-cd') + '/delete'); }; });
      FP.$$('[data-cr]').forEach(function (b) { b.onclick = function () { var why = prompt('신고 사유를 적어 주세요.'); if (why) act('/api/posts/c/' + b.getAttribute('data-cr') + '/report', { reason: why }, function () { FP.toast('신고가 접수됐어요.'); }); }; });
      FP.$$('[data-acc]').forEach(function (b) { b.onclick = function () { act('/api/posts/' + id + '/accept', { comment_id: +b.getAttribute('data-acc') }); }; });
      var f = document.getElementById('cform');
      f.onsubmit = function (e) { e.preventDefault(); if (!j.me) return needLogin(); act('/api/posts/' + id + '/comments', { body: f.body.value }); };
    }
    function confirmDel() { return window.confirm('삭제할까요? 되돌릴 수 없습니다.'); }
    function more(board) {
      var m = document.getElementById('more-posts');
      FP.api('/api/posts?board=' + board + '&limit=6').then(function (j) { m.innerHTML = '<ul style="padding-left:18px;margin:0">' + j.items.filter(function (x) { return String(x.id) !== String(id); }).slice(0, 5).map(function (x) { return '<li style="margin:5px 0"><a class="link" href="/community/post/?id=' + x.id + '">' + FP.esc(x.title) + '</a></li>'; }).join('') + '</ul>'; }).catch(function () {});
    }
    load();
  }

  // ------------------------------------------------------------ write
  function write() {
    var f = document.getElementById('write-form'); if (!f) return;
    var err = FP.$('[data-err]', f);
    var b = FP.qs('board'); if (b) f.board.value = b;
    FP.onMe(function (me) {
      if (!me) return needLogin();
      if (me.role !== 'admin') FP.$$('option[data-admin]', f).forEach(function (o) { o.remove(); });
      if (f.board.value === 'notice' && me.role !== 'admin') f.board.value = 'qna';
    });
    f.onsubmit = function (e) {
      e.preventDefault(); err.classList.add('hide');
      var btn = FP.$('button[type=submit]', f); btn.disabled = true;
      FP.api('/api/posts', { body: { board: f.board.value, title: f.title.value, body: f.body.value, tags: f.tags.value, region: f.region.value } }).then(function (j) {
        setTimeout(function () { location.href = '/community/post/?id=' + j.id; }, j.awarded && j.awarded.length ? 1200 : 0);
      }).catch(function (e2) { err.textContent = e2.message; err.classList.remove('hide'); btn.disabled = false; if (e2.status === 401) needLogin(); });
    };
  }

  document.addEventListener('DOMContentLoaded', function () { list(); post(); write(); });
})();
