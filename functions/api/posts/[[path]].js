// /api/posts/* — 커뮤니티 게시판
import { db, json, fail, readJson, str, int, nowISO, HttpError } from '../../../lib/db.js';
import { currentUser, requireUser } from '../../../lib/auth.js';
import { rewards, notify } from '../../../lib/points.js';
import { BOARDS, BOARD_KEYS, levelOf } from '../../../lib/rules.js';

const BOARD = Object.fromEntries(BOARDS.map((b) => [b.key, b]));
const PAGE = 20;
// 매물 광고로 보이는 글을 거른다 (공인중개사법 제18조의2: 개업공인중개사가 아닌 자의 중개대상물 표시·광고 금지)
const LISTING_RE = /(보증금|월세|임대료|매매가|분양가|평당\s*\d|\d+\s*만\s*원|\d+\s*억)[\s\S]{0,40}(임대|매매|분양|급매|입주\s*가능|매물)|(?:임대|매매|분양|급매)[\s\S]{0,40}(보증금|월세|매매가|\d+\s*억|\d+\s*만\s*원)/;
const PHONE_RE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/;

function author(r) {
  const lv = levelOf(r.points || 0);
  return { nickname: r.nickname, level: lv.lv, levelName: lv.name, levelColor: lv.color, role: r.role, member_type: r.member_type };
}

