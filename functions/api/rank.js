// /api/rank?p=week|month|all|answer — 활동 랭킹
import { db, json, fail, kst } from '../../lib/db.js';
import { currentUser } from '../../lib/auth.js';
import { levelOf } from '../../lib/rules.js';

function since(p) {
  const { day } = kst();
  const d = new Date(day + 'T00:00:00Z');
  if (p === 'week') { const w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); }
  else if (p === 'month') d.setUTCDate(1);
  return d.toISOString().slice(0, 10);
}

export async function onRequestGet({ request, env }) {
  try {
    const DB = await db(env);
    const p = new URL(request.url).searchParams.get('p') || 'week';
    let rows;
    if (p === 'all') {
      rows = await DB.prepare("SELECT id, nickname, points, member_type, points AS score FROM users WHERE status = 'active' AND points > 0 ORDER BY points DESC, id LIMIT 50").all();
    } else if (p === 'answer') {
      rows = await DB.prepare("SELECT id, nickname, points, member_type, accepted AS score FROM users WHERE status = 'active' AND accepted > 0 ORDER BY accepted DESC, points DESC LIMIT 50").all();
    } else {
      rows = await DB.prepare(`SELECT u.id, u.nickname, u.points, u.member_type, SUM(l.pt) AS score FROM point_log l JOIN users u ON u.id = l.user_id
        WHERE l.day >= ? AND u.status = 'active' GROUP BY l.user_id HAVING score > 0 ORDER BY score DESC LIMIT 50`).bind(since(p)).all();
    }
    const items = rows.results.map((r, i) => { const lv = levelOf(r.points); return { rank: i + 1, nickname: r.nickname, score: r.score, points: r.points, level: lv.lv, levelName: lv.name, levelColor: lv.color, member_type: r.member_type, id: r.id }; });
    let me = null;
    const u = await currentUser(DB, request);
    if (u) {
      const i = items.findIndex((x) => x.id === u.id);
      me = { nickname: u.nickname, rank: i >= 0 ? i + 1 : null, points: u.points };
      if (i < 0 && p === 'all') { const r = await DB.prepare("SELECT COUNT(*) + 1 AS r FROM users WHERE points > ? AND status = 'active'").bind(u.points).first(); me.rank = r?.r; }
    }
    items.forEach((x) => delete x.id);
    return json({ ok: true, period: p, since: p === 'week' || p === 'month' ? since(p) : null, items, me }, 200, { 'cache-control': 'private, max-age=30' });
  } catch (e) { return fail(e); }
}
