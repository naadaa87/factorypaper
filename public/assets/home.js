/* 홈: 최근 커뮤니티 글 */
(function () {
  var FP = window.FP;
  document.addEventListener('DOMContentLoaded', function () {
    var box = document.getElementById('home-posts'); if (!box) return;
    FP.api('/api/posts?limit=5').then(function (j) {
      box.innerHTML = j.items.length ? j.items.map(function (p) {
        return '<div class="pitem" style="padding:12px 0"><div><h3 style="font-size:15.5px"><a href="/community/post/?id=' + p.id + '">' + FP.esc(p.title) + (p.comments ? ' <span style="color:#D9570D">[' + p.comments + ']</span>' : '') + '</a></h3><div class="meta"><span class="lv" style="--c:' + p.author.levelColor + '">' + FP.esc(p.author.levelName) + '</span><span>' + FP.esc(p.author.nickname) + '</span><span>' + FP.ago(p.created_at) + '</span></div></div></div>';
      }).join('') : '<p class="muted small" style="padding:14px 0">첫 글의 주인공이 되어 보세요. 글을 쓰면 20P와 배지를 드려요.</p>';
    }).catch(function () { box.innerHTML = '<p class="muted small" style="padding:14px 0">커뮤니티 글을 불러오지 못했습니다.</p>'; });
  });
})();