function checkBody(title, body, user) {
  if (user.role === 'admin') return;
  const all = `${title}\n${body}`;
  if (LISTING_RE.test(all)) throw new HttpError(400, '가격·임대 조건이 담긴 매물 홍보 글은 올릴 수 없습니다. 공실은 "공실 등록" 메뉴를 이용해 주세요.');
  if (PHONE_RE.test(all)) throw new HttpError(400, '개인 연락처는 게시글에 남길 수 없습니다. 필요하면 공장 찾기 의뢰를 이용해 주세요.');
}

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const p = params.path || [];
  const m = request.method;
  try {
    const DB = await db(env);
    const url = new URL(request.url);

    // 목록
    if (p.length === 0 && m === 'GET') {
      const board = url.searchParams.get('board') || '';
      const sort = url.searchParams.get('sort') || 'new';
      const q = str(url.searchParams.get('q'), 40);
      const page = int(url.searchParams.get('page'), 1, 500) || 1;
      const lim = int(url.searchParams.get('limit'), 1, 50) || PAGE;
      const where = ['p.hidden = 0'];
      const args = [];
      if (board && BOARD_KEYS.has(board)) { where.push('p.board = ?'); args.push(board); }
      if (q) { where.push('(p.title LIKE ? OR p.body LIKE ? OR p.tags LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
      if (sort === 'open') where.push("p.board = 'qna' AND p.accepted_id IS NULL");
      const order = { hot: '(p.likes * 3 + p.comments * 2 + p.views / 20.0) DESC, p.id DESC', views: 'p.views DESC, p.id DESC' }[sort] || 'p.id DESC';
      const W = where.join(' AND ');
      const [rows, cnt] = await Promise.all([
        DB.prepare(`SELECT p.id, p.board, p.title, substr(p.body, 1, 140) AS excerpt, p.tags, p.region, p.views, p.likes, p.comments, p.pinned, p.accepted_id, p.created_at,
          u.nickname, u.points, u.role, u.member_type FROM posts p JOIN users u ON u.id = p.user_id WHERE ${W}
          ORDER BY ${board ? 'p.pinned DESC, ' : ''}${order} LIMIT ? OFFSET ?`).bind(...args, lim, (page - 1) * lim).all(),
        DB.prepare(`SELECT COUNT(*) AS n FROM posts p WHERE ${W}`).bind(...args).first(),
      ]);
      return json({ ok: true, total: cnt?.n || 0, page, pages: Math.max(1, Math.ceil((cnt?.n || 0) / lim)),
        items: rows.results.map((r) => ({ ...r, author: author(r), points: undefined, nickname: undefined })) }, 200, { 'cache-control': 'public, max-age=15' });
    }

    // 작성
    if (p.length === 0 && m === 'POST') {
      const u = await requireUser(DB, request);
      const b = await readJson(request, 60_000);
      const board = str(b.board, 20);
      if (!BOARD_KEYS.has(board)) throw new HttpError(400, '게시판을 골라 주세요.');
      if (BOARD[board].adminOnly && u.role !== 'admin') throw new HttpError(403, '공지사항은 운영자만 쓸 수 있습니다.');
      const title = str(b.title, 100), body = str(b.body, 10000);
      if (title.length < 2 || body.length < 5) throw new HttpError(400, '제목과 내용을 조금 더 적어 주세요.');
      checkBody(title, body, u);
      const recent = await DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created_at > ?').bind(u.id, new Date(Date.now() - 60e3).toISOString()).first();
      if ((recent?.n || 0) >= 2 && u.role !== 'admin') throw new HttpError(429, '글을 너무 빨리 올리고 있어요. 잠시 후 다시 시도해 주세요.');
      const tags = str(b.tags, 100).split(/[,#\s]+/).filter(Boolean).slice(0, 6).join(',');
      const r = await DB.prepare('INSERT INTO posts (board, user_id, title, body, tags, region, industry, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(board, u.id, title, body, tags, str(b.region, 20), str(b.industry, 40), nowISO()).run();
      await DB.prepare('UPDATE users SET posts = posts + 1 WHERE id = ?').bind(u.id).run();
      const R = rewards();
      await R.award(DB, u.id, 'post', { memo: `#${r.meta.last_row_id}` });
      await R.check(DB, u.id);
      return json({ ok: true, id: r.meta.last_row_id, ...R.out() });
    }

    const id = int(p[0], 1);
    // 댓글 단위 동작: /api/posts/c/:cid/(delete|like|report)
    if (p[0] === 'c' && p[1]) {
      const cid = int(p[1], 1);
      const u = await requireUser(DB, request);
      const c = await DB.prepare('SELECT * FROM comments WHERE id = ?').bind(cid).first();
      if (!c || c.hidden) throw new HttpError(404, '댓글을 찾을 수 없습니다.');
      if (p[2] === 'delete') {
        if (c.user_id !== u.id && u.role !== 'admin') throw new HttpError(403, '내 댓글만 지울 수 있습니다.');
        await DB.batch([DB.prepare('UPDATE comments SET hidden = 1 WHERE id = ?').bind(cid), DB.prepare('UPDATE posts SET comments = MAX(0, comments - 1) WHERE id = ?').bind(c.post_id)]);
        return json({ ok: true });
      }
      if (p[2] === 'like') {
        if (c.user_id === u.id) throw new HttpError(400, '내 댓글은 추천할 수 없어요.');
        const r = await DB.prepare('INSERT OR IGNORE INTO reactions (target, user_id, created_at) VALUES (?,?,?)').bind(`c${cid}`, u.id, nowISO()).run();
        if (r.meta.changes) {
          await DB.prepare('UPDATE comments SET likes = likes + 1 WHERE id = ?').bind(cid).run();
          const R = rewards(); await R.award(DB, c.user_id, 'like_received');
        }
        return json({ ok: true, liked: !!r.meta.changes });
      }
      if (p[2] === 'report') {
        const b = await readJson(request);
        await DB.prepare('INSERT INTO reports (target, user_id, reason, created_at) VALUES (?,?,?,?)').bind(`c${cid}`, u.id, str(b.reason, 200), nowISO()).run();
        const n = await DB.prepare('UPDATE comments SET reports = reports + 1 WHERE id = ? RETURNING reports').bind(cid).first();
        if ((n?.reports || 0) >= 3) await DB.prepare('UPDATE comments SET hidden = 1 WHERE id = ?').bind(cid).run();
        return json({ ok: true });
      }
    }
    if (!id) throw new HttpError(404, '없는 주소입니다.');

    // 상세
    if (p.length === 1 && m === 'GET') {
      const post = await DB.prepare(`SELECT p.*, u.nickname, u.points, u.role, u.member_type FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`).bind(id).first();
      if (!post || post.hidden) throw new HttpError(404, '게시글을 찾을 수 없거나 숨김 처리됐습니다.');
      const me = await currentUser(DB, request);
      const [cs] = await Promise.all([
        DB.prepare(`SELECT c.id, c.body, c.likes, c.created_at, c.user_id, u.nickname, u.points, u.role, u.member_type FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.hidden = 0 ORDER BY c.id`).bind(id).all(),
        DB.prepare('UPDATE posts SET views = views + 1 WHERE id = ?').bind(id).run(),
      ]);
      let liked = false;
      if (me) liked = !!(await DB.prepare('SELECT 1 FROM reactions WHERE target = ? AND user_id = ?').bind(`p${id}`, me.id).first());
      const mine = me && me.id === post.user_id;
      return json({ ok: true, liked, mine, isAdmin: me?.role === 'admin', me: me ? { id: me.id } : null,
        post: { id: post.id, board: post.board, boardName: BOARD[post.board]?.name, title: post.title, body: post.body, tags: post.tags, region: post.region, views: post.views + 1, likes: post.likes, comments: post.comments, accepted_id: post.accepted_id, created_at: post.created_at, updated_at: post.updated_at, author: author(post) },
        comments: cs.results.map((c) => ({ id: c.id, body: c.body, likes: c.likes, created_at: c.created_at, mine: me && me.id === c.user_id, author: author(c) })) });
    }

    const u = await requireUser(DB, request);
    const post = await DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first();
    if (!post || post.hidden) throw new HttpError(404, '게시글을 찾을 수 없습니다.');
    const act = p[1];

    if (act === 'update' && m === 'POST') {
      if (post.user_id !== u.id && u.role !== 'admin') throw new HttpError(403, '내 글만 고칠 수 있습니다.');
      const b = await readJson(request, 60_000);
      const title = str(b.title, 100), body = str(b.body, 10000);
      if (title.length < 2 || body.length < 5) throw new HttpError(400, '제목과 내용을 조금 더 적어 주세요.');
      checkBody(title, body, u);
      await DB.prepare('UPDATE posts SET title = ?, body = ?, tags = ?, updated_at = ? WHERE id = ?').bind(title, body, str(b.tags, 100), nowISO(), id).run();
      return json({ ok: true });
    }
    if (act === 'delete' && m === 'POST') {
      if (post.user_id !== u.id && u.role !== 'admin') throw new HttpError(403, '내 글만 지울 수 있습니다.');
      await DB.batch([DB.prepare('UPDATE posts SET hidden = 1 WHERE id = ?').bind(id), DB.prepare('UPDATE users SET posts = MAX(0, posts - 1) WHERE id = ?').bind(post.user_id)]);
      return json({ ok: true });
    }
    if (act === 'like' && m === 'POST') {
      if (post.user_id === u.id) throw new HttpError(400, '내 글은 추천할 수 없어요.');
      const r = await DB.prepare('INSERT OR IGNORE INTO reactions (target, user_id, created_at) VALUES (?,?,?)').bind(`p${id}`, u.id, nowISO()).run();
      if (r.meta.changes) {
        const n = await DB.prepare('UPDATE posts SET likes = likes + 1 WHERE id = ? RETURNING likes').bind(id).first();
        const R = rewards();
        await R.award(DB, post.user_id, 'like_received', { memo: `#${id}` });
        if ((n?.likes || 0) >= 10) await R.badge(DB, post.user_id, 'popular');
        return json({ ok: true, liked: true, likes: n?.likes });
      }
      return json({ ok: true, liked: true, likes: post.likes });
    }
    if (act === 'report' && m === 'POST') {
      const b = await readJson(request);
      const dup = await DB.prepare('SELECT 1 FROM reports WHERE target = ? AND user_id = ?').bind(`p${id}`, u.id).first();
      if (dup) return json({ ok: true, already: true });
      await DB.prepare('INSERT INTO reports (target, user_id, reason, created_at) VALUES (?,?,?,?)').bind(`p${id}`, u.id, str(b.reason, 200), nowISO()).run();
      const n = await DB.prepare('UPDATE posts SET reports = reports + 1 WHERE id = ? RETURNING reports').bind(id).first();
      if ((n?.reports || 0) >= 3) await DB.prepare('UPDATE posts SET hidden = 1 WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    if (act === 'comments' && m === 'POST') {
      const b = await readJson(request, 20_000);
      const body = str(b.body, 2000);
      if (body.length < 2) throw new HttpError(400, '댓글 내용을 적어 주세요.');
      if (u.role !== 'admin' && PHONE_RE.test(body)) throw new HttpError(400, '개인 연락처는 댓글에 남길 수 없습니다.');
      const r = await DB.prepare('INSERT INTO comments (post_id, user_id, body, created_at) VALUES (?,?,?,?)').bind(id, u.id, body, nowISO()).run();
      await DB.batch([DB.prepare('UPDATE posts SET comments = comments + 1 WHERE id = ?').bind(id), DB.prepare('UPDATE users SET comments = comments + 1 WHERE id = ?').bind(u.id)]);
      const R = rewards();
      if (post.user_id !== u.id) {
        await R.award(DB, u.id, 'comment', { memo: `#${id}` });
        await notify(DB, post.user_id, `'${post.title.slice(0, 30)}'에 새 댓글이 달렸어요.`, `/community/post/?id=${id}`, 'comment');
      }
      await R.check(DB, u.id);
      return json({ ok: true, id: r.meta.last_row_id, ...R.out() });
    }
    if (act === 'accept' && m === 'POST') {
      if (post.board !== 'qna') throw new HttpError(400, '답변 채택은 공장 Q&A에서만 할 수 있어요.');
      if (post.user_id !== u.id) throw new HttpError(403, '질문한 분만 채택할 수 있습니다.');
      if (post.accepted_id) throw new HttpError(400, '이미 채택한 답변이 있어요.');
      const b = await readJson(request);
      const c = await DB.prepare('SELECT * FROM comments WHERE id = ? AND post_id = ? AND hidden = 0').bind(int(b.comment_id, 1), id).first();
      if (!c) throw new HttpError(404, '답변을 찾을 수 없습니다.');
      if (c.user_id === u.id) throw new HttpError(400, '내 댓글은 채택할 수 없어요.');
      await DB.batch([DB.prepare('UPDATE posts SET accepted_id = ? WHERE id = ?').bind(c.id, id), DB.prepare('UPDATE users SET accepted = accepted + 1 WHERE id = ?').bind(c.user_id)]);
      const R = rewards();
      await R.award(DB, u.id, 'accept_give', { memo: `#${id}` });
      const R2 = rewards();
      await R2.award(DB, c.user_id, 'accepted', { memo: `#${id}` });
      await R2.check(DB, c.user_id);
      await notify(DB, c.user_id, `내 답변이 채택됐어요! '${post.title.slice(0, 30)}'`, `/community/post/?id=${id}`, 'accept');
      return json({ ok: true, ...R.out() });
    }
    throw new HttpError(404, '없는 주소입니다.');
  } catch (e) {
    return fail(e);
  }
}
