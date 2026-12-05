// /api/users/:nickname — 공개 프로필
import { db, json, fail, HttpError } from '../../../lib/db.js';
import { levelOf, BADGES } from '../../../lib/rules.js';

export async function onRequestGet({ env, params }) {
  try {
    const DB = await db(env);
    const nick = decodeURIComponent((params.path || [])[0] || '');
    const u = await DB.prepare("SELECT id, nickname, member_type, region, industry, bio, points, posts, comments, accepted, streak, created_at FROM users WHERE nickname = ? AND status = 'active'").bind(nick).first();
    if (!u) throw new HttpError(404, '회원을 찾을 수 없습니다.');
    const [b, posts, rank] = await Promise.all([
      DB.prepare('SELECT badge, created_at FROM badges WHERE user_id = ?').bind(u.id).all(),
      DB.prepare('SELECT id, board, title, likes, comments, created_at FROM posts WHERE user_id = ? AND hidden = 0 ORDER BY id DESC LIMIT 10').bind(u.id).all(),
      DB.prepare("SELECT COUNT(*) + 1 AS r FROM users WHERE points > ? AND status = 'active'").bind(u.points).first(),
    ]);
    const lv = levelOf(u.points);
    delete u.id;
    return json({ ok: true, user: { ...u, levelName: lv.name, levelColor: lv.color, level: lv.lv, rank: rank?.r }, myBadges: b.results, allBadges: BADGES, posts: posts.results });
  } catch (e) { return fail(e); }
}
